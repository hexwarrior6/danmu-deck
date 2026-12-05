"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Check, Copy, X } from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

function buildBookmarkletCode(origin: string): string {
  const safeOrigin = origin.replace(/'/g, "");
  return `javascript:(function(){var o='${safeOrigin}';var es=performance.getEntriesByType('resource').map(function(e){return e.name;});var dm='';for(var i=es.length-1;i>=0;i--){if(/\\/v1\\/produce\\/danmu\\/EPISODE\\/\\d+/i.test(es[i])||/comment\\.bilibili\\.com\\/\\d+\\.xml/i.test(es[i])){dm=es[i];break;}}if(!dm&&/bilibili\\.com\\/video\\//i.test(location.href)){dm=location.href;}if(!dm){alert('未检测到当前集的弹幕请求，请先开始播放视频（或切换一下集数）后再点击此书签。');return;}window.open(o+'/?danmaku='+encodeURIComponent(dm),'_blank');})();`;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  const [origin, setOrigin] = useState("https://danmu-deck.vercel.app");
  const [copied, setCopied] = useState(false);
  const bookmarkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const bookmarkletCode = useMemo(
    () => buildBookmarkletCode(origin),
    [origin],
  );

  // Set javascript: href via DOM ref to keep React happy and drag-to-bookmarks working
  useEffect(() => {
    if (open && bookmarkRef.current) {
      bookmarkRef.current.setAttribute("href", bookmarkletCode);
    }
  }, [open, bookmarkletCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B0C]/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-baseline gap-3">
            <span className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              GUIDE
            </span>
            <h2
              id="guide-modal-title"
              className="font-display-zh text-xl tracking-wide"
            >
              使用说明
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭说明文档"
            className="border border-[var(--border)] p-1.5 text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex flex-col gap-6 overflow-y-auto px-5 py-5 text-sm leading-relaxed">
          {/* 01 Quick Start */}
          <section className="flex flex-col gap-2">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              01 / QUICK START · 快速上手
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[var(--fg-muted)]">
              <li>
                <strong className="text-[var(--fg)]">本地视频</strong>：点击「选择本地视频文件」或直接将视频（MP4 / MKV / WebM 等）拖入页面任意位置。
              </li>
              <li>
                <strong className="text-[var(--fg)]">在线直播流</strong>：在视频源输入框粘贴 <code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">.m3u8</code> 地址并点击「加载」。
              </li>
              <li>
                <strong className="text-[var(--fg)]">本地字幕</strong>：支持点击选择或直接拖入 <code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">.srt</code> / <code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">.vtt</code> 字幕文件。
              </li>
            </ul>
          </section>

          {/* 02 Bookmarklet */}
          <section className="flex flex-col gap-3 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              02 / BOOKMARKLET · 人人视频 / B站 一键提取书签
            </h3>
            <p className="text-xs text-[var(--fg-muted)]">
              人人视频剧集页地址只包含剧集编号、不显示单集弹幕 ID。把下方按钮<strong className="text-[var(--fg)]">直接拖到浏览器书签栏</strong>；以后在人人视频或 B 站播放页看剧时点一下书签，即可自动提取当前集弹幕并在 DanmuDeck 中打开，无需翻开发者工具：
            </p>
            <div className="flex flex-wrap items-center gap-2.5 border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <a
                ref={bookmarkRef}
                onClick={(e) => e.preventDefault()}
                title="请按住鼠标将此按钮拖到浏览器书签栏"
                className="inline-flex items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] no-underline cursor-grab active:cursor-grabbing"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>发到 DanmuDeck</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyBookmarklet()}
                className="inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] transition-colors hover:border-[var(--accent)] cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? "已复制书签代码" : "复制书签代码"}</span>
              </button>
              <span className="text-[11px] text-[var(--fg-subtle)]">
                拖动橙色按钮到书签栏即可（不要直接点击）
              </span>
            </div>
          </section>

          {/* 03 Danmaku Sources */}
          <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              03 / DANMAKU · 手动加载方式
            </h3>
            <div className="overflow-x-auto border border-[var(--border)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg)]">
                    <th className="px-3 py-2 font-medium">来源</th>
                    <th className="px-3 py-2 font-medium">支持输入示例</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">哔哩哔哩</td>
                    <td className="px-3 py-2">
                      视频页链接（支持分 P <code className="text-[var(--fg)]">?p=2</code>）、<code className="text-[var(--fg)]">b23.tv</code> 短链、或直接输入 <code className="text-[var(--fg)]">BV...</code> 号
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">人人视频</td>
                    <td className="px-3 py-2">
                      推荐使用上方书签一键提取；也支持直接粘贴单集弹幕直链或单集数字 ID
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">弹幕直链</td>
                    <td className="px-3 py-2">
                      返回标准 B 站 XML 或常见 JSON 格式的公网 HTTP(S) 链接
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">本地文件</td>
                    <td className="px-3 py-2">
                      直接拖入或选择本地 <code className="text-[var(--fg)]">.xml</code> / <code className="text-[var(--fg)]">.json</code> 文件（兼容滚动、顶部、底部弹幕）
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 04 Controls & Privacy */}
          <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              04 / CONTROLS &amp; PRIVACY · 控制与隐私
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[var(--fg-muted)]">
              <li>
                <strong className="text-[var(--fg)]">隐私保护</strong>：本地视频、字幕与本地弹幕文件全程在浏览器内存中播放，不上传服务器。
              </li>
              <li>
                <strong className="text-[var(--fg)]">URL 直达参数</strong>：支持 <code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">?stream=...&amp;danmaku=...</code> 直接载入直播流与弹幕。
              </li>
              <li>
                <strong className="text-[var(--fg)]">快捷键</strong>：<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">Space</code> 播放/暂停、<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">← / →</code> 快退快进、<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">↑ / ↓</code> 音量调节。
              </li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--fg-subtle)]">
          <span>按 ESC 或点击空白处关闭</span>
          <button
            type="button"
            onClick={onClose}
            className="bg-[var(--accent)] px-4 py-1.5 text-xs font-medium text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
}
