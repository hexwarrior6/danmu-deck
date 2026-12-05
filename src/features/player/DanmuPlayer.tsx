"use client";

import { useEffect, useRef } from "react";
import Artplayer from "artplayer";
import artplayerPluginDanmuku, {
  type Result as DanmukuPluginResult,
} from "artplayer-plugin-danmuku";
import Hls from "hls.js";
import type {
  DanmakuItem,
  SubtitleTrack,
  VideoSource,
} from "@/features/danmaku/types";

interface DanmuPlayerProps {
  source: VideoSource | null;
  subtitle: SubtitleTrack | null;
  danmakuList: DanmakuItem[];
  theme: "dark" | "light";
  onStatus?: (message: string) => void;
}

export function DanmuPlayer({
  source,
  subtitle,
  danmakuList,
  theme,
  onStatus,
}: DanmuPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const artRef = useRef<Artplayer | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const danmukuRef = useRef<DanmukuPluginResult | null>(null);

  const initialDanmakuRef = useRef(danmakuList);
  const onStatusRef = useRef(onStatus);

  useEffect(() => {
    initialDanmakuRef.current = danmakuList;
  }, [danmakuList]);

  useEffect(() => {
    onStatusRef.current = onStatus;
  }, [onStatus]);

  // Mount / recreate ArtPlayer when video source changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !source) return;

    const currentDanmaku = initialDanmakuRef.current;

    const art = new Artplayer({
      container,
      url: source.url,
      type: source.kind === "hls" ? "m3u8" : "",
      isLive: source.kind === "hls",
      autoplay: source.kind === "hls",
      theme: "#FF6A2B",
      lang: "zh-cn",
      volume: 0.8,
      playbackRate: true,
      aspectRatio: true,
      setting: true,
      pip: true,
      fullscreen: true,
      fullscreenWeb: true,
      miniProgressBar: true,
      mutex: true,
      playsInline: true,
      autoSize: false,
      autoMini: false,
      customType: {
        m3u8(video: HTMLVideoElement, url: string) {
          if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
          }
          if (Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: true,
            });
            hls.loadSource(url);
            hls.attachMedia(video);
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal) {
                onStatusRef.current?.(`HLS 流加载失败：${data.details}`);
              }
            });
            hlsRef.current = hls;
          } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = url;
          } else {
            onStatusRef.current?.("当前浏览器不支持 HLS 直播流播放");
          }
        },
      },
      plugins: [
        artplayerPluginDanmuku({
          danmuku: currentDanmaku,
          speed: 7,
          opacity: 0.9,
          fontSize: 22,
          margin: [10, "25%"],
          antiOverlap: true,
          synchronousPlayback: true,
          visible: true,
          emitter: true,
          heatmap: false,
          theme,
        }),
      ],
    });

    artRef.current = art;
    const plugin = (
      art.plugins as unknown as {
        artplayerPluginDanmuku?: DanmukuPluginResult;
      }
    ).artplayerPluginDanmuku;

    danmukuRef.current = plugin ?? null;

    art.on("ready", () => {
      onStatusRef.current?.(
        source.kind === "hls"
          ? `直播流已就绪：${source.title}`
          : `视频已就绪：${source.title}`,
      );
    });

    return () => {
      danmukuRef.current = null;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      art.destroy(false);
      artRef.current = null;
    };
    // Intentionally recreate only when video source changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  // Hot-swap danmaku list without recreating player or resetting built-in settings
  useEffect(() => {
    const plugin = danmukuRef.current;
    if (!plugin) return;
    void plugin.load(danmakuList);
  }, [danmakuList]);

  // Live update subtitle track
  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    if (subtitle) {
      art.subtitle.switch(subtitle.url, {
        name: subtitle.name,
        type: subtitle.ext,
      });
      art.subtitle.show = true;
    } else {
      art.subtitle.show = false;
    }
  }, [subtitle]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full bg-[#080B0C]"
      aria-label="视频播放器"
    />
  );
}
