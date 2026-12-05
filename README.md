# DanmuDeck · By Hex6

**DanmuDeck** 是一款基于 **Next.js（App Router）**、**ArtPlayer** 与 **Hex6 VI** 视觉系统构建的本地弹幕放映台。支持本地视频、HLS（`.m3u8`）直播流、本地字幕，以及粘贴 **B 站 / 人人视频** 链接一键获取弹幕，零配置适配 **Vercel** 部署。

- **在线访问**：[https://danmu-deck.hexwarrior6.top](https://danmu-deck.hexwarrior6.top)

---

## 核心特性

- **隐私优先的本地播放**：本地视频（MP4 / MKV / WebM 等）、字幕（`.srt` / `.vtt`）与本地弹幕文件全程在浏览器端通过 `ObjectURL` 与内存处理，不上传服务器。
- **HLS 在线直播流**：内置 `hls.js`，支持直接粘贴 `.m3u8` 直播流播放。
- **粘贴链接一键获取弹幕**：内置 Next.js 服务端代理 `/api/danmaku/fetch`，自动绕过浏览器 CORS 并标准化格式：
  - **哔哩哔哩**：支持视频页链接（含分 P `?p=N`）、`b23.tv` 短链或直接输入 `BV...` 号。
  - **人人视频**：通过站内「提取人人弹幕 ID」浏览器书签在播放页一键提取当前集数字 ID，粘贴至「人人视频」输入框即可加载（自动兼容 `yichengwlkj.com` 与 `rrmj.plus`）。
  - **弹幕直链**：支持返回标准 XML 或常见 JSON 格式的公网 HTTP(S) 链接。
- **拖拽加载与本地兜底**：支持将视频、`.xml` / `.json` 弹幕、`.srt` / `.vtt` 字幕直接拖入页面自动识别加载；兼容滚动、顶部、底部弹幕。
- **实时弹幕控制**：支持速度（`0.5x–2.0x`）、不透明度、字号、显示区域（`25%–100%`）、防重叠、显隐切换与实时发送本地弹幕，偏好自动持久化到 `localStorage`。
- **站内说明文档 & 双主题**：右上角内置交互式使用说明弹窗；采用 Hex6 VI 视觉规范，默认**探索黑（`#080B0C`）**观影模式，支持一键切换**暖纸白（`#F7F5EF`）**浅色模式。

---

## 支持的弹幕与视频来源

| 类型 | 支持方式 | 说明 |
| --- | --- | --- |
| 本地视频 | 选择文件 / 页面拖拽 | 支持浏览器可解码的 MP4 / WebM / MKV / MOV 等格式 |
| 在线直播流 | 输入 `.m3u8` 地址 | 通过 `hls.js` 或 Safari 原生 HLS 播放 |
| 本地字幕 | 选择文件 / 页面拖拽 | 支持 `.srt`、`.vtt` 动态挂载与移除 |
| 哔哩哔哩弹幕 | 粘贴视频页 URL / `b23.tv` / `BV` 号 | 服务端调用分 P 与 XML 弹幕接口并统一标准化 |
| 人人视频弹幕 | 粘贴链接或纯数字剧集 ID | 依赖上游公开接口可用性 |
| 本地弹幕文件 | 选择文件 / 页面拖拽 | 支持标准 B 站 XML 与人人视频 / 通用 JSON |

### URL 参数直达

支持通过查询参数直接打开直播流与在线弹幕，方便收藏或分享：

```text
/?stream=<m3u8直播流URL>&danmaku=<B站视频链接或弹幕URL>
```

---

## 技术栈与项目结构

- **框架**：Next.js 15（App Router）+ React 19 + TypeScript
- **样式**：Tailwind CSS v4 + Hex6 VI Design Tokens（CSS 变量）
- **播放器**：[ArtPlayer](https://artplayer.org/) + `artplayer-plugin-danmuku` + `hls.js`
- **品牌资产**：Hex6 SVG 字标、得意黑（Smiley Sans）、Hex6 Sans Regular

```text
src/
├── app/
│   ├── layout.tsx                    # 本地字体加载、主题初始化、Meta
│   ├── page.tsx                      # 主页面入口
│   ├── globals.css                   # Hex6 色彩变量与基础样式
│   └── api/danmaku/fetch/route.ts    # 服务端弹幕 URL 解析与代理接口
├── assets/fonts/                     # Smiley Sans & Hex6 Sans WOFF2 与 OFL 许可
├── components/
│   ├── brand/                        # Hex6 字标与深浅主题切换
│   └── ui/                           # 站内使用说明弹窗（GuideModal）
└── features/
    ├── player/                       # ArtPlayer + HLS + 弹幕插件封装
    ├── danmaku/
    │   ├── types.ts                  # 统一数据模型
    │   ├── normalize.ts              # XML / JSON 轻量格式化器
    │   └── resolvers/                # B站、人人视频、直链解析与 SSRF 防护
    └── workspace/                    # 播放器工作台与拖拽/偏好持久化
```

---

## 本地开发

需要 **Node.js 20+**（推荐 22 / 24）：

```bash
npm install
npm run dev
```

启动后访问 [http://localhost:3000](http://localhost:3000)。

### 常用命令

```bash
npm run typecheck   # TypeScript 类型检查
npm run lint        # ESLint 代码检查
npm run build       # 生产环境构建验证
npm run start       # 启动生产构建预览
```

---

## 部署到 Vercel

1. 在 [Vercel](https://vercel.com/new) 导入本 GitHub 仓库。
2. Framework Preset 自动识别为 **Next.js**，其余构建选项保持默认即可点击 **Deploy**。
3. 可选环境变量（参考 [.env.example](.env.example)）：
   - `NEXT_PUBLIC_CLARITY_ID`：Microsoft Clarity 统计 ID
   - `NEXT_PUBLIC_BING_VERIFICATION`：Bing 站长验证 Token

---

## 常见问题与安全边界

- **本地文件不会上传**：视频、字幕与本地弹幕完全在浏览器端运行，既保护隐私也不消耗 Vercel 服务端流量。
- **服务端代理安全**：`/api/danmaku/fetch` 内置公网 URL 校验（拦截内网与环回地址，防止 SSRF）、10 秒超时与 8MB 响应体上限，并返回 CDN 缓存头。
- **线上平台风控提示**：B 站接口在海外云主机节点偶发风控，人人视频公开接口可用性也依赖上游状态；若某链接暂时无法抓取，可直接下载本地 `.xml` / `.json` 弹幕文件拖入页面播放。

---

## 致谢与协议

- 播放器内核：[ArtPlayer](https://github.com/zhw2590582/ArtPlayer) 与 [hls.js](https://github.com/video-dev/hls.js)
- 字体授权：得意黑（Smiley Sans）与 Oxanium 遵循 SIL Open Font License 1.1，随字体文件保存于 `src/assets/fonts/`
- 项目开源协议见 [LICENSE](LICENSE)
