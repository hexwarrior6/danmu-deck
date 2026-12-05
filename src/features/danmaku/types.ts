export type DanmakuMode = 0 | 1 | 2; // 0: rolling, 1: top, 2: bottom

export interface DanmakuItem {
  text: string;
  time: number;
  color: string;
  mode: DanmakuMode;
}

export interface DanmakuSettings {
  visible: boolean;
  /** Speed multiplier from 0.5x to 2.0x (higher is faster) */
  speedRate: number;
  /** Opacity from 0.1 to 1.0 */
  opacity: number;
  /** Font size in px */
  fontSize: number;
  /** Vertical display area percentage (25, 50, 75, 100) */
  areaPercent: number;
  antiOverlap: boolean;
}

export const DEFAULT_DANMAKU_SETTINGS: DanmakuSettings = {
  visible: true,
  speedRate: 1.0,
  opacity: 0.9,
  fontSize: 22,
  areaPercent: 75,
  antiOverlap: true,
};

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
