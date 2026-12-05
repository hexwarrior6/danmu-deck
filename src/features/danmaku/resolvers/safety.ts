const PRIVATE_IPV4_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
];

export function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("无效的链接格式，请检查后重试");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("仅支持 http 或 https 协议链接");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname === "::1" ||
    hostname.startsWith("[::1]") ||
    hostname.startsWith("fc") ||
    hostname.startsWith("fd") ||
    hostname.startsWith("fe80") ||
    PRIVATE_IPV4_PATTERNS.some((re) => re.test(hostname))
  ) {
    throw new Error("不允许访问内网或本地地址");
  }

  return parsed;
}

export async function fetchBufferWithLimits(
  url: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxBytes?: number;
  } = {},
): Promise<{ buffer: Buffer; contentType: string; finalUrl: string }> {
  const { headers = {}, timeoutMs = 10_000, maxBytes = 8 * 1024 * 1024 } = options;
  assertSafePublicUrl(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        ...headers,
      },
      redirect: "follow",
      signal: controller.signal,
    });

    assertSafePublicUrl(response.url || url);

    if (!response.ok) {
      throw new Error(`上游接口返回状态码 ${response.status}`);
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const len = Number.parseInt(contentLengthHeader, 10);
      if (!Number.isNaN(len) && len > maxBytes) {
        throw new Error("弹幕文件体积超过 8MB 限制");
      }
    }

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > maxBytes) {
      throw new Error("弹幕文件体积超过 8MB 限制");
    }

    return {
      buffer: Buffer.from(arrayBuffer),
      contentType: response.headers.get("content-type") ?? "",
      finalUrl: response.url || url,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("请求上游弹幕超时，请稍后重试");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
