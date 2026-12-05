export type DanmakuMode = 0 | 1 | 2; // 0: rolling, 1: top, 2: bottom

export interface DanmakuItem {
  text: string;
  time: number;
  color: string;
  mode: DanmakuMode;
}

export interface VideoSource {
  url: string;
  title: string;
  kind: "local" | "hls";
}

export interface SubtitleTrack {
  url: string;
  name: string;
  ext: "srt" | "vtt";
}

export interface DanmakuFetchResponse {
  ok: true;
  platform: "bilibili" | "rrmj" | "direct";
  title?: string;
  count: number;
  items: DanmakuItem[];
}

export interface DanmakuFetchError {
  ok: false;
  error: string;
}
