"use client";

import {
  ArrowDown,
  ArrowRight,
  ChevronUp,
  Info,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useVideoScrub } from "@/hooks/useVideoScrub";

const DARK = "#1D3045";
const EASE = "cubic-bezier(0.16,1,0.3,1)";
const OVERLAY_EASE = "cubic-bezier(0.4,0,0.2,1)";

const NAV_LINKS = [
  { label: "APT WORKPLACE", active: true },
  { label: "APT TRACE", active: false },
  { label: "APT COLLABORATE", active: false },
  { label: "APT REPORT", active: false },
  { label: "APT+", active: false },
] as const;

function sectionOpacity(
  p: number,
  kind: "s1" | "s2" | "s3",
): number {
  if (kind === "s1") {
    if (p < 0.2) return 1;
    return Math.max(0, 1 - (p - 0.2) / 0.08);
  }
  if (kind === "s2") {
    if (p < 0.32) return 0;
    if (p < 0.4) return (p - 0.32) / 0.08;
    if (p < 0.55) return 1;
    return Math.max(0, 1 - (p - 0.55) / 0.08);
  }
  if (p < 0.67) return 0;
  if (p < 0.75) return (p - 0.67) / 0.08;
  return 1;
}

function Stagger({
  visible,
  delayMs,
  children,
  className = "",
}: {
  visible: boolean;
  delayMs: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(24px)",
        transition: `opacity 0.8s ${EASE}, transform 0.8s ${EASE}`,
        transitionDelay: visible ? `${delayMs}ms` : "0ms",
      }}
    >
      {children}
    </div>
  );
}

function MobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-[100] ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
      style={{
        backgroundColor: DARK,
        transition: `opacity 0.5s ${OVERLAY_EASE}, visibility 0.5s ${OVERLAY_EASE}`,
      }}
      aria-hidden={!open}
    >
      <div
        className={`flex h-full flex-col ${
          open ? "translate-y-0" : "-translate-y-8"
        }`}
        style={{
          transition: `transform 0.5s ${OVERLAY_EASE}`,
        }}
      >
        <div className="flex justify-end px-6 pt-8 sm:px-8 sm:pt-12">
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:border-white"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col justify-center px-8 sm:px-12">
          {NAV_LINKS.map((link, i) => (
            <a
              key={link.label}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onClose();
              }}
              className={`py-3 text-2xl font-light tracking-wide uppercase sm:text-3xl ${
                link.active ? "text-white" : "text-white/60 hover:text-white"
              }`}
              style={{
                opacity: open ? 1 : 0,
                transform: open ? "translateY(0)" : "translateY(20px)",
                transition: `opacity 0.5s ${OVERLAY_EASE}, transform 0.5s ${OVERLAY_EASE}`,
                transitionDelay: open ? `${i * 60}ms` : "0ms",
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex gap-8 px-8 pb-10 sm:px-12">
          <a
            href="#"
            className="text-xs font-medium tracking-[0.2em] text-white/60 uppercase"
          >
            NEWS
          </a>
          <a
            href="#"
            className="text-xs font-medium tracking-[0.2em] text-white/60 uppercase"
          >
            CONTACT
          </a>
        </div>
      </div>
    </div>
  );
}

export function ScrollTiedVideo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { videoRef, canvasRef, videoSrc, scrollProgress, canvasLive } =
    useVideoScrub(containerRef);
  const [navReady, setNavReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const p = scrollProgress;
  const isLight = p > 0.55;
  const navColor = isLight ? "#ffffff" : DARK;

  const s1 = sectionOpacity(p, "s1");
  const s2 = sectionOpacity(p, "s2");
  const s3 = sectionOpacity(p, "s3");

  useEffect(() => {
    const t = window.setTimeout(() => setNavReady(true), 200);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div ref={containerRef} className="relative h-[500vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <video
          ref={videoRef}
          src={videoSrc}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          playsInline
          preload="auto"
          controls={false}
        />

        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            canvasLive ? "opacity-100" : "opacity-0"
          }`}
        />

        <div className="pointer-events-none absolute inset-0">
          {/* Navbar */}
          <header
            className="pointer-events-auto absolute top-0 z-50 w-full px-6 pt-8 pb-6 sm:px-8 sm:pt-12 md:px-12"
            style={{ color: navColor, transition: "color 0.5s" }}
          >
            <div className="flex items-center justify-between">
              {/* Mobile hamburger */}
              <button
                type="button"
                className="flex flex-col gap-[5px] lg:hidden"
                aria-label="Open menu"
                onClick={() => setMenuOpen(true)}
              >
                <span
                  className="h-0.5 w-6"
                  style={{ backgroundColor: navColor }}
                />
                <span
                  className="h-0.5 w-6"
                  style={{ backgroundColor: navColor }}
                />
                <span
                  className="h-0.5 w-4"
                  style={{ backgroundColor: navColor }}
                />
              </button>

              {/* Desktop links */}
              <nav className="hidden items-center gap-8 lg:flex xl:gap-10">
                {NAV_LINKS.map((link, i) => (
                  <a
                    key={link.label}
                    href="#"
                    className="relative text-xs font-medium tracking-[0.15em] uppercase hover:opacity-70"
                    style={{
                      opacity: navReady ? 1 : 0,
                      transform: navReady
                        ? "translateY(0)"
                        : "translateY(-12px)",
                      transition: `opacity 0.6s ${EASE}, transform 0.6s ${EASE}`,
                      transitionDelay: navReady ? `${i * 80 + 100}ms` : "0ms",
                    }}
                  >
                    {link.label}
                    {link.active && (
                      <span
                        className="absolute -bottom-3 left-0 h-0.5 w-full"
                        style={{ backgroundColor: navColor }}
                      />
                    )}
                  </a>
                ))}
              </nav>

              {/* Right cluster */}
              <div
                className="hidden items-center gap-6 sm:flex"
                style={{
                  opacity: navReady ? 1 : 0,
                  transform: navReady ? "translateY(0)" : "translateY(-12px)",
                  transition: `opacity 0.6s ${EASE}, transform 0.6s ${EASE}`,
                  transitionDelay: navReady ? "500ms" : "0ms",
                }}
              >
                <a
                  href="#"
                  className="flex items-center gap-3 text-xs font-medium tracking-[0.2em] uppercase hover:opacity-70"
                >
                  NEWS
                  <span
                    className="flex size-5 items-center justify-center rounded-full"
                    style={{ backgroundColor: navColor }}
                  >
                    <Info
                      size={10}
                      style={{ color: isLight ? DARK : "#ffffff" }}
                    />
                  </span>
                </a>

                <span className="hidden text-xs font-medium tracking-[0.2em] uppercase lg:inline">
                  MENU
                </span>
                <button
                  type="button"
                  className="text-xs font-medium tracking-[0.2em] uppercase lg:hidden"
                  onClick={() => setMenuOpen(true)}
                >
                  MENU
                </button>
              </div>
            </div>
          </header>

          {/* Section 1 */}
          <section
            className="absolute inset-0 flex items-center px-6 sm:px-8 md:px-20 lg:px-32"
            style={{
              opacity: s1,
              transition: "opacity 0.1s ease-out",
              pointerEvents: s1 > 0.05 ? "auto" : "none",
            }}
          >
            <div className="max-w-4xl">
              <Stagger visible={s1 > 0.3} delayMs={0}>
                <p
                  className="mb-4 text-xs font-medium tracking-[0.3em] uppercase"
                  style={{ color: "#1D304590" }}
                >
                  APT
                </p>
              </Stagger>
              <Stagger visible={s1 > 0.3} delayMs={80}>
                <h1
                  className="font-light uppercase"
                  style={{
                    color: DARK,
                    fontSize: "clamp(2rem, 5vw, 5rem)",
                    lineHeight: 1.2,
                  }}
                >
                  Work is the application.
                </h1>
              </Stagger>
              <Stagger visible={s1 > 0.3} delayMs={180}>
                <p
                  className="mt-6 text-sm tracking-[0.3em] uppercase"
                  style={{ color: "#1D304590" }}
                >
                  Capability revealed through doing
                </p>
              </Stagger>
              <Stagger visible={s1 > 0.3} delayMs={260}>
                <p
                  className="mt-4 max-w-md text-base leading-relaxed sm:text-lg"
                  style={{ color: DARK }}
                >
                  Don&apos;t tell us what you can do.
                  <br />
                  Show us.
                </p>
              </Stagger>
            </div>

            <Stagger
              visible={s1 > 0.3}
              delayMs={300}
              className="absolute right-6 bottom-12 flex items-center gap-4 sm:right-8 md:right-12"
            >
              <Link
                href="/login"
                className="text-xs font-medium tracking-[0.2em] uppercase hover:opacity-70"
                style={{ color: DARK }}
              >
                Enter the workplace
              </Link>
              <Link
                href="/login"
                className="flex size-12 items-center justify-center rounded-full hover:opacity-70"
                style={{ border: `1px solid ${DARK}80` }}
                aria-label="Enter the workplace"
              >
                <ArrowRight size={18} style={{ color: DARK }} />
              </Link>
            </Stagger>
          </section>

          {/* Section 2 */}
          <section
            className="absolute inset-0 flex items-center justify-center px-6 sm:px-8"
            style={{
              opacity: s2,
              transition: "opacity 0.1s ease-out",
              pointerEvents: s2 > 0.05 ? "auto" : "none",
            }}
          >
            <Stagger
              visible={s2 > 0.3}
              delayMs={0}
              className="max-w-[900px] text-center"
            >
              <h2
                className="font-extralight tracking-wide uppercase"
                style={{
                  color: DARK,
                  fontSize: "clamp(1.5rem, 4.5vw, 4.5rem)",
                  lineHeight: 1.3,
                }}
              >
                We capture lasting evidence of skill{" "}
                <span style={{ color: "#1D3045CC" }}>and judgment</span>{" "}
                <span style={{ color: "#1D304580" }}>
                  across every decision
                </span>
              </h2>
            </Stagger>

            <div className="absolute right-6 bottom-16 flex flex-col items-center gap-4 sm:right-8 md:right-12">
              <Stagger visible={s2 > 0.3} delayMs={200}>
                <div
                  className="flex size-12 items-center justify-center rounded-full"
                  style={{ border: `1px solid ${DARK}66` }}
                >
                  <ArrowDown size={18} style={{ color: DARK }} />
                </div>
              </Stagger>
              <Stagger
                visible={s2 > 0.3}
                delayMs={350}
                className="mt-4 flex flex-col items-center gap-2"
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: DARK }}
                />
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: `${DARK}66` }}
                />
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: `${DARK}66` }}
                />
              </Stagger>
              <Stagger visible={s2 > 0.3} delayMs={500} className="mt-2">
                <button
                  type="button"
                  className="flex size-10 items-center justify-center rounded-full"
                  style={{ border: `1px solid ${DARK}4D` }}
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  aria-label="Back to top"
                >
                  <ChevronUp size={16} style={{ color: "#1D3045CC" }} />
                </button>
              </Stagger>
            </div>
          </section>

          {/* Section 3 */}
          <section
            className="absolute inset-0 flex items-center justify-end px-6 sm:px-8 md:px-20 lg:px-32"
            style={{
              opacity: s3,
              transition: "opacity 0.1s ease-out",
              pointerEvents: s3 > 0.05 ? "auto" : "none",
            }}
          >
            <div className="max-w-2xl text-left">
              <Stagger visible={s3 > 0.3} delayMs={0}>
                <p className="mb-4 text-lg tracking-wide text-white/60">
                  Apt | Northstar
                </p>
              </Stagger>
              <Stagger visible={s3 > 0.3} delayMs={150}>
                <h2
                  className="mb-8 font-light tracking-wide text-white uppercase"
                  style={{
                    fontSize: "clamp(2rem, 4vw, 4rem)",
                    lineHeight: 1.2,
                  }}
                >
                  Enter the workplace,
                  <br />
                  prove what you can do.
                </h2>
              </Stagger>
              <Stagger visible={s3 > 0.3} delayMs={300}>
                <div className="flex items-center gap-4">
                  <Link
                    href="/login"
                    className="text-sm tracking-[0.3em] text-white/80 uppercase hover:text-white"
                  >
                    Start Northstar
                  </Link>
                  <Link
                    href="/login"
                    className="flex size-10 items-center justify-center rounded-full bg-white transition-transform duration-300 hover:scale-110"
                    aria-label="Start Northstar"
                  >
                    <ArrowRight size={16} className="text-gray-800" />
                  </Link>
                </div>
              </Stagger>
            </div>
          </section>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}
