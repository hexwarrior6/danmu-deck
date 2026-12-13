"use client";

import { useEffect, useRef, useState } from "react";
import { icon } from "@hexwarrior6/web-ui";
import { Icon } from "@/lib/hex6";

export const GUIDE_DIALOG_ID = "hx-guide";

// Extracts the latest RRMJ single-episode danmaku ID from loaded network resources,
// copies it to clipboard, and shows a prompt so user can paste straight into DanmuDeck.
const RRMJ_ID_BOOKMARKLET =
  "javascript:(function(){var es=performance.getEntriesByType('resource').map(function(e){return e.name;});var id='';for(var i=es.length-1;i>=0;i--){var m=es[i].match(/\\/v1\\/produce\\/danmu\\/EPISODE\\/(\\d+)/i);if(m){id=m[1];break;}}if(!id){alert('未检测到人人视频弹幕请求，请先开始播放当前集（或切换一下集数）后再点击此书签。');return;}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(id).catch(function(){});}window.prompt('已提取当前集弹幕 ID（已尝试自动复制），直接粘贴到 DanmuDeck「人人视频」输入框即可：',id);})();";

// Cut Frost modal dialog that holds the in-app guide. It must live inside the
// mounted region that owns the header, so mount() binds Esc, backdrop and
// button.close, and native showModal() keeps the player inert while it is open.
export function GuideDialog() {
  const [copied, setCopied] = useState(false);
  const bookmarkRef = useRef<HTMLAnchorElement | null>(null);

  // Set javascript: href via DOM ref to keep React happy and drag-to-bookmarks working
  useEffect(() => {
    bookmarkRef.current?.setAttribute("href", RRMJ_ID_BOOKMARKLET);
  }, []);

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(RRMJ_ID_BOOKMARKLET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <dialog
      id={GUIDE_DIALOG_ID}
      className="modal"
      aria-labelledby="hx-guide-title"
      onClose={() => setCopied(false)}
    >
      {/* Cut Frost 0.2.0 fixes the dialog at 392px and has no size variant, so
          the guide restores the wider reading column it had before migration. */}
      <div className="dialog" style={{ width: "min(100%, 672px)" }}>
        <div className="modalHead">
          <h3 id="hx-guide-title">使用说明</h3>
          <button
            type="button"
            className="icon close"
            aria-label="关闭说明文档"
            autoFocus
            dangerouslySetInnerHTML={{ __html: icon("close") }}
          />
        </div>

        <div className="grid grid-cols-1 gap-5">
          {/* 01 Quick Start */}
          <section>
            <h4 className="title">
              快速上手<small>01</small>
            </h4>
            <ul className="hint grid grid-cols-1 gap-1.5 leading-relaxed">
              <li>
                <strong className="text-[var(--ink)]">本地视频</strong>
                ：点击「选择本地视频」或直接将视频（MP4 / MKV / WebM
                等）拖入页面任意位置。
              </li>
              <li>
                <strong className="text-[var(--ink)]">在线直播流</strong>：在直播流输入框粘贴
                <code>.m3u8</code> 地址并点击「加载」。
              </li>
              <li>
                <strong className="text-[var(--ink)]">本地字幕</strong>
                ：支持点击选择或直接拖入 <code>.srt</code> / <code>.vtt</code>{" "}
                字幕文件。
              </li>
            </ul>
          </section>

          {/* 02 Bookmarklet */}
          <section>
            <h4 className="title">
              提取书签<small>02</small>
            </h4>
            <p>
              人人视频剧集页地址不显示单集弹幕 ID。把下方按钮
              <strong className="text-[var(--ink)]">拖到浏览器书签栏</strong>
              ；在人人视频播放页点一下书签，即可直接弹出并复制当前集的数字 ID，回到
              DanmuDeck 切到「人人视频」粘贴即可（不打断已加载的本地视频）。
            </p>
            <div className="inline-flex w-full flex-wrap items-center gap-2.5 border-[1px] border-[var(--line)] bg-[var(--soft)] p-3">
              <a
                ref={bookmarkRef}
                onClick={(e) => e.preventDefault()}
                title="请按住鼠标将此按钮拖到浏览器书签栏"
                className="action shrink-0 cursor-grab font-[550] whitespace-nowrap no-underline active:cursor-grabbing"
              >
                提取人人弹幕 ID
                <Icon name="arrow" />
              </a>
              {/* min-width is reserved for the longer "copied" label (important, to beat
                  the library's button reset), so confirming never resizes or re-wraps
                  this row. A toast cannot be used here: it layers below open modals. */}
              <button
                type="button"
                className="quiet min-w-[152px]!"
                onClick={() => void handleCopyBookmarklet()}
              >
                {copied ? (
                  <>
                    <Icon name="check" className="text-[var(--good)]" />
                    已复制书签代码
                  </>
                ) : (
                  <>
                    <Icon name="copy" />
                    复制书签代码
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 03 Danmaku Sources */}
          <section>
            <h4 className="title">
              弹幕加载方式<small>03</small>
            </h4>
            <div>
              <div className="row">
                <div>
                  哔哩哔哩
                  <small>
                    粘贴视频页链接（支持分 P <code>?p=2</code>）、
                    <code>b23.tv</code> 短链或 <code>BV</code> 号
                  </small>
                </div>
              </div>
              <div className="row">
                <div>
                  人人视频
                  <small>
                    用上方书签提取单集数字 ID（如 <code>331966</code>）后粘贴
                  </small>
                </div>
              </div>
              <div className="row">
                <div>
                  本地文件
                  <small>
                    直接拖入或选择本地 <code>.xml</code> / <code>.json</code>{" "}
                    文件（兼容滚动、顶部、底部弹幕）
                  </small>
                </div>
              </div>
            </div>
          </section>

          {/* 04 Controls & Privacy */}
          <section>
            <h4 className="title">
              控制与隐私<small>04</small>
            </h4>
            <ul className="hint grid grid-cols-1 gap-1.5 leading-relaxed">
              <li>
                <strong className="text-[var(--ink)]">隐私保护</strong>
                ：本地视频、字幕与本地弹幕文件全程在浏览器内存中播放，不上传服务器。
              </li>
              <li>
                <strong className="text-[var(--ink)]">URL 直达参数</strong>：支持{" "}
                <code>?stream=...&amp;danmaku=...</code> 直接载入直播流与弹幕。
              </li>
              <li>
                <strong className="text-[var(--ink)]">快捷键</strong>：
                <code>Space</code> 播放/暂停、<code>← / →</code> 快退快进、
                <code>↑ / ↓</code> 音量调节。
              </li>
            </ul>
          </section>
        </div>

        <div className="dialogActions">
          <button type="button" className="action close">
            知道了
            <Icon name="arrow" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
