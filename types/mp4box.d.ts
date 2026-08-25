declare module "mp4box" {
  export class DataStream {
    static BIG_ENDIAN: boolean;
    static LITTLE_ENDIAN: boolean;
    buffer: ArrayBuffer;
    constructor(
      arrayBuffer?: ArrayBuffer | undefined,
      byteOffset?: number,
      endianness?: boolean,
    );
  }

  export interface MP4Sample {
    number: number;
    track_id: number;
    timescale: number;
    description_index: number;
    description: unknown;
    data: ArrayBuffer;
    size: number;
    alreadyRead?: number;
    duration: number;
    cts: number;
    dts: number;
    is_sync: boolean;
    is_leading?: number;
    depends_on?: number;
    is_depended_on?: number;
    has_redundancy?: number;
    degradation_priority?: number;
    offset?: number;
  }

  export interface MP4VideoTrack {
    id: number;
    type?: string;
    codec: string;
    timescale: number;
    duration: number;
    nb_samples: number;
    track_width: number;
    track_height: number;
    video?: { width: number; height: number };
  }

  export interface MP4Info {
    duration: number;
    timescale: number;
    tracks: MP4VideoTrack[];
    videoTracks?: MP4VideoTrack[];
  }

  export interface ISOFile {
    onReady: ((info: MP4Info) => void) | null;
    onError: ((error: string) => void) | null;
    onSamples:
      | ((id: number, user: unknown, samples: MP4Sample[]) => void)
      | null;
    appendBuffer(buffer: ArrayBuffer): number;
    flush(): void;
    start(): void;
    stop(): void;
    setExtractionOptions(
      trackId: number,
      user?: unknown,
      options?: { nbSamples?: number; rapAlignment?: number },
    ): void;
    getTrackById(id: number): {
      mdia?: {
        minf?: {
          stbl?: {
            stsd?: {
              entries?: Array<Record<string, unknown>>;
            };
          };
        };
      };
    } | null;
  }

  export function createFile(keepMdatData?: boolean): ISOFile;
}
