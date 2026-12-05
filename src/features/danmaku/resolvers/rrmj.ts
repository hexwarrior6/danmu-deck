import { parseJsonDanmaku } from "@/features/danmaku/normalize";
import type { DanmakuItem } from "@/features/danmaku/types";
import { fetchBufferWithLimits } from "./safety";

const PURE_DIGITS = /^\d{3,12}$/;
const EPISODE_DANMU_PATH = /\/v1\/produce\/danmu\/EPISODE\/(\d+)/i;
const DRAMA_PAGE_PATH = /\/(?:pc\/)?drama\/(\d+)/i;

export function isRrmjInput(input: string): boolean {
  const trimmed = input.trim();
  if (PURE_DIGITS.test(trimmed)) return true;
  if (EPISODE_DANMU_PATH.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    return (
      host.includes("yichengwlkj") ||
      host.includes("rrmj") ||
      host === "rr.tv" ||
      host.endsWith(".rr.tv") ||
      host.includes("rrsp")
    );
  } catch {
    return false;
  }
}

function extractEpisodeId(input: string): string | null {
  const trimmed = input.trim();
  if (PURE_DIGITS.test(trimmed)) return trimmed;

  const danmuPathMatch = trimmed.match(EPISODE_DANMU_PATH);
  if (danmuPathMatch) return danmuPathMatch[1];

  try {
    const url = new URL(trimmed);
    const paramId =
      url.searchParams.get("episodeSid") ||
      url.searchParams.get("episodeId") ||
      url.searchParams.get("episode_id");
    if (paramId && PURE_DIGITS.test(paramId)) {
      return paramId;
    }

    const pathMatch = url.pathname.match(/\/(?:EPISODE|episode)\/(\d+)/i);
    if (pathMatch) return pathMatch[1];
  } catch {
    // ignore
  }
  return null;
}

export async function resolveRrmjDanmaku(rawInput: string): Promise<{
  title: string;
  items: DanmakuItem[];
}> {
  const trimmed = rawInput.trim();

  // Direct /v1/produce/danmu/EPISODE/{id} URL on any domain
  if (EPISODE_DANMU_PATH.test(trimmed) && /^https?:\/\//i.test(trimmed)) {
    const episodeId = extractEpisodeId(trimmed);
    const { buffer } = await fetchBufferWithLimits(trimmed, {
      timeoutMs: 10_000,
    });
    const items = parseJsonDanmaku(buffer.toString("utf-8"));
    if (items.length === 0) {
      throw new Error("未在该弹幕接口中解析到有效弹幕数据");
    }
    return {
      title: episodeId ? `人人视频 #${episodeId}` : "人人视频弹幕",
      items,
    };
  }

  // Drama overview page (/pc/drama/49705) has dramaId only, not episodeSid
  if (DRAMA_PAGE_PATH.test(trimmed) && !extractEpisodeId(trimmed)) {
    throw new Error(
      "该链接为剧集页地址（不含单集弹幕 ID），请在播放页点击书签栏「发到 DanmuDeck」一键提取（可在右上角「说明」中拖入书签栏）",
    );
  }

  const episodeId = extractEpisodeId(trimmed);
  if (!episodeId) {
    throw new Error(
      "未能识别单集弹幕 ID；请使用右上角「说明」里的浏览器书签在播放页一键提取，或直接输入单集弹幕 ID",
    );
  }

  const endpoints = [
    `https://static-dm.yichengwlkj.com/v1/produce/danmu/EPISODE/${encodeURIComponent(episodeId)}`,
    `https://static-dm.rrmj.plus/v1/produce/danmu/EPISODE/${encodeURIComponent(episodeId)}`,
  ];

  let lastError: Error | null = null;
  for (const endpoint of endpoints) {
    try {
      const { buffer } = await fetchBufferWithLimits(endpoint, {
        timeoutMs: 10_000,
      });
      const items = parseJsonDanmaku(buffer.toString("utf-8"));
      if (items.length > 0) {
        return {
          title: `人人视频 #${episodeId}`,
          items,
        };
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("请求失败");
    }
  }

  throw new Error(
    `人人视频弹幕获取失败：${lastError?.message || "未获取到有效弹幕数据"}`,
  );
}
