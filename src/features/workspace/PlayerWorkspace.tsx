"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Captions,
  Eye,
  EyeOff,
  FileVideo,
  Github,
  Link2,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Radio,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { Hex6Wordmark } from "@/components/brand/Hex6Wordmark";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { GuideModal } from "@/components/ui/GuideModal";
import { normalizeDanmakuText } from "@/features/danmaku/normalize";
import {
  DEFAULT_DANMAKU_SETTINGS,
  type DanmakuFetchError,
  type DanmakuFetchResponse,
  type DanmakuItem,
  type DanmakuSettings,
  type SubtitleTrack,
  type VideoSource,
} from "@/features/danmaku/types";

const DanmuPlayer = dynamic(
  () => import("@/features/player/DanmuPlayer").then((m) => m.DanmuPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#080B0C] text-sm text-[var(--fg-muted)]">
        正在初始化播放器...
      </div>
    ),
  },
);

const SETTINGS_STORAGE_KEY = "danmudeck-settings-v1";
const THEME_STORAGE_KEY = "danmudeck-theme";
const AREA_PRESETS = [25, 50, 75, 100] as const;

type StatusTone = "neutral" | "success" | "error";

interface StatusState {
  text: string;
  tone: StatusTone;
}

export function PlayerWorkspace() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [panelOpen, setPanelOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [subtitleTrack, setSubtitleTrack] = useState<SubtitleTrack | null>(null);
  const [danmakuList, setDanmakuList] = useState<DanmakuItem[]>([]);
  const [danmakuMeta, setDanmakuMeta] = useState<{
    label: string;
    platform?: string;
  } | null>(null);

  const [settings, setSettings] = useState<DanmakuSettings>(
    DEFAULT_DANMAKU_SETTINGS,
  );
  const [liveUrlInput, setLiveUrlInput] = useState("");
  const [danmakuPlatform, setDanmakuPlatform] = useState<"bilibili" | "rrmj">(
    "bilibili",
  );
  const [danmakuUrlInput, setDanmakuUrlInput] = useState("");
  const [isFetchingDanmaku, setIsFetchingDanmaku] = useState(false);

  const [quickDanmakuText, setQuickDanmakuText] = useState("");
  const emitDanmakuRef = useRef<((text: string, color?: string) => void) | null>(
    null,
  );

  const [status, setStatus] = useState<StatusState>({
    text: "选择本地视频、拖入文件，或输入 m3u8 直播流开始播放",
    tone: "neutral",
  });

  const videoObjectUrlRef = useRef<string | null>(null);
  const subtitleObjectUrlRef = useRef<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const danmakuInputRef = useRef<HTMLInputElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);

  // Restore saved theme & danmaku settings on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      }
      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<DanmakuSettings>;
        setSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Persist danmaku settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      if (videoObjectUrlRef.current) {
        URL.revokeObjectURL(videoObjectUrlRef.current);
      }
      if (subtitleObjectUrlRef.current) {
        URL.revokeObjectURL(subtitleObjectUrlRef.current);
      }
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const loadLocalVideoFile = useCallback((file: File) => {
    if (videoObjectUrlRef.current) {
      URL.revokeObjectURL(videoObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    videoObjectUrlRef.current = url;
    setVideoSource({
      url,
      title: file.name,
      kind: "local",
    });
    setStatus({ text: `已加载本地视频：${file.name}`, tone: "success" });
  }, []);

  const loadLocalSubtitleFile = useCallback((file: File) => {
    const ext = file.name.toLowerCase().endsWith(".vtt") ? "vtt" : "srt";
    if (subtitleObjectUrlRef.current) {
      URL.revokeObjectURL(subtitleObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    subtitleObjectUrlRef.current = url;
    setSubtitleTrack({
      url,
      name: file.name,
      ext,
    });
    setStatus({ text: `已挂载字幕：${file.name}`, tone: "success" });
  }, []);

  const loadLocalDanmakuFile = useCallback(async (file: File) => {
    try {
      const rawText = await file.text();
      const items = normalizeDanmakuText(rawText);
      if (items.length === 0) {
        setStatus({
          text: `未在 ${file.name} 中解析到有效弹幕，请确认格式为标准 XML 或 JSON`,
          tone: "error",
        });
        return;
      }
      setDanmakuList(items);
      setDanmakuMeta({ label: file.name, platform: "LOCAL" });
      setStatus({
        text: `已加载本地弹幕 ${items.length} 条（${file.name}）`,
        tone: "success",
      });
    } catch (error) {
      setStatus({
        text: `弹幕文件读取失败：${error instanceof Error ? error.message : "未知错误"}`,
        tone: "error",
      });
    }
  }, []);

  const loadLiveStream = useCallback((rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      setStatus({ text: "请输入 m3u8 直播流地址", tone: "error" });
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setStatus({ text: "直播流地址需以 http:// 或 https:// 开头", tone: "error" });
      return;
    }
    setVideoSource({
      url: trimmed,
      title: trimmed.split("/").pop()?.split("?")[0] || "HLS 直播流",
      kind: "hls",
    });
    setStatus({ text: "正在连接 HLS 直播流...", tone: "neutral" });
  }, []);

  const fetchDanmakuByUrl = useCallback(
    async (rawInput: string, platform?: "bilibili" | "rrmj") => {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        setStatus({
          text:
            platform === "rrmj"
              ? "请输入人人视频单集弹幕 ID（可用书签一键提取）"
              : "请先粘贴 B 站视频页链接或 BV 号",
          tone: "error",
        });
        return;
      }

      setIsFetchingDanmaku(true);
      setStatus({ text: "正在解析并获取弹幕...", tone: "neutral" });

      try {
        const query = new URLSearchParams({ url: trimmed });
        if (platform) query.set("platform", platform);
        const response = await fetch(`/api/danmaku/fetch?${query.toString()}`);
        const data = (await response.json()) as
          | DanmakuFetchResponse
          | DanmakuFetchError;

        if (!response.ok || !data.ok) {
          setStatus({
            text: data.ok ? "弹幕获取失败" : data.error,
            tone: "error",
          });
          return;
        }

        setDanmakuList(data.items);
        const platformTag =
          data.platform === "bilibili"
            ? "BILIBILI"
            : data.platform === "rrmj"
              ? "RRMJ"
              : "DIRECT";
        setDanmakuMeta({
          label: data.title || "在线弹幕",
          platform: platformTag,
        });
        setStatus({
          text: `成功获取 ${data.count} 条弹幕（${data.title || platformTag}）`,
          tone: "success",
        });
      } catch (error) {
        setStatus({
          text: `请求弹幕接口失败：${error instanceof Error ? error.message : "网络异常"}`,
          tone: "error",
        });
      } finally {
        setIsFetchingDanmaku(false);
      }
    },
    [],
  );

  // Handle URL query params (?stream=...&danmaku=...) on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const streamParam = params.get("stream");
    const danmakuParam = params.get("danmaku") || params.get("url");

    if (streamParam) {
      setLiveUrlInput(streamParam);
      loadLiveStream(streamParam);
    }
    if (danmakuParam) {
      setDanmakuUrlInput(danmakuParam);
      void fetchDanmakuByUrl(danmakuParam);
    }
  }, [fetchDanmakuByUrl, loadLiveStream]);

  const handleFilesDrop = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;

      for (const file of Array.from(files)) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".xml") || lower.endsWith(".json")) {
          void loadLocalDanmakuFile(file);
        } else if (lower.endsWith(".srt") || lower.endsWith(".vtt")) {
          loadLocalSubtitleFile(file);
        } else if (
          file.type.startsWith("video/") ||
          /\.(mp4|webm|mkv|mov|m4v|ogv)$/i.test(lower)
        ) {
          loadLocalVideoFile(file);
        } else {
          setStatus({
            text: `未识别的文件类型：${file.name}`,
            tone: "error",
          });
        }
      }
    },
    [loadLocalDanmakuFile, loadLocalSubtitleFile, loadLocalVideoFile],
  );

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent) => {
    if (e.currentTarget === e.target) {
      setIsDragging(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFilesDrop(e.dataTransfer.files);
    },
    [handleFilesDrop],
  );

  const handleQuickSend = useCallback(() => {
    const trimmed = quickDanmakuText.trim();
    if (!trimmed) return;
    if (!emitDanmakuRef.current) {
      setStatus({ text: "请先加载视频后再发送弹幕", tone: "error" });
      return;
    }
    emitDanmakuRef.current(trimmed, "#F7F5EF");
    setQuickDanmakuText("");
  }, [quickDanmakuText]);

  const handleClearDanmaku = useCallback(() => {
    setDanmakuList([]);
    setDanmakuMeta(null);
    setStatus({ text: "已清空当前弹幕列表", tone: "neutral" });
  }, []);

  const handleClearSubtitle = useCallback(() => {
    if (subtitleObjectUrlRef.current) {
      URL.revokeObjectURL(subtitleObjectUrlRef.current);
      subtitleObjectUrlRef.current = null;
    }
    setSubtitleTrack(null);
    setStatus({ text: "已移除字幕轨道", tone: "neutral" });
  }, []);

  const handlePlayerStatus = useCallback((message: string) => {
    setStatus({ text: message, tone: "neutral" });
  }, []);

  const handleEmitReady = useCallback(
    (fn: ((text: string, color?: string) => void) | null) => {
      emitDanmakuRef.current = fn;
    },
    [],
  );

  const statusColorClass = useMemo(() => {
    if (status.tone === "error") return "text-[var(--danger)]";
    if (status.tone === "success") return "text-[var(--success)]";
    return "text-[var(--fg-muted)]";
  }, [status.tone]);

  return (
    <div
      className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--fg)]"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Top brand bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <Hex6Wordmark theme={theme} height={20} />
            <span className="h-4 w-px bg-[var(--border-strong)]" />
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-display-en text-lg leading-none tracking-wider text-[var(--fg)]">
                DanmuDeck
              </h1>
              <span className="font-display-en hidden text-[11px] tracking-widest text-[var(--fg-subtle)] sm:inline">
                BY HEX6
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>说明</span>
            </button>

            <a
              href="https://github.com/hexwarrior6/danmu-deck"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="font-display-en hidden tracking-wider sm:inline">
                GITHUB
              </span>
            </a>

            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              aria-label={panelOpen ? "收起控制面板" : "展开控制面板"}
              className="hidden items-center gap-1.5 border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] lg:inline-flex cursor-pointer"
            >
              {panelOpen ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="font-display-en tracking-wider">
                {panelOpen ? "HIDE" : "PANEL"}
              </span>
            </button>

            <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
          </div>
        </div>
      </header>

      {/* Main workspace */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-4 sm:p-6 lg:flex-row lg:items-start">
        {/* Left: Player stage */}
        <section className="flex min-w-0 flex-1 flex-col gap-3">
          {/* Stage header metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="h-2 w-2 shrink-0 bg-[var(--accent)]" />
              <span className="truncate text-sm font-medium text-[var(--fg)]">
                {videoSource ? videoSource.title : "等待加载视频源"}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-[var(--fg-subtle)]">
              {danmakuMeta ? (
                <span className="inline-flex items-center gap-1.5 border border-[var(--border)] px-2 py-0.5 text-[var(--fg-muted)]">
                  <span className="font-display-en text-[10px] tracking-wider text-[var(--accent)]">
                    {danmakuMeta.platform}
                  </span>
                  <span>{danmakuList.length} 条弹幕</span>
                </span>
              ) : null}
              {subtitleTrack ? (
                <span className="inline-flex items-center gap-1 border border-[var(--border)] px-2 py-0.5 text-[var(--fg-muted)]">
                  <Captions className="h-3 w-3 text-[var(--accent)]" />
                  <span className="max-w-[140px] truncate">
                    {subtitleTrack.name}
                  </span>
                </span>
              ) : null}
            </div>
          </div>

          {/* 16:9 video frame */}
          <div className="relative aspect-video w-full overflow-hidden border border-[var(--border-strong)] bg-[#080B0C]">
            {videoSource ? (
              <DanmuPlayer
                source={videoSource}
                subtitle={subtitleTrack}
                danmakuList={danmakuList}
                settings={settings}
                theme={theme}
                onStatus={handlePlayerStatus}
                onEmitReady={handleEmitReady}
              />
            ) : (
              <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center text-[#F7F5EF]">
                {/* Hex6 open-corner geometric accents */}
                <span className="pointer-events-none absolute top-4 left-4 h-4 w-4 border-t-2 border-l-2 border-[#FF6A2B]" />
                <span className="pointer-events-none absolute right-4 bottom-4 h-4 w-4 border-r-2 border-b-2 border-[#3A4652]" />

                <p className="font-display-en text-xs tracking-[0.2em] text-[#FF6A2B]">
                  00 / READY TO PLAY
                </p>
                <h2 className="font-display-zh mt-2 text-2xl tracking-wide sm:text-3xl">
                  拖入本地视频与弹幕，即刻观看
                </h2>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#9AA5B1] sm:text-sm">
                  本地视频与字幕全程在浏览器端播放，不上传服务器；弹幕支持直接粘贴
                  B 站 / 人人视频链接或本地 XML / JSON 文件。
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 bg-[#FF6A2B] px-5 py-2.5 text-sm font-medium text-[#080B0C] transition-colors hover:bg-[#ff7e47] cursor-pointer"
                  >
                    <FileVideo className="h-4 w-4" />
                    <span>选择本地视频</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => danmakuInputRef.current?.click()}
                    className="inline-flex items-center gap-2 border border-[#3A4652] bg-transparent px-4 py-2.5 text-sm text-[#F7F5EF] transition-colors hover:border-[#F7F5EF] cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    <span>选择 XML / JSON 弹幕</span>
                  </button>
                </div>
              </div>
            )}

            {/* Drag overlay */}
            {isDragging ? (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center border-2 border-dashed border-[var(--accent)] bg-[#080B0C]/90 text-[#F7F5EF]">
                <p className="font-display-en text-xs tracking-[0.2em] text-[#FF6A2B]">
                  DROP FILES
                </p>
                <p className="font-display-zh mt-2 text-xl">
                  松开以加载视频、弹幕（XML/JSON）或字幕（SRT/VTT）
                </p>
              </div>
            ) : null}
          </div>

          {/* Status + quick local danmaku sender */}
          <div className="flex flex-col gap-3 border border-[var(--border)] bg-[var(--bg-elevated)] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="font-display-en shrink-0 text-[11px] tracking-wider text-[var(--fg-subtle)]">
                STATUS
              </span>
              <span className="h-3 w-px shrink-0 bg-[var(--border)]" />
              <p className={`truncate ${statusColorClass}`}>{status.text}</p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickSend();
              }}
              className="flex shrink-0 items-center gap-2"
            >
              <input
                type="text"
                value={quickDanmakuText}
                onChange={(e) => setQuickDanmakuText(e.target.value)}
                placeholder="发一条本地弹幕..."
                disabled={!videoSource}
                className="w-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50 sm:w-56"
              />
              <button
                type="submit"
                disabled={!videoSource || !quickDanmakuText.trim()}
                className="inline-flex items-center gap-1.5 bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3 w-3" />
                <span>发送</span>
              </button>
            </form>
          </div>
        </section>

        {/* Right: Control panel */}
        {panelOpen ? (
          <aside className="flex w-full shrink-0 flex-col gap-4 lg:w-[360px]">
            {/* 01 / VIDEO SOURCE */}
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
                <span className="font-display-en text-xs tracking-widest text-[var(--accent)]">
                  01 / VIDEO SOURCE
                </span>
                <span className="text-[11px] text-[var(--fg-subtle)]">
                  视频与字幕
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] cursor-pointer"
                >
                  <FileVideo className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>选择本地视频文件（MP4 / MKV / WebM）</span>
                </button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadLiveStream(liveUrlInput);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Radio className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
                    <input
                      type="url"
                      value={liveUrlInput}
                      onChange={(e) => setLiveUrlInput(e.target.value)}
                      placeholder="粘贴 m3u8 直播流地址"
                      className="w-full border border-[var(--border)] bg-[var(--bg)] py-2 pr-2.5 pl-8 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="shrink-0 border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    加载
                  </button>
                </form>

                {/* Optional local subtitle */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => subtitleInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 border border-[var(--border)] bg-transparent px-2.5 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <Captions className="h-3.5 w-3.5" />
                    <span className="truncate">
                      {subtitleTrack
                        ? `字幕：${subtitleTrack.name}`
                        : "挂载本地字幕（.srt / .vtt）"}
                    </span>
                  </button>
                  {subtitleTrack ? (
                    <button
                      type="button"
                      onClick={handleClearSubtitle}
                      aria-label="移除字幕"
                      className="border border-[var(--border)] p-1.5 text-[var(--fg-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* 02 / DANMAKU */}
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
                <span className="font-display-en text-xs tracking-widest text-[var(--accent)]">
                  02 / DANMAKU
                </span>
                <span className="text-[11px] text-[var(--fg-subtle)]">
                  B站 / 人人视频 / 本地
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {/* Platform selector */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDanmakuPlatform("bilibili");
                      setDanmakuUrlInput("");
                    }}
                    className={`border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      danmakuPlatform === "bilibili"
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                    }`}
                  >
                    哔哩哔哩
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDanmakuPlatform("rrmj");
                      setDanmakuUrlInput("");
                    }}
                    className={`border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      danmakuPlatform === "rrmj"
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                    }`}
                  >
                    人人视频
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void fetchDanmakuByUrl(danmakuUrlInput, danmakuPlatform);
                  }}
                  className="flex flex-col gap-2"
                >
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-subtle)]" />
                      <input
                        id="danmaku-url-input"
                        type="text"
                        value={danmakuUrlInput}
                        onChange={(e) => setDanmakuUrlInput(e.target.value)}
                        placeholder={
                          danmakuPlatform === "bilibili"
                            ? "粘贴 B站视频链接或 BV 号"
                            : "输入单集弹幕数字 ID（如 331966）"
                        }
                        className="w-full border border-[var(--border)] bg-[var(--bg)] py-2 pr-2.5 pl-8 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isFetchingDanmaku}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                    >
                      {isFetchingDanmaku ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                      <span>{isFetchingDanmaku ? "获取中" : "获取"}</span>
                    </button>
                  </div>

                  {danmakuPlatform === "bilibili" ? (
                    <p className="text-[11px] leading-relaxed text-[var(--fg-subtle)]">
                      支持 B 站视频页链接（含分 P `?p=2`）、`b23.tv` 短链或直接粘贴 BV 号。
                    </p>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-[var(--fg-subtle)]">
                      请粘贴提取出的单集数字 ID。
                      <button
                        type="button"
                        onClick={() => setGuideOpen(true)}
                        className="ml-1 text-[var(--accent)] underline underline-offset-2 hover:text-[var(--accent-hover)] cursor-pointer"
                      >
                        用书签一键提取 ID
                      </button>
                    </p>
                  )}
                </form>

                <div className="flex items-center gap-2 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() => danmakuInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--fg)] transition-colors hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>选择本地 XML / JSON 弹幕文件</span>
                  </button>
                  {danmakuList.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleClearDanmaku}
                      aria-label="清空弹幕"
                      className="border border-[var(--border)] p-2 text-[var(--fg-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* 03 / CONTROLS */}
            <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2">
                <span className="font-display-en text-xs tracking-widest text-[var(--accent)]">
                  03 / CONTROLS
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({ ...s, visible: !s.visible }))
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                >
                  {settings.visible ? (
                    <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  <span>{settings.visible ? "弹幕已开" : "弹幕已关"}</span>
                </button>
              </div>

              <div className="flex flex-col gap-4">
                {/* Speed */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--fg-muted)]">弹幕速度</span>
                    <span className="font-display-en text-[var(--accent)]">
                      {settings.speedRate.toFixed(1)}X
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={settings.speedRate}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        speedRate: Number.parseFloat(e.target.value),
                      }))
                    }
                    className="hex6-range"
                  />
                </div>

                {/* Opacity */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--fg-muted)]">不透明度</span>
                    <span className="font-display-en text-[var(--fg)]">
                      {Math.round(settings.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={settings.opacity}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        opacity: Number.parseFloat(e.target.value),
                      }))
                    }
                    className="hex6-range"
                  />
                </div>

                {/* Font size */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--fg-muted)]">弹幕字号</span>
                    <span className="font-display-en text-[var(--fg)]">
                      {settings.fontSize}PX
                    </span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={34}
                    step={1}
                    value={settings.fontSize}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        fontSize: Number.parseInt(e.target.value, 10),
                      }))
                    }
                    className="hex6-range"
                  />
                </div>

                {/* Display area */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs text-[var(--fg-muted)]">
                    显示区域
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {AREA_PRESETS.map((pct) => {
                      const active = settings.areaPercent === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            setSettings((s) => ({ ...s, areaPercent: pct }))
                          }
                          className={`font-display-en border py-1 text-xs transition-colors cursor-pointer ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                              : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Anti-overlap */}
                <label className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-muted)] cursor-pointer">
                  <span>防弹幕重叠</span>
                  <input
                    type="checkbox"
                    checked={settings.antiOverlap}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        antiOverlap: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--accent)]"
                  />
                </label>
              </div>
            </div>
          </aside>
        ) : null}
      </main>

      {/* Hidden native file inputs */}
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*,.mkv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadLocalVideoFile(file);
          e.target.value = "";
        }}
      />
      <input
        ref={danmakuInputRef}
        type="file"
        accept=".xml,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void loadLocalDanmakuFile(file);
          e.target.value = "";
        }}
      />
      <input
        ref={subtitleInputRef}
        type="file"
        accept=".srt,.vtt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadLocalSubtitleFile(file);
          e.target.value = "";
        }}
      />

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
