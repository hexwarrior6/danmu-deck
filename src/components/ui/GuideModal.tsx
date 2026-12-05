"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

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

          {/* 02 Danmaku Sources */}
          <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              02 / DANMAKU · 弹幕加载方式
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
                      剧集链接、弹幕接口链接，或直接输入纯数字剧集弹幕 ID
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

          {/* 03 Controls & URL params */}
          <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              03 / CONTROLS &amp; URL · 控制与直达参数
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[var(--fg-muted)]">
              <li>
                右侧面板可实时调节<strong className="text-[var(--fg)]">弹幕速度（0.5x–2.0x）、不透明度、字号、显示区域（25%–100%）与防重叠</strong>，设置会自动保存在本地浏览器。
              </li>
              <li>
                支持通过 URL 参数直接加载直播流与在线弹幕，便于收藏或分享：
                <div className="mt-1.5 overflow-x-auto border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)]">
                  ?stream=直播流地址&amp;danmaku=视频页或弹幕链接
                </div>
              </li>
              <li>
                播放器常用快捷键：<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">Space</code> 播放/暂停、<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">← / →</code> 快退快进、<code className="border border-[var(--border)] bg-[var(--bg-subtle)] px-1 py-0.5 text-[var(--fg)]">↑ / ↓</code> 音量调节。
              </li>
            </ul>
          </section>

          {/* 04 Privacy & FAQ */}
          <section className="flex flex-col gap-2 border-t border-[var(--border)] pt-5">
            <h3 className="font-display-en text-xs tracking-widest text-[var(--accent)]">
              04 / PRIVACY &amp; FAQ · 隐私与常见问题
            </h3>
            <ul className="flex flex-col gap-1.5 text-xs text-[var(--fg-muted)]">
              <li>
                <strong className="text-[var(--fg)]">本地文件会上传吗？</strong> 不会。本地视频、字幕与本地弹幕文件全程在你的浏览器内存中读取与播放，不经过服务器。
              </li>
              <li>
                <strong className="text-[var(--fg)]">为什么有时在线弹幕获取失败？</strong> 线上平台接口（如 B 站对云主机节点的偶发风控，或人人视频旧接口调整）可能受限；此时可直接下载 XML/JSON 弹幕文件拖入页面作为稳定兜底。
              </li>
              <li>
                <strong className="text-[var(--fg)]">直播流无法播放？</strong> 请确认链接为有效的 <code className="text-[var(--fg)]">.m3u8</code> 地址且目标服务器允许跨域（CORS）访问。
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
