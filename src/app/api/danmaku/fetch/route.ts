import { NextRequest, NextResponse } from "next/server";
import { resolveDanmakuFromInput } from "@/features/danmaku/resolvers";
import type { DanmakuFetchError } from "@/features/danmaku/types";

export const runtime = "nodejs";

async function handleFetch(rawInput: string) {
  try {
    const result = await resolveDanmakuFromInput(rawInput);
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
  return handleFetch(url);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: unknown };
    const url = typeof body?.url === "string" ? body.url : "";
    return handleFetch(url);
  } catch {
    return NextResponse.json<DanmakuFetchError>(
      { ok: false, error: "请求体格式错误" },
      { status: 400 },
    );
  }
}
