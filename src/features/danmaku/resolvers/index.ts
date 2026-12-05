import { normalizeDanmakuText } from "@/features/danmaku/normalize";
import type { DanmakuFetchResponse } from "@/features/danmaku/types";
import { isBilibiliInput, resolveBilibiliDanmaku } from "./bilibili";
import { isRrmjInput, resolveRrmjDanmaku } from "./rrmj";
import { assertSafePublicUrl, fetchBufferWithLimits } from "./safety";

export type DanmakuPlatformHint = "bilibili" | "rrmj";

export async function resolveDanmakuFromInput(
  rawInput: string,
  platform?: DanmakuPlatformHint,
): Promise<DanmakuFetchResponse> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error(
      platform === "rrmj"
        ? "请输入人人视频单集弹幕 ID"
        : platform === "bilibili"
          ? "请粘贴 B 站视频链接或 BV 号"
          : "请先输入链接或弹幕 ID",
    );
  }

  if (platform === "bilibili") {
    const { title, items } = await resolveBilibiliDanmaku(trimmed);
    return {
      ok: true,
      platform: "bilibili",
      title,
      count: items.length,
      items,
    };
  }

  if (platform === "rrmj") {
    const { title, items } = await resolveRrmjDanmaku(trimmed);
    return {
      ok: true,
      platform: "rrmj",
      title,
      count: items.length,
      items,
    };
  }

  // Auto-detect when platform is not explicitly provided (e.g. URL query param ?danmaku=...)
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
      "未从该链接中解析到弹幕；请确认选择正确的平台或使用本地 XML/JSON 文件",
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
