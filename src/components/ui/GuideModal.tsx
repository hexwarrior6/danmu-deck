"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Check, Copy, X } from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

// Extracts the latest RRMJ single-episode danmaku ID from loaded network resources,
// copies it to clipboard, and shows a prompt so user can paste straight into DanmuDeck.
const RRMJ_ID_BOOKMARKLET =
  "javascript:(function(){var es=performance.getEntriesByType('resource').map(function(e){return e.name;});var id='';for(var i=es.length-1;i>=0;i--){var m=es[i].match(/\\/v1\\/produce\\/danmu\\/EPISODE\\/(\\d+)/i);if(m){id=m[1];break;}}if(!id){alert('未检测到人人视频弹幕请求，请先开始播放当前集（或切换一下集数）后再点击此书签。');return;}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(id).catch(function(){});}window.prompt('已提取当前集弹幕 ID（已尝试自动复制），直接粘贴到 DanmuDeck「人人视频」输入框即可：',id);})();";

export function GuideModal({ open, onClose }: GuideModalProps) {
  const [copied, setCopied] = useState(false);
  const bookmarkRef = useRef<HTMLAnchorElement | null>(null);

  // Set javascript: href via DOM ref to keep React happy and drag-to-bookmarks working
  useEffect(() => {
    if (open && bookmarkRef.current) {
      bookmarkRef.current.setAttribute("href", RRMJ_ID_BOOKMARKLET);
    }
  }, [open]);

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
      await navigator.clipboard.writeText(RRMJ_ID_BOOKMARKLET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#080B0C]/80 p-4"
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
              02 / BOOKMARKLET · 人人视频弹幕 ID 提取书签
            </h3>
            <p className="text-xs text-[var(--fg-muted)]">
              人人视频剧集页地址不显示单集弹幕 ID。把下方橙色按钮<strong className="text-[var(--fg)]">拖到浏览器书签栏</strong>；在人人视频播放页点一下书签，即可直接弹出并复制当前集的数字 ID，回到 DanmuDeck 切到「人人视频」粘贴即可（不打断已加载的本地视频）：
            </p>
            <div className="flex flex-wrap items-center gap-2.5 border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
              <a
                ref={bookmarkRef}
                onClick={(e) => e.preventDefault()}
                title="请按住鼠标将此按钮拖到浏览器书签栏"
                className="inline-flex items-center gap-1.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] no-underline cursor-grab active:cursor-grabbing"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>提取人人弹幕 ID</span>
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
              03 / DANMAKU · 弹幕加载方式
            </h3>
            <div className="overflow-x-auto border border-[var(--border)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg)]">
                    <th className="px-3 py-2 font-medium">方式</th>
                    <th className="px-3 py-2 font-medium">输入内容</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">哔哩哔哩</td>
                    <td className="px-3 py-2">
                      直接粘贴视频页链接（支持分 P <code className="text-[var(--fg)]">?p=2</code>）、<code className="text-[var(--fg)]">b23.tv</code> 短链或 <code className="text-[var(--fg)]">BV...</code> 号
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--fg)]">人人视频</td>
                    <td className="px-3 py-2">
                      用上方书签提取单集数字 ID（如 <code className="text-[var(--fg)]">331966</code>）粘贴即可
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
    </div>,
    document.body,
  );
}
