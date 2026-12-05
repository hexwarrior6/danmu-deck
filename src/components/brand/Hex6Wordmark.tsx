"use client";

import Image from "next/image";

interface Hex6WordmarkProps {
  theme: "dark" | "light";
  height?: number;
}

export function Hex6Wordmark({ theme, height = 22 }: Hex6WordmarkProps) {
  const src =
    theme === "light" ? "/brand/wordmark-dark.svg" : "/brand/wordmark.svg";
  const width = Math.round(height * 3.15);

  return (
    <Image
      src={src}
      alt="Hex6"
      width={width}
      height={height}
      priority
      unoptimized
      style={{ height, width: "auto" }}
      className="select-none"
    />
  );
}
