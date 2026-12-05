# DanMuWebPlayer · Hex6 本地弹幕播放器

基于 **Next.js（App Router）**、**ArtPlayer** 与 **Hex6 VI** 视觉系统重构的本地弹幕播放器。支持本地视频、HLS（`.m3u8`）直播流、本地字幕与多源弹幕加载，可直接部署到 **Vercel**。

## 核心功能

- **隐私优先的本地播放**：本地视频（MP4 / MKV / WebM）与字幕（`.srt` / `.vtt`）全程通过浏览器 `ObjectURL` 播放，不上传服务器。
- **HLS 在线直播流**：内置 `hls.js`，支持直接粘贴 `.m3u8` 直播源播放。
- **一键粘贴 URL 获取弹幕**：通过 Next.js 服务端代理 `/api/danmaku/fetch` 绕过浏览器 CORS：
  - 支持 **B 站视频页链接**（`bilibili.com/video/BV...`、`b23.tv` 短链、分 P `?p=N`、直接输入 BV 号）
  - 支持 **人人视频剧集链接 / 剧集 ID**（依赖上游公开接口可用性）
  - 兼容标准 **XML / JSON 弹幕直链**
- **本地弹幕文件支持**：支持点击或拖拽加载本地标准 XML（含滚动 / 顶部 / 底部弹幕）与人人视频 JSON 弹幕文件。
- **完整弹幕控制**：实时调节速度（`0.5x–2.0x`）、不透明度、字号、显示区域（25%–100%）、防重叠与本地发送弹幕；偏好自动保存到 `localStorage`。
- **URL 参数直达**：支持通过查询参数直接打开流与弹幕，例如 `/?stream=<m3u8_url>&danmaku=<video_or_danmaku_url>`。
- **Hex6 VI 双主题**：默认探索黑（`#080B0C`）观影模式，支持切换暖纸白（`#F7F5EF`）浅色模式。

## 技术栈

- **框架**：Next.js 15（App Router）+ React 19 + TypeScript
- **样式**：Tailwind CSS v4 + Hex6 VI Design Tokens
- **播放器**：[ArtPlayer](https://artplayer.org/) + `artplayer-plugin-danmuku` + `hls.js`
- **品牌资产**：Hex6 SVG 字标、得意黑（Smiley Sans）、Hex6 Sans Regular

## 本地运行

需要 Node.js 20+：

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

### 常用检查命令

```bash
npm run typecheck   # TypeScript 类型检查
npm run lint        # ESLint 检查
npm run build       # 生产构建验证
```

## 部署到 Vercel

1. 将本仓库导入 [Vercel](https://vercel.com/new)。
2. 框架预设选择 **Next.js**（自动识别），无需额外构建配置。
3. 可选环境变量（参见 `.env.example`）：
   - `NEXT_PUBLIC_CLARITY_ID`：Microsoft Clarity 统计 ID
   - `NEXT_PUBLIC_BING_VERIFICATION`：Bing 站长验证 token

## 注意事项

- 线上平台接口（尤其是人人视频公开接口与 B 站云主机节点请求）存在上游变更或限流可能；当接口受限时，可随时使用本地 `.xml` / `.json` 弹幕文件作为稳定兜底。
- 服务端弹幕代理内置了公网 URL 校验（拦截内网/本地地址）、10 秒超时与 8MB 响应体限制。
