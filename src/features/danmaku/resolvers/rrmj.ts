import { parseJsonDanmaku } from "@/features/danmaku/normalize";
import type { DanmakuItem } from "@/features/danmaku/types";
import { fetchBufferWithLimits } from "./safety";

const PURE_DIGITS = /^\d{3,12}$/;

export function isRrmjInput(input: string): boolean {
  const trimmed = input.trim();
  if (PURE_DIGITS.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    return (
      host.includes("rrmj") ||
      host === "rr.tv" ||
      host.endsWith(".rr.tv") ||
      host.includes("rrsp")
    );
  } catch {
    return false;
  }
}

function extractRrmjEpisodeId(input: string): string | null {
  const trimmed = input.trim();
  if (PURE_DIGITS.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    const paramId =
      url.searchParams.get("episodeId") ||
      url.searchParams.get("episode_id") ||
      url.searchParams.get("id");
    if (paramId && PURE_DIGITS.test(paramId)) {
      return paramId;
    }

    const pathMatch = url.pathname.match(/\/(?:EPISODE|episode|play|video|detail)\/(\d+)/i);
    if (pathMatch) return pathMatch[1];

    const trailingNum = url.pathname.match(/(\d{4,12})\/?$/);
    if (trailingNum) return trailingNum[1];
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

  // Direct RRMJ static danmaku endpoint URL
  let targetUrl = "";
  let episodeId: string | null = null;

  if (trimmed.includes("static-dm.rrmj.plus")) {
    targetUrl = trimmed;
    episodeId = extractRrmjEpisodeId(trimmed);
  } else {
    episodeId = extractRrmjEpisodeId(trimmed);
    if (!episodeId) {
      throw new Error("未能从该人人视频链接中识别出剧集弹幕 ID，请检查链接或直接输入剧集 ID");
    }
    targetUrl = `https://static-dm.rrmj.plus/v1/produce/danmu/EPISODE/${encodeURIComponent(episodeId)}`;
  }

  try {
    const { buffer } = await fetchBufferWithLimits(targetUrl, {
      timeoutMs: 10_000,
    });
    const text = buffer.toString("utf-8");
    const items = parseJsonDanmaku(text);
    if (items.length === 0) {
      throw new Error("人人视频接口未返回有效弹幕数据（接口可能已失效或该剧集无弹幕）");
    }
    return {
      title: episodeId ? `人人视频 #${episodeId}` : "人人视频弹幕",
      items,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    throw new Error(`人人视频弹幕获取失败：${message}`);
  }
}
