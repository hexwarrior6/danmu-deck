import { NextRequest, NextResponse } from "next/server";
import {
  resolveDanmakuFromInput,
  type DanmakuPlatformHint,
} from "@/features/danmaku/resolvers";
import type { DanmakuFetchError } from "@/features/danmaku/types";

export const runtime = "nodejs";

function parsePlatformHint(raw: unknown): DanmakuPlatformHint | undefined {
  if (raw === "bilibili" || raw === "rrmj") return raw;
  return undefined;
}

async function handleFetch(rawInput: string, platform?: DanmakuPlatformHint) {
  try {
    const result = await resolveDanmakuFromInput(rawInput, platform);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "弹幕获取失败，请稍后重试";
    const payload: DanmakuFetchError = {
      ok: false,
      error: message,
    };
    return NextResponse.json(payload, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url") ?? "";
  const platform = parsePlatformHint(
    request.nextUrl.searchParams.get("platform"),
  );
  return handleFetch(url, platform);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      url?: unknown;
      platform?: unknown;
    };
    const url = typeof body?.url === "string" ? body.url : "";
    const platform = parsePlatformHint(body?.platform);
    return handleFetch(url, platform);
  } catch {
    return NextResponse.json<DanmakuFetchError>(
      { ok: false, error: "请求体格式错误" },
      { status: 400 },
    );
  }
}
