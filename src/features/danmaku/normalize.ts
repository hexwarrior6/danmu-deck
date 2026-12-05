import type { DanmakuItem, DanmakuMode } from "./types";

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function intColorToHex(colorValue: number | string | undefined): string {
  if (typeof colorValue === "string") {
    const trimmed = colorValue.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return "#" + (parsed & 0xffffff).toString(16).padStart(6, "0");
    }
    return "#ffffff";
  }
  if (typeof colorValue === "number" && Number.isFinite(colorValue) && colorValue >= 0) {
    return "#" + (Math.floor(colorValue) & 0xffffff).toString(16).padStart(6, "0");
  }
  return "#ffffff";
}

function mapBilibiliMode(rawType: number): DanmakuMode | null {
  if (rawType === 1 || rawType === 2 || rawType === 3) return 0; // rolling
  if (rawType === 5) return 1; // top
  if (rawType === 4) return 2; // bottom
  return null;
}

/**
 * Parse standard Bilibili-compatible XML danmaku (<d p="...">text</d>).
 * Works in both Node.js (Route Handlers) and browser without DOMParser.
 */
export function parseXmlDanmaku(xmlText: string): DanmakuItem[] {
  const regex = /<d\s+p="([^"]+)">([\s\S]*?)<\/d>/g;
  const items: DanmakuItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(xmlText)) !== null) {
    const attrs = match[1].split(",");
    const text = decodeXmlEntities(match[2]).trim();
    if (!text || attrs.length < 4) continue;

    const time = Number.parseFloat(attrs[0]);
    const rawType = Number.parseInt(attrs[1], 10);
    const mode = mapBilibiliMode(rawType);
    if (Number.isNaN(time) || time < 0 || mode === null) continue;

    items.push({
      text,
      time,
      mode,
      color: intColorToHex(attrs[3]),
    });
  }

  items.sort((a, b) => a.time - b.time);
  return items;
}

/**
 * Parse JSON danmaku from RRMJ ({ p, d } / { data: [...] }),
 * DPlayer tuple format ({ data: [[time, type, color, author, text]] }),
 * or normalized ArtPlayer array ({ text, time, color, mode }).
 */
export function parseJsonDanmaku(jsonInput: string | unknown): DanmakuItem[] {
  const parsed = typeof jsonInput === "string" ? JSON.parse(jsonInput) : jsonInput;

  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { data?: unknown }).data)
      ? (parsed as { data: unknown[] }).data
      : [];

  const items: DanmakuItem[] = [];

  for (const entry of list) {
    // 1. DPlayer tuple: [time, type, color, author, text]
    if (Array.isArray(entry) && entry.length >= 5) {
      const time = Number(entry[0]);
      const rawType = Number(entry[1]);
      const text = String(entry[4] ?? "").trim();
      if (!text || Number.isNaN(time) || time < 0) continue;

      const mode: DanmakuMode = rawType === 1 ? 1 : rawType === 2 ? 2 : 0;
      items.push({
        text,
        time,
        mode,
        color: intColorToHex(entry[2] as number | string),
      });
      continue;
    }

    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;

    // 2. RRMJ format: { p: "time,mode,size,color,...", d: "text" }
    if (typeof obj.p === "string" && typeof obj.d === "string") {
      const attrs = obj.p.split(",");
      const text = obj.d.trim();
      if (!text || attrs.length < 4) continue;
      const time = Number.parseFloat(attrs[0]);
      const rawType = Number.parseInt(attrs[1], 10);
      const mode = mapBilibiliMode(rawType);
      if (Number.isNaN(time) || time < 0 || mode === null) continue;

      items.push({
        text,
        time,
        mode,
        color: intColorToHex(attrs[3]),
      });
      continue;
    }

    // 3. Normalized object: { text, time, color?, mode? }
    if (typeof obj.text === "string") {
      const text = obj.text.trim();
      const time = Number(obj.time ?? 0);
      if (!text || Number.isNaN(time) || time < 0) continue;
      const rawMode = Number(obj.mode ?? 0);
      const mode: DanmakuMode = rawMode === 1 ? 1 : rawMode === 2 ? 2 : 0;
      items.push({
        text,
        time,
        mode,
        color: intColorToHex(obj.color as number | string | undefined),
      });
    }
  }

  items.sort((a, b) => a.time - b.time);
  return items;
}

/**
 * Auto-detect XML or JSON text and normalize to DanmakuItem[].
 */
export function normalizeDanmakuText(rawText: string): DanmakuItem[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("<")) {
    return parseXmlDanmaku(trimmed);
  }
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return parseJsonDanmaku(trimmed);
  }

  // Fallback: try XML regex if content has <d p="..."> tags inside
  if (trimmed.includes("<d ")) {
    return parseXmlDanmaku(trimmed);
  }
  return parseJsonDanmaku(trimmed);
}
