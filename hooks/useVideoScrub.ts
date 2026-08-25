"use client";

import {
  createFile,
  DataStream,
  type ISOFile,
  type MP4Sample,
} from "mp4box";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

const LERP_TAU = 8;
const SNAP = 0.002;
const LRU_MAX = 24;
const LEAD = 24;
const WATCHDOG = 60_000;

const VIDEO_SRC =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260821_114821_a8ca298f-be2c-4613-a4dd-51b69e16bbde.mp4";

type FrameBankEntry = { ts: number; blob: Blob };

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function nearestIndex(bank: FrameBankEntry[], timeSec: number): number {
  if (bank.length === 0) return -1;
  const target = timeSec * 1e6;
  let lo = 0;
  let hi = bank.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = bank[mid].ts;
    if (v < target) lo = mid + 1;
    else if (v > target) hi = mid - 1;
    else return mid;
  }
  if (lo <= 0) return 0;
  if (lo >= bank.length) return bank.length - 1;
  const before = bank[lo - 1];
  const after = bank[lo];
  return Math.abs(before.ts - target) <= Math.abs(after.ts - target)
    ? lo - 1
    : lo;
}

function descriptionBox(
  mp4: ISOFile,
  trackId: number,
): Uint8Array | undefined {
  const trak = mp4.getTrackById(trackId);
  const entries = trak?.mdia?.minf?.stbl?.stsd?.entries ?? [];
  for (const entry of entries) {
    for (const key of ["avcC", "hvcC", "vpcC", "av1C"] as const) {
      const box = entry[key] as
        | { write?: (stream: InstanceType<typeof DataStream>) => void }
        | undefined;
      if (!box?.write) continue;
      try {
        const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        box.write(stream);
        return new Uint8Array(stream.buffer, 8);
      } catch {
        // try next box
      }
    }
  }
  return undefined;
}

async function frameToWebpBlob(frame: VideoFrame): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = frame.displayWidth || frame.codedWidth;
  canvas.height = frame.displayHeight || frame.codedHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context unavailable");
  ctx.drawImage(frame, 0, 0);
  frame.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.82),
  );
  if (!blob) throw new Error("webp encode failed");
  return blob;
}

export function useVideoScrub(containerRef: RefObject<HTMLElement | null>) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [canvasLive, setCanvasLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [reverted, setReverted] = useState(false);

  const bankRef = useRef<FrameBankEntry[]>([]);
  const lruRef = useRef<Map<number, ImageBitmap | null>>(new Map());
  const currentRef = useRef(0);
  const targetRef = useRef(0);
  const durRef = useRef(0);
  const readyRef = useRef(false);
  const revertedRef = useRef(false);
  const paintedRef = useRef(false);
  const buildingRef = useRef(false);
  const lastTsRef = useRef<number | null>(null);
  const getProgressRef = useRef<() => number>(() => 0);

  const warmLRU = useCallback(async (i: number) => {
    const bank = bankRef.current;
    const lru = lruRef.current;
    const range = [i - 1, i, i + 1, i + 2].filter(
      (idx) => idx >= 0 && idx < bank.length,
    );

    for (const idx of range) {
      if (lru.has(idx)) {
        // touch for LRU ordering
        const existing = lru.get(idx) ?? null;
        lru.delete(idx);
        lru.set(idx, existing);
        continue;
      }
      try {
        const bitmap = await createImageBitmap(bank[idx].blob);
        lru.set(idx, bitmap);
        while (lru.size > LRU_MAX) {
          const oldest = lru.keys().next().value;
          if (oldest === undefined) break;
          const bmp = lru.get(oldest);
          bmp?.close();
          lru.delete(oldest);
        }
      } catch {
        lru.set(idx, null);
      }
    }
  }, []);

  const drawNearest = useCallback(
    async (timeSec: number) => {
      const canvas = canvasRef.current;
      const bank = bankRef.current;
      if (!canvas || bank.length === 0) return;

      const i = nearestIndex(bank, timeSec);
      if (i < 0) return;

      void warmLRU(i);

      const lru = lruRef.current;
      let bitmap = lru.get(i) ?? null;
      if (!bitmap) {
        try {
          bitmap = await createImageBitmap(bank[i].blob);
          lru.set(i, bitmap);
        } catch {
          return;
        }
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const bw = bitmap.width;
      const bh = bitmap.height;
      const scale = Math.max(cw / bw, ch / bh);
      const dw = bw * scale;
      const dh = bh * scale;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(bitmap, dx, dy, dw, dh);

      if (!paintedRef.current) {
        paintedRef.current = true;
        setCanvasLive(true);
      }
    },
    [warmLRU],
  );

  useEffect(() => {
    const computeProgress = () => {
      const el = containerRef.current;
      if (!el) return 0;
      const span = el.offsetHeight - window.innerHeight;
      if (span <= 0) return 0;
      return clamp01(window.scrollY / span);
    };

    getProgressRef.current = computeProgress;

    const onResize = () => {
      getProgressRef.current = computeProgress;
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [containerRef]);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;

    const loop = (now: number) => {
      if (cancelled) return;
      const last = lastTsRef.current ?? now;
      lastTsRef.current = now;
      const dt = Math.min(0.1, (now - last) / 1000);

      const p = getProgressRef.current();
      setScrollProgress(p);

      const dur = durRef.current;
      if (dur > 0) {
        targetRef.current = p * dur;
        if (prefersReducedMotion()) {
          currentRef.current = targetRef.current;
        } else {
          currentRef.current +=
            (targetRef.current - currentRef.current) *
            (1 - Math.exp(-dt * LERP_TAU));
          if (Math.abs(targetRef.current - currentRef.current) < SNAP) {
            currentRef.current = targetRef.current;
          }
        }

        if (readyRef.current && !revertedRef.current) {
          void drawNearest(currentRef.current);
        } else {
          const video = videoRef.current;
          if (
            video &&
            !video.seeking &&
            Math.abs(video.currentTime - currentRef.current) > 0.01
          ) {
            try {
              video.currentTime = currentRef.current;
            } catch {
              // seeking may throw mid-load
            }
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [drawNearest]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onMeta = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        durRef.current = video.duration;
      }
    };
    video.addEventListener("loadedmetadata", onMeta);
    if (video.readyState >= 1) onMeta();
    return () => video.removeEventListener("loadedmetadata", onMeta);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let watchdog: ReturnType<typeof setTimeout> | undefined;

    const revert = () => {
      if (cancelled || revertedRef.current) return;
      revertedRef.current = true;
      readyRef.current = false;
      setReverted(true);
      setReady(false);
      setCanvasLive(false);
    };

    const buildBank = async () => {
      if (buildingRef.current) return;
      if (prefersReducedMotion()) return;
      if (typeof VideoDecoder === "undefined") return;

      buildingRef.current = true;
      watchdog = setTimeout(revert, WATCHDOG);

      try {
        await new Promise<void>((resolve) => {
          if (document.readyState === "complete") resolve();
          else window.addEventListener("load", () => resolve(), { once: true });
        });
        if (cancelled) return;

        const response = await fetch(VIDEO_SRC);
        if (!response.ok) throw new Error("fetch failed");
        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        const mp4 = createFile(true);
        let videoTrackId: number | null = null;
        let codec = "";
        let description: Uint8Array | undefined;
        const samplesQueue: MP4Sample[] = [];
        let expectedSamples = 0;

        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };

          mp4.onError = (e) => reject(new Error(String(e)));
          mp4.onReady = (info) => {
            const track =
              info.videoTracks?.[0] ??
              info.tracks.find((t) => Boolean(t.video)) ??
              info.tracks[0];
            if (!track) {
              reject(new Error("no video track"));
              return;
            }
            videoTrackId = track.id;
            codec = track.codec;
            expectedSamples = track.nb_samples || 0;
            const durationSec = track.duration / track.timescale;
            if (durationSec > 0) durRef.current = durationSec;

            description = descriptionBox(mp4, track.id);
            mp4.setExtractionOptions(track.id, null, { nbSamples: Infinity });
            mp4.start();
          };

          mp4.onSamples = (_id, _user, samples) => {
            samplesQueue.push(...samples);
            if (
              expectedSamples > 0 &&
              samplesQueue.length >= expectedSamples
            ) {
              finish();
            }
          };

          const ab = buffer.slice(0);
          (ab as ArrayBuffer & { fileStart?: number }).fileStart = 0;
          mp4.appendBuffer(ab);
          mp4.flush();

          setTimeout(finish, 2000);
        });

        if (cancelled || !videoTrackId || !codec || samplesQueue.length === 0) {
          revert();
          return;
        }

        const bank: FrameBankEntry[] = [];
        let pendingEncode = 0;
        let decodeFailed = false;

        const configureDecoder = (
          hardwareAcceleration?: HardwareAcceleration,
        ) => {
          const decoder = new VideoDecoder({
            output: (frame) => {
              pendingEncode += 1;
              const ts = frame.timestamp ?? 0;
              void frameToWebpBlob(frame)
                .then((blob) => {
                  bank.push({ ts, blob });
                })
                .catch(() => {
                  /* skip frame */
                })
                .finally(() => {
                  pendingEncode -= 1;
                });
            },
            error: () => {
              decodeFailed = true;
            },
          });

          const config: VideoDecoderConfig = {
            codec,
            optimizeForLatency: true,
          };
          if (description) {
            config.description = description;
          }
          if (hardwareAcceleration) {
            config.hardwareAcceleration = hardwareAcceleration;
          }
          decoder.configure(config);
          return decoder;
        };

        let decoder: VideoDecoder;
        try {
          decoder = configureDecoder();
        } catch {
          try {
            decoder = configureDecoder("prefer-software");
          } catch {
            revert();
            return;
          }
        }

        const runDecode = async (dec: VideoDecoder) => {
          for (const sample of samplesQueue) {
            if (cancelled || decodeFailed || revertedRef.current) break;
            while (pendingEncode > LEAD) {
              await new Promise((r) => setTimeout(r, 8));
            }
            const chunk = new EncodedVideoChunk({
              type: sample.is_sync ? "key" : "delta",
              timestamp: (sample.cts / sample.timescale) * 1_000_000,
              duration: (sample.duration / sample.timescale) * 1_000_000,
              data: sample.data,
            });
            try {
              dec.decode(chunk);
            } catch {
              decodeFailed = true;
              break;
            }
          }
          try {
            await dec.flush();
          } catch {
            decodeFailed = true;
          }
          while (pendingEncode > 0) {
            await new Promise((r) => setTimeout(r, 16));
          }
        };

        await runDecode(decoder);
        decoder.close();

        if (decodeFailed && bank.length === 0) {
          decodeFailed = false;
          pendingEncode = 0;
          try {
            decoder = configureDecoder("prefer-software");
            await runDecode(decoder);
            decoder.close();
          } catch {
            revert();
            return;
          }
        }

        if (cancelled || bank.length === 0) {
          revert();
          return;
        }

        bank.sort((a, b) => a.ts - b.ts);
        bankRef.current = bank;
        readyRef.current = true;
        setReady(true);
        if (watchdog) clearTimeout(watchdog);
      } catch {
        revert();
      } finally {
        buildingRef.current = false;
        if (watchdog) clearTimeout(watchdog);
      }
    };

    void buildBank();

    const lru = lruRef.current;
    return () => {
      cancelled = true;
      if (watchdog) clearTimeout(watchdog);
      for (const bmp of lru.values()) bmp?.close();
      lru.clear();
    };
  }, []);

  return {
    videoRef,
    canvasRef,
    videoSrc: VIDEO_SRC,
    scrollProgress,
    canvasLive: canvasLive && ready && !reverted,
  };
}
