import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "@hexwarrior6/web-ui/style.css";
import "./globals.css";

const smileySans = localFont({
  src: "../assets/fonts/SmileySans-Oblique.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-smiley-sans",
  display: "swap",
});

const hex6Sans = localFont({
  src: "../assets/fonts/Hex6Sans-Regular.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-hex6-sans",
  display: "swap",
});

const bingVerification = process.env.NEXT_PUBLIC_BING_VERIFICATION;
const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

export const metadata: Metadata = {
  metadataBase: new URL("https://dm-deck.hexwarrior6.top"),
  title: "DanmuDeck · By Hex6",
  description:
    "DanmuDeck · By Hex6 — 极简克制的本地视频与 HLS 直播弹幕放映台，支持粘贴 B 站 / 人人视频链接一键加载弹幕及本地 XML / JSON 弹幕文件。",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  ...(bingVerification
    ? {
        verification: {
          other: {
            "msvalidate.01": bingVerification,
          },
        },
      }
    : {}),
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('danmudeck-theme');
    var theme = saved === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      data-theme="dark"
      suppressHydrationWarning
      className={`${smileySans.variable} ${hex6Sans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--page-accent)] selection:text-[var(--page-accent-ink)]">
        {children}
        {clarityId ? (
          <Script id="ms-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
