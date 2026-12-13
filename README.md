<div align="center">
  <a name="readme-top"></a>

  <img height="88" src="./public/favicon.svg" alt="DanmuDeck Icon" />

  <h1>DanmuDeck</h1>

  <p>
    <strong>By Hex6</strong> · 极简克制的本地视频与 HLS 直播弹幕放映台<br />
    本地视频与字幕零上传、内置 B 站 / 人人视频弹幕获取与 Hex6 VI 双主题工作台
  </p>

  <p>
    <a href="https://dm-deck.hexwarrior6.top"><img src="https://img.shields.io/badge/Live%20Demo-dm--deck.hexwarrior6.top-FF6A2B?style=flat-square" alt="Live Demo" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--2.0-080B0C?style=flat-square" alt="License" /></a>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-15-080B0C?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
    <a href="https://www.npmjs.com/package/@hexwarrior6/web-ui"><img src="https://img.shields.io/badge/UI-Cut%20Frost-FF6A2B?style=flat-square" alt="Cut Frost" /></a>
    <a href="https://artplayer.org/"><img src="https://img.shields.io/badge/Player-ArtPlayer-FF6A2B?style=flat-square" alt="ArtPlayer" /></a>
  </p>

  <p>
    <a href="https://dm-deck.hexwarrior6.top">在线体验</a> ·
    <a href="#-界面预览">界面预览</a> ·
    <a href="#-核心特性">核心特性</a> ·
    <a href="#-使用指南">使用指南</a> ·
    <a href="#-系统架构与技术栈">系统架构</a> ·
    <a href="#-本地开发与部署">部署指南</a>
  </p>
</div>

---

## 简介

**DanmuDeck** 是面向桌面与移动端浏览器打造的本地弹幕放映台。基于 **Next.js（App Router）**、**ArtPlayer**、**Cut Frost**（`@hexwarrior6/web-ui`）组件库与 **Hex6 VI** 视觉系统构建，兼顾极简观影沉浸感与全栈扩展能力：

- 本地视频（MP4 / MKV / WebM）、字幕（`.srt` / `.vtt`）与本地弹幕文件**完全在浏览器内存中处理**，不经过服务器，保护隐私且零流量消耗。
- 在线弹幕通过 Next.js 服务端代理统一拉取与标准化，自动绕过浏览器 CORS，支持 **哔哩哔哩视频页链接** 与 **人人视频单集 ID**（附带一键提取书签）。

---

## 🖼 界面预览

### 探索黑 · Explorer Black（默认暗色观影模式）

![DanmuDeck Explorer Black Dark Theme](./docs/assets/preview-dark.png)

### 暖纸白 · Warm Paper（浅色模式）

![DanmuDeck Warm Paper Light Theme](./docs/assets/preview-light.png)

---

## ✨ 核心特性

- **隐私优先的本地播放**：支持点击选择或直接将视频、字幕（`.srt` / `.vtt`）、弹幕（`.xml` / `.json`）拖入页面任意位置自动识别加载。
- **HLS 在线直播流**：内置 `hls.js`（Safari 自动回退原生 HLS），支持直接粘贴 `.m3u8` 直播流地址播放。
- **双平台在线弹幕获取**：
  - **哔哩哔哩**：直接粘贴视频页链接（支持分 P `?p=N`）、`b23.tv` 短链或 `BV` 号，服务端自动查询分 P `cid` 并解析标准 XML 弹幕（含滚动 / 顶部 / 底部与颜色）。
  - **人人视频**：站内提供 **「提取人人弹幕 ID」** 浏览器书签，在播放页一键提取并复制当前集数字 ID，粘贴即看；自动兼容 `yichengwlkj.com` 与 `rrmj.plus` 接口。
- **开箱即用的完整弹幕体验**：由 `ArtPlayer` + `artplayer-plugin-danmuku` 提供原生速度、透明度、字号、显示区域、防重叠过滤与实时发送弹幕能力。
- **URL 参数直达**：支持通过查询参数直接打开直播流与在线弹幕，方便收藏与分享。
- **Hex6 VI 设计系统**：界面组件统一使用 Cut Frost（`@hexwarrior6/web-ui`），桌面端一屏无滚动条一体化对齐布局，探索黑（`#080B0C`）/ 暖纸白（`#F7F5EF`）双主题一键切换，右上角内置交互式使用说明弹窗。

---

## 📖 使用指南

### 支持的媒体与弹幕来源

| 类型 | 加载方式 | 支持格式与说明 |
| --- | --- | --- |
| **本地视频** | 选择文件 / 页面拖拽 | 浏览器可解码的 MP4、WebM、MKV、MOV 等格式（纯本地 `ObjectURL`） |
| **在线直播流** | 输入 `.m3u8` 地址 | 通过 `hls.js` 或原生 HLS 播放 |
| **本地字幕** | 选择文件 / 页面拖拽 | 支持 `.srt`、`.vtt` 实时挂载与移除 |
| **哔哩哔哩弹幕** | 切换「哔哩哔哩」粘贴链接 | 视频页链接（含 `?p=2`）、`b23.tv` 短链、或直接输入 `BV...` 号 |
| **人人视频弹幕** | 切换「人人视频」输入单集 ID | 推荐使用右上角「说明」里的浏览器书签在播放页一键提取当前集数字 ID |
| **本地弹幕文件** | 选择文件 / 页面拖拽 | 支持标准 B 站 XML 与人人视频 / 通用 JSON（兼容滚动、顶部、底部弹幕） |

### URL 参数直达

```text
https://dm-deck.hexwarrior6.top/?stream=<m3u8直播流URL>&danmaku=<B站视频链接或弹幕ID>
```

---

## 🏗 系统架构与技术栈

### 数据流架构

```mermaid
flowchart LR
    subgraph Browser["浏览器端（零上传 · 保护隐私）"]
        LocalMedia["本地视频 / 字幕 / XML·JSON"] --> ObjectURL["ObjectURL & 内存解析"]
        ObjectURL --> Player["ArtPlayer + hls.js + Danmuku 插件"]
        URLInput["粘贴 B站链接 / 人人单集 ID"] --> FetchAPI["GET /api/danmaku/fetch"]
    end

    subgraph Server["Next.js 服务端（Vercel / EdgeOne）"]
        FetchAPI --> Safety["SSRF 公网校验 · 10s 超时 · 8MB 限制"]
        Safety --> Bili["Bilibili Resolver (pagelist + XML)"]
        Safety --> Rrmj["RRMJ Resolver (yichengwlkj / rrmj.plus)"]
        Bili --> Normalize["normalize.ts 统一标准化 + CDN Cache"]
        Rrmj --> Normalize
    end

    Normalize --> Player
```

### 技术栈

| 类别 | 选型 | 说明 |
| --- | --- | --- |
| **全栈框架** | Next.js 15（App Router）+ React 19 | 页面静态预渲染 + Node.js Route Handlers 代理弹幕 |
| **类型与样式** | TypeScript 5 + Tailwind CSS v4 | 页面布局与 Hex6 Design Tokens 语义化 CSS 变量 |
| **界面组件** | Cut Frost（`@hexwarrior6/web-ui`） | 按钮、分段选择、输入框、弹窗、Toast、Chip 等原生 Web 组件；视频舞台位于组件库作用域之外，播放器样式互不干扰 |
| **播放器内核** | ArtPlayer 5 + `artplayer-plugin-danmuku` | 原生弹幕控制条、防重叠、倍速、画中画与全屏 |
| **流媒体引擎** | `hls.js` | 跨浏览器 `.m3u8` 直播流解码支持 |
| **图标与品牌** | Cut Frost 内置图标 + Hex6 VI | 定制 24×24 均匀描边 SVG Favicon、得意黑 & Hex6 Sans Regular |

### 项目目录

```text
danmu-deck/
├── docs/assets/                       # README 高清深/浅色实景预览图
├── public/
│   ├── favicon.svg                    # 遵循 Hex6 VI 规范的专属应用图标
│   └── brand/                         # Hex6 深/浅底 SVG 字标
├── src/
│   ├── app/
│   │   ├── layout.tsx                 # 本地 WOFF2 字体、主题初始化、Meta
│   │   ├── page.tsx                   # 主工作台入口
│   │   ├── globals.css                # 页面级 Hex6 色彩变量与基础样式
│   │   └── api/danmaku/fetch/route.ts # 服务端弹幕统一解析与代理接口
│   ├── assets/fonts/                  # Smiley Sans & Hex6 Sans WOFF2 与 OFL 许可
│   ├── components/
│   │   └── brand/                     # Hex6 Wordmark 字标
│   ├── lib/
│   │   └── hex6.tsx                   # Cut Frost 的 React 生命周期绑定（mount / refresh / destroy）
│   └── features/
│       ├── player/                    # ArtPlayer + HLS 客户端封装（DanmuPlayer）
│       ├── danmaku/
│       │   ├── types.ts               # 统一数据模型
│       │   ├── normalize.ts           # XML / JSON 轻量格式化器
│       │   └── resolvers/             # B站、人人视频、直链解析与 SSRF 防护
│       └── workspace/                 # 一体化对齐放映台工作台（PlayerWorkspace）与使用说明弹窗（GuideDialog）
├── next.config.ts
└── package.json
```

---

## 🚀 本地开发与部署

### 环境要求

- **Node.js 20+**（推荐 22 / 24）

### 本地运行

```bash
git clone https://github.com/hexwarrior6/danmu-deck.git
cd danmu-deck
npm install
npm run dev
```

启动后访问 [http://localhost:3000](http://localhost:3000)。

```bash
npm run typecheck   # TypeScript 类型检查
npm run lint        # ESLint 代码检查
npm run build       # 生产环境构建验证
npm run start       # 启动生产构建预览
```

### 一键部署到 Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fhexwarrior6%2Fdanmu-deck)

或在 [Vercel](https://vercel.com/new) 中直接导入本仓库（自动识别为 **Next.js**，所有构建配置保持默认即可）。

---

## 🔒 隐私与安全说明

- **本地文件零上传**：本地视频、字幕与弹幕文件仅在当前浏览器内存中读取与播放，不上传服务器。
- **服务端代理安全边界**：`/api/danmaku/fetch` 内置公网 URL 校验（拦截内网与环回地址，防止 SSRF）、10 秒请求超时与 8MB 响应体上限，并附带 `Cache-Control` 缓存头。
- **上游接口可用性说明**：线上平台接口可能随上游策略变化或偶发风控；若某链接暂时受限，可随时使用本地 `.xml` / `.json` 弹幕文件作为稳定兜底。

---

## 🙏 致谢与协议

- 界面组件：[Cut Frost](https://www.npmjs.com/package/@hexwarrior6/web-ui)（`@hexwarrior6/web-ui`）
- 播放器与流媒体：[ArtPlayer](https://github.com/zhw2590582/ArtPlayer) · [hls.js](https://github.com/video-dev/hls.js)
- 字体授权：得意黑（Smiley Sans）与 Oxanium 遵循 SIL Open Font License 1.1，授权文件随字体保存在 [`src/assets/fonts/`](src/assets/fonts/)
- 本项目基于 **GNU General Public License v2.0** 开源，详见 [LICENSE](LICENSE)

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>
