import { normalizeDanmakuText } from "@/features/danmaku/normalize";
import type { DanmakuFetchResponse } from "@/features/danmaku/types";
import { isBilibiliInput, resolveBilibiliDanmaku } from "./bilibili";
import { isRrmjInput, resolveRrmjDanmaku } from "./rrmj";
import { assertSafePublicUrl, fetchBufferWithLimits } from "./safety";

export async function resolveDanmakuFromInput(
  rawInput: string,
): Promise<DanmakuFetchResponse> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("请先粘贴 B 站 / 人人视频链接，或弹幕直链 URL");
  }

  if (isBilibiliInput(trimmed)) {
    const { title, items } = await resolveBilibiliDanmaku(trimmed);
    return {
      ok: true,
      platform: "bilibili",
      title,
      count: items.length,
      items,
    };
  }

  if (isRrmjInput(trimmed)) {
    const { title, items } = await resolveRrmjDanmaku(trimmed);
    return {
      ok: true,
      platform: "rrmj",
      title,
      count: items.length,
      items,
    };
  }

  // Fallback: direct XML / JSON danmaku URL
  const parsedUrl = assertSafePublicUrl(trimmed);
  const { buffer } = await fetchBufferWithLimits(parsedUrl.toString());
  const text = buffer.toString("utf-8");
  const items = normalizeDanmakuText(text);

  if (items.length === 0) {
    throw new Error(
      "未从该链接中解析到弹幕；目前支持 B 站视频页链接、人人视频链接/ID 或标准 XML/JSON 弹幕直链",
    );
  }

  return {
    ok: true,
    platform: "direct",
    title: parsedUrl.pathname.split("/").pop() || parsedUrl.hostname,
    count: items.length,
    items,
  };
}
