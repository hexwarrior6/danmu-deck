import { inflateRawSync } from "node:zlib";
import { parseXmlDanmaku } from "@/features/danmaku/normalize";
import type { DanmakuItem } from "@/features/danmaku/types";
import { assertSafePublicUrl, fetchBufferWithLimits } from "./safety";

const BVID_REGEX = /\b(BV[0-9A-Za-z]{10})\b/;
const AID_REGEX = /(?:^|\/|\b)av(\d+)\b/i;

export function isBilibiliInput(input: string): boolean {
  const trimmed = input.trim();
  if (BVID_REGEX.test(trimmed)) return true;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    return (
      host === "b23.tv" ||
      host.endsWith(".b23.tv") ||
      host === "bilibili.com" ||
      host.endsWith(".bilibili.com")
    );
  } catch {
    return false;
  }
}

async function expandShortUrlIfNeeded(input: string): Promise<string> {
  try {
    const url = new URL(input);
    if (url.hostname.toLowerCase() === "b23.tv" || url.hostname.toLowerCase().endsWith(".b23.tv")) {
      assertSafePublicUrl(url.toString());
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const resp = await fetch(url.toString(), {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          },
        });
        return resp.url || input;
      } finally {
        clearTimeout(timer);
      }
    }
  } catch {
    // ignore and let downstream parse
  }
  return input;
}

function decodeXmlBuffer(buffer: Buffer): string {
  const utf8 = buffer.toString("utf-8");
  if (utf8.includes("<d ") || utf8.trimStart().startsWith("<?xml") || utf8.trimStart().startsWith("<i>")) {
    return utf8;
  }
  try {
    return inflateRawSync(buffer).toString("utf-8");
  } catch {
    return utf8;
  }
}

interface BilibiliPageItem {
  page: number;
  cid: number;
  part?: string;
}

interface BilibiliPagelistResponse {
  code: number;
  message?: string;
  data?: BilibiliPageItem[];
}

export async function resolveBilibiliDanmaku(rawInput: string): Promise<{
  title: string;
  items: DanmakuItem[];
}> {
  const expanded = await expandShortUrlIfNeeded(rawInput.trim());

  // Direct comment.bilibili.com XML URL
  if (expanded.includes("comment.bilibili.com/") && expanded.includes(".xml")) {
    const { buffer } = await fetchBufferWithLimits(expanded, {
      headers: { Referer: "https://www.bilibili.com/" },
    });
    const xml = decodeXmlBuffer(buffer);
    const items = parseXmlDanmaku(xml);
    if (items.length === 0) {
      throw new Error("未在该 B 站弹幕 XML 中解析到有效弹幕");
    }
    return { title: "B站 XML 弹幕", items };
  }

  const bvidMatch = expanded.match(BVID_REGEX);
  const aidMatch = expanded.match(AID_REGEX);

  let pageNum = 1;
  try {
    const parsedUrl = new URL(expanded);
    const pParam = parsedUrl.searchParams.get("p");
    if (pParam) {
      const pInt = Number.parseInt(pParam, 10);
      if (!Number.isNaN(pInt) && pInt >= 1) pageNum = pInt;
    }
  } catch {
    // plain BV string without URL
  }

  // Use /x/player/pagelist instead of /x/web-interface/view to avoid HTTP 412 anti-bot blocks
  let pagelistUrl = "";
  if (bvidMatch) {
    pagelistUrl = `https://api.bilibili.com/x/player/pagelist?bvid=${encodeURIComponent(bvidMatch[1])}`;
  } else if (aidMatch) {
    pagelistUrl = `https://api.bilibili.com/x/player/pagelist?aid=${encodeURIComponent(aidMatch[1])}`;
  } else {
    throw new Error("未能从该 B 站链接中提取到 BV 号或 AV 号，请粘贴视频页链接（如 bilibili.com/video/BV...）");
  }

  const { buffer: pageBuf } = await fetchBufferWithLimits(pagelistUrl, {
    headers: { Referer: "https://www.bilibili.com/" },
  });

  const pageJson = JSON.parse(pageBuf.toString("utf-8")) as BilibiliPagelistResponse;
  if (pageJson.code !== 0 || !Array.isArray(pageJson.data) || pageJson.data.length === 0) {
    throw new Error(
      `B 站分 P 信息获取失败（${pageJson.message || `code ${pageJson.code}`}），可能受风控或视频不可访问`,
    );
  }

  const pages = pageJson.data;
  const targetPage =
    pages.find((p) => p.page === pageNum) ?? pages[pageNum - 1] ?? pages[0];
  const cid = targetPage?.cid;

  if (!cid) {
    throw new Error("未找到该 B 站视频对应的弹幕分 P（cid）");
  }

  const xmlEndpoints = [
    `https://comment.bilibili.com/${cid}.xml`,
    `https://api.bilibili.com/x/v1/dm/list.so?oid=${cid}`,
  ];

  let xmlText = "";
  let lastError: Error | null = null;
  for (const endpoint of xmlEndpoints) {
    try {
      const { buffer: xmlBuf } = await fetchBufferWithLimits(endpoint, {
        headers: { Referer: "https://www.bilibili.com/" },
      });
      xmlText = decodeXmlBuffer(xmlBuf);
      if (xmlText.includes("<d ")) break;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("弹幕 XML 请求失败");
    }
  }

  if (!xmlText) {
    throw lastError ?? new Error("B 站弹幕 XML 获取失败");
  }

  const items = parseXmlDanmaku(xmlText);
  if (items.length === 0) {
    throw new Error("B 站弹幕接口返回为空，该视频暂无弹幕或当前节点被限流");
  }

  const fallbackId = bvidMatch ? bvidMatch[1] : `av${aidMatch?.[1]}`;
  const partTitle = targetPage.part?.trim();
  const title = partTitle
    ? pages.length > 1
      ? `P${targetPage.page} ${partTitle}`
      : partTitle
    : fallbackId;

  return { title, items };
}
