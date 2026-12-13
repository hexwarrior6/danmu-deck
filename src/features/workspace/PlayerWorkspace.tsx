"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from "react";
import dynamic from "next/dynamic";
import { icon, openPanel, type CutFrostChange } from "@hexwarrior6/web-ui";
import { Hex6Wordmark } from "@/components/brand/Hex6Wordmark";
import { Icon, useHex6, useHex6Change } from "@/lib/hex6";
import { normalizeDanmakuText } from "@/features/danmaku/normalize";
import { GUIDE_DIALOG_ID, GuideDialog } from "@/features/workspace/GuideDialog";
import {
  type DanmakuFetchError,
  type DanmakuFetchResponse,
  type DanmakuItem,
  type SubtitleTrack,
  type VideoSource,
} from "@/features/danmaku/types";

// UI inside .hx regions is Cut Frost (@hexwarrior6/web-ui) markup. Its CSS is
// unlayered, so two same-named Tailwind utilities lose there and must not be
// used on descendants of .hx: `border` (library: accent outline button) and
// `flex` (library: centered, wrapping 10px row). Use border-x/y or
// border-[1px], and inline-flex or grid instead.

const DanmuPlayer = dynamic(
  () => import("@/features/player/DanmuPlayer").then((m) => m.DanmuPlayer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#080B0C] text-sm text-[var(--page-ink-muted)]">
        正在初始化播放器...
      </div>
    ),
  },
);

const THEME_STORAGE_KEY = "danmudeck-theme";

type StatusTone = "neutral" | "success" | "error";

interface StatusState {
  text: string;
  tone: StatusTone;
}

export function PlayerWorkspace() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [panelOpen, setPanelOpen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [subtitleTrack, setSubtitleTrack] = useState<SubtitleTrack | null>(null);
  const [danmakuList, setDanmakuList] = useState<DanmakuItem[]>([]);
  const [danmakuMeta, setDanmakuMeta] = useState<{
    label: string;
    platform?: string;
  } | null>(null);

  const [liveUrlInput, setLiveUrlInput] = useState("");
  const [danmakuPlatform, setDanmakuPlatform] = useState<"bilibili" | "rrmj">(
    "bilibili",
  );
  const [danmakuUrlInput, setDanmakuUrlInput] = useState("");
  const [isFetchingDanmaku, setIsFetchingDanmaku] = useState(false);

  const [status, setStatus] = useState<StatusState>({
    text: "选择本地视频、拖入文件，或输入 m3u8 直播流开始播放",
    tone: "neutral",
  });

  const videoObjectUrlRef = useRef<string | null>(null);
  const subtitleObjectUrlRef = useRef<string | null>(null);
  const dragCounterRef = useRef(0);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const danmakuInputRef = useRef<HTMLInputElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);

  // Brand bar region: hosts the guide dialog and the toast layer.
  const chrome = useHex6<HTMLDivElement>();
  // Side panel region: mounts and unmounts together with the panel.
  const panel = useHex6<HTMLElement>();

  // The inline script in layout.tsx applies the saved theme to <html> before
  // paint. SSR always renders dark, so the library regions re-sync on hydration.
  useLayoutEffect(() => {
    setTheme(
      document.documentElement.getAttribute("data-theme") === "light"
        ? "light"
        : "dark",
    );
  }, []);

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

  const notify = useCallback(
    (text: string, tone: StatusTone) => {
      setStatus({ text, tone });
      // Toasts confirm action results; progress and player events stay on the status line.
      if (tone === "success") chrome.api.current?.toast(text);
      else if (tone === "error") chrome.api.current?.toast(text, true);
    },
    [chrome.api],
  );

  const applyTheme = useCallback((next: "dark" | "light") => {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  // Cut Frost owns the toggle's pressed state, which means "dark mode is on".
  const bindThemeToggle = useHex6Change<HTMLButtonElement>(
    useCallback((detail: CutFrostChange["detail"]) => {
      if (typeof detail.value === "boolean") {
        applyTheme(detail.value ? "dark" : "light");
      }
    }, [applyTheme]),
  );

  const bindPlatformSeg = useHex6Change<HTMLDivElement>(
    useCallback((detail: CutFrostChange["detail"]) => {
      if (typeof detail.value !== "string") return;
      setDanmakuPlatform(detail.value === "rrmj" ? "rrmj" : "bilibili");
      setDanmakuUrlInput("");
    }, []),
  );

  // The panel sits in another mounted region than the dialog, so data-hx-open
  // cannot reach it from there and this calls openPanel() directly.
  const openGuide = useCallback(() => {
    const dialog = document.getElementById(GUIDE_DIALOG_ID);
    if (dialog instanceof HTMLDialogElement) openPanel(dialog);
  }, []);

  const loadLocalVideoFile = useCallback(
    (file: File) => {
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
      notify(`已加载本地视频：${file.name}`, "success");
    },
    [notify],
  );

  const loadLocalSubtitleFile = useCallback(
    (file: File) => {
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
      notify(`已挂载字幕：${file.name}`, "success");
    },
    [notify],
  );

  const loadLocalDanmakuFile = useCallback(
    async (file: File) => {
      try {
        const rawText = await file.text();
        const items = normalizeDanmakuText(rawText);
        if (items.length === 0) {
          notify(
            `未在 ${file.name} 中解析到有效弹幕，请确认格式为标准 XML 或 JSON`,
            "error",
          );
          return;
        }
        setDanmakuList(items);
        setDanmakuMeta({ label: file.name, platform: "LOCAL" });
        notify(
          `已加载本地弹幕 ${items.length} 条（${file.name}）`,
          "success",
        );
      } catch (error) {
        notify(
          `弹幕文件读取失败：${error instanceof Error ? error.message : "未知错误"}`,
          "error",
        );
      }
    },
    [notify],
  );

  const loadLiveStream = useCallback(
    (rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (!trimmed) {
        notify("请输入 m3u8 直播流地址", "error");
        return;
      }
      if (!/^https?:\/\//i.test(trimmed)) {
        notify("直播流地址需以 http:// 或 https:// 开头", "error");
        return;
      }
      setVideoSource({
        url: trimmed,
        title: trimmed.split("/").pop()?.split("?")[0] || "HLS 直播流",
        kind: "hls",
      });
      notify("正在连接 HLS 直播流...", "neutral");
    },
    [notify],
  );

  const fetchDanmakuByUrl = useCallback(
    async (rawInput: string, platform?: "bilibili" | "rrmj") => {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        notify(
          platform === "rrmj"
            ? "请输入人人视频单集弹幕 ID（可用书签一键提取）"
            : "请先粘贴 B 站视频页链接或 BV 号",
          "error",
        );
        return;
      }

      setIsFetchingDanmaku(true);
      notify("正在解析并获取弹幕...", "neutral");

      try {
        const query = new URLSearchParams({ url: trimmed });
        if (platform) query.set("platform", platform);
        const response = await fetch(`/api/danmaku/fetch?${query.toString()}`);
        const data = (await response.json()) as
          | DanmakuFetchResponse
          | DanmakuFetchError;

        if (!response.ok || !data.ok) {
          notify(data.ok ? "弹幕获取失败" : data.error, "error");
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
        notify(
          `成功获取 ${data.count} 条弹幕（${data.title || platformTag}）`,
          "success",
        );
      } catch (error) {
        notify(
          `请求弹幕接口失败：${error instanceof Error ? error.message : "网络异常"}`,
          "error",
        );
      } finally {
        setIsFetchingDanmaku(false);
      }
    },
    [notify],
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
          notify(`未识别的文件类型：${file.name}`, "error");
        }
      }
    },
    [loadLocalDanmakuFile, loadLocalSubtitleFile, loadLocalVideoFile, notify],
  );

  const isFileDrag = (e: DragEvent) =>
    Array.from(e.dataTransfer?.types ?? []).includes("Files");

  const onDragEnter = useCallback((e: DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDragging(true);
  }, []);

  const onDragOver = useCallback((e: DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
  }, []);

  const onDragLeave = useCallback((e: DragEvent) => {
    if (!isFileDrag(e)) return;
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0 || e.relatedTarget === null) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDragging(false);
      handleFilesDrop(e.dataTransfer.files);
    },
    [handleFilesDrop],
  );

  // Reset drag overlay if user cancels drag outside window or presses Esc
  useEffect(() => {
    const resetDrag = () => {
      dragCounterRef.current = 0;
      setIsDragging(false);
    };
    window.addEventListener("dragend", resetDrag);
    window.addEventListener("blur", resetDrag);
    return () => {
      window.removeEventListener("dragend", resetDrag);
      window.removeEventListener("blur", resetDrag);
    };
  }, []);

  const handleClearDanmaku = useCallback(() => {
    setDanmakuList([]);
    setDanmakuMeta(null);
    notify("已清空当前弹幕列表", "neutral");
  }, [notify]);

  const handleClearSubtitle = useCallback(() => {
    if (subtitleObjectUrlRef.current) {
      URL.revokeObjectURL(subtitleObjectUrlRef.current);
      subtitleObjectUrlRef.current = null;
    }
    setSubtitleTrack(null);
    notify("已移除字幕轨道", "neutral");
  }, [notify]);

  const handlePlayerStatus = useCallback(
    (message: string) => {
      notify(message, "neutral");
    },
    [notify],
  );

  const isDark = theme === "dark";
  const hxTheme = isDark ? "hx dark" : "hx";
  const statusToneClass =
    status.tone === "error"
      ? "text-[var(--bad)]"
      : status.tone === "success"
        ? "text-[var(--good)]"
        : undefined;

  return (
    <div
      className="flex min-h-dvh flex-col bg-[var(--page)] text-[var(--page-ink)] lg:h-dvh lg:overflow-hidden"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Cut Frost region: brand bar and guide dialog. The video stage below
          deliberately stays outside every .hx region, so the library's base
          styles for buttons, inputs and SVG never reach ArtPlayer. */}
      <div ref={chrome.ref} className={hxTheme}>
        <header
          data-hx-header
          className="sticky top-0 z-30 border-b border-[var(--page-rule)] bg-[var(--page)]"
        >
          <div className="mx-auto grid h-14 max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:h-16 sm:px-6">
            <div className="inline-flex min-w-0 items-center gap-3.5">
              <Hex6Wordmark theme={theme} height={20} />
              <span className="hidden h-4 w-px shrink-0 bg-[var(--page-rule-strong)] sm:block" />
              <div className="inline-flex min-w-0 items-baseline gap-2.5">
                <h1 className="font-display-en truncate text-lg leading-none tracking-wider">
                  DanmuDeck
                </h1>
                <span className="font-display-en hidden shrink-0 text-[11px] tracking-widest text-[var(--page-ink-subtle)] sm:inline">
                  BY HEX6
                </span>
              </div>
            </div>

            <div className="inline-flex shrink-0 items-center gap-2">
              <button
                type="button"
                className="quiet"
                data-hx-open={GUIDE_DIALOG_ID}
                aria-label="使用说明"
              >
                <Icon name="help" />
                <span className="hidden sm:inline">说明</span>
              </button>

              <a
                href="https://github.com/hexwarrior6/danmu-deck"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub 仓库（新窗口打开）"
                className="quiet inline-flex items-center gap-2.5 font-[550] whitespace-nowrap no-underline hover:bg-[var(--soft)]"
              >
                <Icon name="up" />
                <span className="font-display-en hidden tracking-wider sm:inline">
                  GITHUB
                </span>
              </a>

              <div className="hidden lg:block">
                <button
                  type="button"
                  className="quiet"
                  onClick={() => setPanelOpen((v) => !v)}
                  aria-label={panelOpen ? "收起控制面板" : "展开控制面板"}
                >
                  <Icon name="panel" />
                  <span className="font-display-en tracking-wider">
                    {panelOpen ? "HIDE" : "PANEL"}
                  </span>
                </button>
              </div>

              {/* Text link rather than a button: Cut Frost has no link style yet, so
                  this borrows the accent underline its own docs use for links. The
                  label is hidden below sm so the brand title keeps its room; padding
                  (marked important to beat the library's button reset) and matching
                  negative margins keep a text-line box with a touch-sized hit area. */}
              <button
                ref={bindThemeToggle}
                type="button"
                className="toggle group -my-3 py-3! text-[13px] underline decoration-(color:--o) decoration-2 underline-offset-4 max-sm:px-3!"
                aria-pressed={isDark}
                aria-label={
                  isDark ? "切换为暖纸白浅色模式" : "切换为探索黑暗色模式"
                }
              >
                <Icon
                  name={isDark ? "sun" : "moon"}
                  className="group-hover:text-(--o)"
                />
                <span className="hidden sm:inline group-hover:text-(--o)">
                  {isDark ? "浅色模式" : "深色模式"}
                </span>
              </button>
            </div>
          </div>
        </header>

        <GuideDialog />
      </div>

      {/* Main workspace: unified aligned deck (fits single viewport on desktop) */}
      <main className="mx-auto flex w-full max-w-[1560px] min-h-0 flex-1 flex-col justify-center p-3 sm:p-4 lg:p-5">
        <div className="flex flex-col border border-[var(--page-rule-strong)] bg-[var(--page-deck)] lg:h-full lg:min-h-0">
          <div
            className={`grid grid-cols-1 lg:min-h-0 lg:flex-1 ${
              panelOpen ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""
            }`}
          >
            {/* Left: Video stage (at least 16:9 on small screens, fills remaining viewport height on desktop) */}
            <section
              className={`relative isolate grid w-full bg-[#080B0C] lg:h-full lg:min-h-0 ${
                videoSource
                  ? "aspect-video overflow-hidden lg:aspect-auto"
                  : // The empty stage keeps a cinema ratio but grows with its content.
                    "min-h-[56vw]"
              }`}
            >
              {videoSource ? (
                <DanmuPlayer
                  source={videoSource}
                  subtitle={subtitleTrack}
                  danmakuList={danmakuList}
                  theme={theme}
                  onStatus={handlePlayerStatus}
                />
              ) : (
                // The stage is a fixed dark cinema surface, so its Cut Frost
                // region is always dark regardless of the page theme.
                <div className="hx dark flex w-full flex-col items-center justify-center p-6 text-center">
                  {/* Hex6 open-corner geometric accents */}
                  <span className="pointer-events-none absolute top-4 left-4 h-4 w-4 border-t-2 border-l-2 border-[#FF6A2B]" />
                  <span className="pointer-events-none absolute right-4 bottom-4 h-4 w-4 border-r-2 border-b-2 border-[#3A4652]" />

                  <p className="font-display-en text-xs tracking-[0.2em] text-[#FF6A2B]">
                    00 / READY TO PLAY
                  </p>
                  <h2 className="font-display-zh mt-2 text-2xl tracking-wide sm:text-3xl">
                    拖入本地视频与弹幕，即刻观看
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--mut)] sm:text-sm">
                    本地视频与字幕全程在浏览器端播放，不上传服务器；弹幕支持直接粘贴
                    B 站链接、人人视频单集 ID 或本地 XML / JSON 文件。
                  </p>
                  <div className="mt-2 flex justify-center">
                    <button
                      type="button"
                      className="action"
                      onClick={() => videoInputRef.current?.click()}
                    >
                      选择本地视频
                      <Icon name="video" />
                    </button>
                    <button
                      type="button"
                      className="border"
                      onClick={() => danmakuInputRef.current?.click()}
                    >
                      选择 XML / JSON 弹幕
                    </button>
                  </div>
                </div>
              )}

              {/* Drag overlay */}
              {isDragging ? (
                <div className="pointer-events-none absolute inset-0 z-[200] flex flex-col items-center justify-center border-2 border-dashed border-[var(--page-accent)] bg-[#080B0C]/90 text-[#F7F5EF]">
                  <p className="font-display-en text-xs tracking-[0.2em] text-[#FF6A2B]">
                    DROP FILES
                  </p>
                  <p className="font-display-zh mt-2 text-xl">
                    松开以加载视频、弹幕（XML/JSON）或字幕（SRT/VTT）
                  </p>
                </div>
              ) : null}
            </section>

            {/* Right: Unified flush side panel */}
            {panelOpen ? (
              <aside
                ref={panel.ref}
                className={`${hxTheme} flex flex-col gap-2.5 border-t border-[var(--page-rule)] p-4 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-l`}
              >
                {/* 01 / VIDEO SOURCE. Fields are named with aria-label and a
                    placeholder (Cut Frost's "搜索与筛选" pattern) so the panel
                    keeps fitting a single desktop viewport. */}
                <section className="grid grid-cols-1 gap-2.5">
                  <h2 className="title">
                    视频与字幕<small>01 / VIDEO</small>
                  </h2>

                  <button
                    type="button"
                    className="action w-full"
                    title="支持 MP4 / MKV / WebM 等浏览器可解码的格式"
                    onClick={() => videoInputRef.current?.click()}
                  >
                    选择本地视频
                    <Icon name="video" />
                  </button>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      loadLiveStream(liveUrlInput);
                    }}
                    className="grid grid-cols-1"
                  >
                    <div className="inline-flex items-center gap-2">
                      <div className="field min-w-0 flex-1">
                        <input
                          type="url"
                          inputMode="url"
                          aria-label="在线直播流地址"
                          value={liveUrlInput}
                          onChange={(e) => setLiveUrlInput(e.target.value)}
                          placeholder="粘贴 m3u8 直播流地址"
                          autoComplete="off"
                        />
                      </div>
                      <button type="submit" className="border">
                        加载
                      </button>
                    </div>
                  </form>

                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      className="quiet min-w-0 flex-1"
                      onClick={() => subtitleInputRef.current?.click()}
                    >
                      <span className="min-w-0 truncate">
                        {subtitleTrack
                          ? `字幕：${subtitleTrack.name}`
                          : "挂载本地字幕（.srt / .vtt）"}
                      </span>
                    </button>
                    {subtitleTrack ? (
                      <button
                        type="button"
                        className="icon"
                        aria-label="移除字幕"
                        title="移除字幕"
                        onClick={handleClearSubtitle}
                        dangerouslySetInnerHTML={{ __html: icon("close") }}
                      />
                    ) : null}
                  </div>
                </section>

                <div className="my-1.5 h-px bg-[var(--page-rule)]" />

                {/* 02 / DANMAKU */}
                <section className="grid grid-cols-1 gap-2.5">
                  <h2 className="title">
                    在线弹幕<small>02 / DANMAKU</small>
                  </h2>

                  {/* Platform selector */}
                  <div
                    ref={bindPlatformSeg}
                    className="seg"
                    role="group"
                    aria-label="弹幕来源"
                  >
                    <button
                      type="button"
                      value="bilibili"
                      aria-pressed={danmakuPlatform === "bilibili"}
                    >
                      哔哩哔哩
                    </button>
                    <button
                      type="button"
                      value="rrmj"
                      aria-pressed={danmakuPlatform === "rrmj"}
                    >
                      人人视频
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void fetchDanmakuByUrl(
                        danmakuUrlInput,
                        danmakuPlatform,
                      );
                    }}
                    className="grid grid-cols-1 gap-2.5"
                  >
                    <div className="field">
                      <input
                        type="text"
                        aria-label={
                          danmakuPlatform === "bilibili"
                            ? "视频链接或 BV 号"
                            : "单集弹幕 ID"
                        }
                        value={danmakuUrlInput}
                        onChange={(e) => setDanmakuUrlInput(e.target.value)}
                        placeholder={
                          danmakuPlatform === "bilibili"
                            ? "粘贴 B站视频链接或 BV 号"
                            : "输入单集弹幕数字 ID（如 331966）"
                        }
                        autoComplete="off"
                      />
                    </div>

                    {/* Both platforms share the control height here, so switching the
                        segment never shifts the rows below (nor the page on small screens). */}
                    <div className="inline-flex min-h-[42px] min-w-0 items-center gap-2">
                      <p className="hint min-w-0">
                        {danmakuPlatform === "bilibili"
                          ? "支持视频页链接、b23.tv 短链或 BV 号"
                          : "粘贴单集数字 ID"}
                      </p>
                      {danmakuPlatform === "rrmj" ? (
                        <button
                          type="button"
                          className="ghost shrink-0"
                          onClick={openGuide}
                        >
                          用书签一键提取 ID
                          <Icon name="arrow" />
                        </button>
                      ) : null}
                    </div>

                    <button
                      type="submit"
                      className="action w-full"
                      disabled={isFetchingDanmaku}
                      aria-busy={isFetchingDanmaku}
                    >
                      {isFetchingDanmaku ? "获取中" : "获取"}
                      <Icon name="arrow" />
                    </button>
                  </form>

                  {/* Local file fallback anchored cleanly at panel bottom */}
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      className="quiet min-w-0 flex-1"
                      onClick={() => danmakuInputRef.current?.click()}
                    >
                      <span className="min-w-0 truncate">
                        选择本地 XML / JSON 弹幕
                      </span>
                    </button>
                    {danmakuList.length > 0 ? (
                      <button
                        type="button"
                        className="icon"
                        aria-label="清空弹幕"
                        title="清空弹幕"
                        onClick={handleClearDanmaku}
                        dangerouslySetInnerHTML={{ __html: icon("close") }}
                      />
                    ) : null}
                  </div>
                </section>
              </aside>
            ) : null}
          </div>

          {/* Unified bottom deck bar: media info + danmaku count + status */}
          <footer
            className={`${hxTheme} flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--page-rule)] px-4 py-2.5`}
          >
            <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
              <span className="chip min-w-0 max-w-full sm:max-w-[400px]">
                <i className="dot" />
                <span className="min-w-0 truncate">
                  {videoSource ? videoSource.title : "等待加载视频源"}
                </span>
              </span>

              {danmakuMeta ? (
                <span className="chip">
                  {danmakuMeta.platform} · {danmakuList.length} 条弹幕
                </span>
              ) : null}

              {subtitleTrack ? (
                <span className="chip max-w-[220px]">
                  <span className="min-w-0 truncate">{subtitleTrack.name}</span>
                </span>
              ) : null}
            </div>

            <p
              className="sub inline-flex min-w-0 items-center gap-2"
              role="status"
            >
              <span className="font-display-en shrink-0 tracking-widest">
                STATUS
              </span>
              <span className="h-3 w-px shrink-0 bg-[var(--page-rule-strong)]" />
              <span className={`min-w-0 truncate ${statusToneClass ?? ""}`}>
                {status.text}
              </span>
            </p>
          </footer>
        </div>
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
    </div>
  );
}
