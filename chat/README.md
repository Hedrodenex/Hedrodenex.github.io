# Chat Harness

一个**个人自用**的极简 iOS 聊天前端：单文件 Web App，在 Safari 里「添加到主屏幕」后当 App 用。多助手、可调提示词与采样参数、思考模式、联网搜索、图片附件，全部数据留在本机。

> 最后更新：2026-12-13

---

## 1. 项目性质

- **单人使用**：没有账号、没有多租户、没有服务端。数据只存在当前设备的浏览器里。
- **无构建、无依赖、无后端**：全部 HTML/CSS/JS 在一个 `index.html` 里，不引外部字体、CDN、分析脚本。
- **PWA 形态但不是完整 PWA**：有 `apple-mobile-web-app-*`、`theme-color`、safe-area 适配，可通过 Safari「添加到主屏幕」全屏运行；但**没有** manifest、Service Worker、离线缓存、原生图标。
- **API 直连**：浏览器直接把请求发给你配置的模型服务商；静态托管只负责发文件。
- **明确不适用**：多设备同步、多人共享、审计/合规、商业分发、需要账号体系的产品。

设计目标只有一个：用最低的开发和部署成本，在 iPhone 上得到一个能随时改的聊天 harness。

---

## 2. 当前能力

### 助手与会话
- 多助手：各自独立的系统提示词、temperature、top_p、思考档位、模型、Base URL、接口、max_tokens、stop、联网默认值。
- 会话创建时对助手参数做**快照**，之后改助手不影响已建会话；单会话还能再覆盖参数。
- 侧栏按「置顶 / 文件夹 / 助手」分组，支持搜索标题、重命名、置顶、移动文件夹、删除、清空消息、导出 Markdown。
- 空会话不保留：离开、新建、刷新时自动清理「没有消息也没有草稿」的会话；有草稿的空会话保留。
- 抽屉助手区可直接「✎ 编辑」和「＋ 新建助手」，不必进设置；行内「＋」仍是开始新对话。
- 按会话保存输入草稿（只存文字，不含附件）。

### 生成参数与模型
- 思考开关 + 四档滑块：关 / 低 / 高 / Max（DeepSeek `thinking` + `reasoning_effort`）。
- 模型一键切换：`deepseek-flash` ↔ `deepseek-v4-pro`（按会话）。
- 联网开关：`deepseek_web_search` + `deepseek_read_url`（仅 DeepSeek）。
- `max_tokens`、`stop`、`stream_options.include_usage` 已接入。
- usage 展示：输入 / 输出 / 思考 / 缓存。
- 温度/采样参数的生效规则受 DeepSeek 限制，见 §7。

### 输入与消息
- 流式输出、停止、错误重试、重新生成。
- 重新生成保留旧回答：每次结果存为该消息的一个版本，气泡内 `‹ i/n ›` 切换；切换后历史回放使用选中版本。
- 流式回复每 800ms 节流落盘，切后台或刷新不会整段丢失（重载后按普通部分回复显示）。
- 最小 Markdown：代码块、行内代码、粗体、斜体、链接。
- 代码块复制按钮；长按气泡复制 / 重新生成 / 删除。
- 图片附件：最多 6 张，客户端压到最长边 1600px、JPEG 0.82，缩略图、点开全屏。
- 消息时间戳；滚动到顶/底浮钮。

### 数据与外观
- 设置、助手、草稿在 `localStorage`；会话与消息在 IndexedDB。
- JSON 全量备份 / 恢复（系统分享面板，失败回退下载）；备份不含 API Key。
- 导入先校验再用单事务原子替换：坏文件或写入失败会回滚，不清空原有数据。
- 设置里可「清空所有会话」（保留 API Key 与助手）；「清空本机数据」会连设置一起删。
- 单会话导出 Markdown（图片用占位，思考用引用块，联网带来源链接）。
- 浅色 / 深色 / 跟随系统；`theme-color` 与 iOS 状态栏样式同步。

---

## 3. 快速开始

### 部署到 iPhone
1. Cloudflare Pages → Direct Upload，拖 `ios-chat-harness` 文件夹（或只拖 `index.html`）。
2. iPhone Safari 打开分配的 HTTPS 地址。
3. 分享 → **添加到主屏幕**。
4. 首次进入 → 设置：
   - Base URL：默认 `https://api.deepseek.com`
   - API Key：只写入本机 `localStorage`
   - 模型：默认 `deepseek-flash`
5. 回主屏图标打开，新建会话即可。

> `index.html` 本身不含任何密钥。不要把 Key 写进文件，也不要把带 Key 的备份提交到仓库。

### 本地开发
```bash
cd ios-chat-harness
python -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/index.html
```
- `localhost` 属于安全上下文，剪贴板等 API 可正常用。
- 不要在 `file://` 下调试：IndexedDB / 剪贴板行为与线上不一致。
- 换模型服务商时注意 CORS；`api.deepseek.com` 的预检已实测允许 `authorization, content-type`，其他家请自行验证。

---

## 4. 架构

```
index.html
├─ <head>  预执行主题脚本（首屏不闪）
├─ <style> 主题变量 + 全部布局
├─ <body>  #app / #msgWrap / #empty / #quickbar / #attachBar / #composer
│          #drawer / #sheet / #toast / #lightbox
└─ <script> 单个 IIFE，无模块、无框架
```

运行流程：
1. `boot()` 读 `localStorage` 的设置/助手/草稿，`applyTheme()`。
2. `Promise.all([idbAll('convs'), idbAll('msgs')])` 载入全部会话与消息，按 `convId` 分组。
3. `openConv(first)` 或 `showEmpty()`。
4. `renderChat()` 全量重建当前会话 DOM；流式期间 `paintStream()` 只更新单个气泡的 body / 思考块 / 状态行。

### 核心函数索引

| 区域 | 函数 |
|---|---|
| 常量/默认值 | `DEFAULT_SETTINGS`、`defaultAssistant`、`THINK_LEVELS` |
| 参数解析 | `effective(conv)`（唯一请求参数来源）、`isDeepSeek`、`modelLabel`、`safeUrl` |
| 历史组装 | `contentFor(message)`、`historyFor(conv)` |
| 请求 | `streamOpenAI`、`streamAnthropic`、`readSSE`、`httpErr` |
| 渲染 | `msgEl`、`renderChat`、`paintStream`、`msgElById`、`md` / `inlineMd` |
| 发送 | `onSendClick`、`send`、`generate`（含 `schedulePaint` / `saveStreaming`）、`retryMsg`、`regenerate`、`ensureVersions` / `syncVersion` / `switchVariant`、`waitIdle` |
| 会话 | `openConv`、`newConv`、`deleteConv`、`clearMessages`、`isEmptyConv` / `pruneConv` / `pruneEmptyConvs` |
| 面板 | `openSheet` / `closeSheet`、`ask`、`confirmModal`、`openSettings`、`openAssistant`、`openParams`、`openConvActions` |
| 持久化 | `idbPut` / `idbAll` / `idbDel` / `idbClear`、`idbReplaceAll`、`removeConvDB`、`flushStreaming` |
| 备份 | `parseBackup`、`exportData` / `importData`、`clearAllChats`、`exportMarkdown`、`saveBlob` |
| 输入 | `growInput`、`flushDraft`、`compressImage`、`renderAttach` |
| 事件 | `bindEvents`、`bindLongPress` |
| 启动 | `boot`、`syncViewport`、`applyTheme` |

---

## 5. 数据模型与存储

### localStorage
| Key | 内容 |
|---|---|
| `ch.settings` | `{ provider, baseUrl, apiKey, model, maxTokens, theme }` |
| `ch.assistants` | 助手数组 |
| `ch.drafts` | `{ [convId]: string }`，仅文字草稿 |

### IndexedDB
- 库名：`chat-harness`，版本：`1`
- `convs`：keyPath `id`
- `msgs`：keyPath `id`，索引 `byConv`（`convId`）

### 结构
```js
assistant = {
  id, name, emoji, system,
  temperature, top_p, thinking,          // thinking: off|low|high|max
  model, baseUrl, provider, maxTokens,  // 空字符串/0 = 继承全局
  stop: string[],                       // 最多 16 个，每个 ≤512 字节
  web: boolean
}

conversation = {
  id, assistantId, title, folder, pinned, createdAt, updatedAt,
  params: { system, temperature, top_p, thinking, model, baseUrl,
            provider, maxTokens, stop, web }   // 创建时快照
}

message = {
  id, convId, role, content, ts,
  reasoning?,                            // 思考内容
  usage?,                                // prompt/completion/cache tokens
  images?: [{ url, detail, w, h }],      // 仅 user，JPEG data URL
  serverToolCalls?, annotations?,        // 联网工具原始数据，回放必需
  error?,                                // 失败信息
  versions?: [{ content, ts, reasoning?, usage?,
                serverToolCalls?, annotations?, error? }],  // assistant 的回答版本
  vIndex?                                // 当前显示的版本下标
}
```
> `versions` 只在重新生成后出现（长度 > 1 时气泡显示 `‹ i/n ›`）。切换只改显示的实时字段与 `vIndex`，数组顺序不变；切到旧版后发送，`historyFor` 回放的就是该版本。

> 新增消息字段不需要改 IndexedDB 版本；新增 store/index 才需要升 `DB_VER` 并写迁移。

---

## 6. API 层

### 两种接口
- **OpenAI 兼容**（`provider: 'openai'`）：`{base}/chat/completions`，`Authorization: Bearer`。
- **Anthropic**（`provider: 'anthropic'`）：`{base}/messages`，`x-api-key` + `anthropic-version` + `anthropic-dangerous-direct-browser-access`。

### DeepSeek 扩展（仅 `baseUrl` 含 `deepseek.com` 且 provider 为 openai）
- `thinking: {type: enabled|disabled}` + `reasoning_effort: low|high|max`
- `tools: [{type:'deepseek_web_search'}, {type:'deepseek_read_url'}]`（服务端执行）
- `stream_options: {include_usage: true}`
- 解析 `delta.reasoning_content`、`delta.server_tool_calls`、`delta.annotations`
- 工具事件兼容两个文档位置：`choices[0].server_tool_event` 与 `choices[0].delta.server_tool_event`

### 历史回放规则（重要）
- 普通对话：assistant 只回传 `{role, content}`。
- 当前会话开启联网、或历史消息带工具结果时：
  - assistant 必须带 `reasoning_content`（无则为空串）
  - 必须原样回传 `server_tool_calls`，不要改结构或字段
- 图片：user 的 `content` 从字符串变为 parts 数组（`text` + `image_url`）。
- Anthropic 图片：映射为 `{type:'image', source:{type:'base64', media_type, data}}`。

---

## 7. 生效规则与限制（DeepSeek）
- 默认模型 `deepseek-flash`；`deepseek-v4-pro` 可切换。
- `max_tokens` 范围 1–393216；不传默认 8K（非思考）/ 64K（思考）/ 128K（effort=max）。
- **思考开启时 temperature 不生效**；flash 非思考模式 `top_p` 固定 1.0，思考模式低于 0.95 会被抬到 0.95。
- 联网工具由服务端执行，不额外计费，只计 token；内置工具不能通过 `tool_choice` 指定。
- 联网回复不能做前缀续写；历史必须完整重发。

---

## 8. 数据与隐私
- API Key 只在 `localStorage`，不写进 HTML/仓库；备份文件也不含 Key。
- 静态托管只能看到访问日志（IP/UA/路径/时间），看不到 Key 和聊天内容。
- 你的消息、图片、工具查询会发给所选模型服务商，受其留存/训练政策约束；本地模型则不出网。
- JSON 备份包含图片 base64、usage、工具原始数据（含加密签名）、重新生成保留的各版本回答，体积可能较大。
- Markdown 导出不包含图片本体，只留 `[图片]` 占位。
- iOS/PWA 存储可能因「清除网站数据」、卸载图标或极端存储压力丢失；**定期导出 JSON**。
- 页面 URL 公开也可接受：壳是公开的，但没有你的 Key；介意的话可在 Cloudflare Access 前加一层登录。

---

## 9. 开发约定

1. **不引外部依赖**：字体、图标、Markdown 库、分析脚本都不要加；保持单文件、可离线审计。
2. **语法保持保守**：以 `var` + `function` 为主，兼容较老 Safari；已有少量 `async` 事件处理器。
3. **转义**：任何拼进 `innerHTML` 的用户/接口文本必须过 `esc()`；纯文本优先用 `textContent`。
4. **参数只走 `effective(conv)`**：不要在请求函数里另读 `state.settings`，否则会话快照会失效。
5. **新增一个可调参数**：
   - `DEFAULT_SETTINGS` / `defaultAssistant` / `newConv.params`
   - `effective()` 返回该字段
   - `streamOpenAI` / `streamAnthropic` 写进 body
   - 设置、助手编辑、会话参数三处 UI 中按需加字段
6. **新增一个消息字段**：
   - `send` / `generate` 写入
   - `msgEl` 渲染（流式还要 `paintStream`）
   - 如需发给模型，改 `contentFor` / `historyFor`
   - `idbPut` 会整体保存；导出/导入自动带上
7. **改 IndexedDB 结构**：升 `DB_VER`、在 `onupgradeneeded` 写迁移；先提醒用户备份。
8. **不要提交**：`localStorage` 导出、含 Key 的截图、测试用真实 Key。
9. **导入只走 `parseBackup` + `idbReplaceAll`**：先校验主键，再用单事务清空+写入；不要在 `importData` 里先 `idbClear` 再逐条写，否则坏备份会清空旧数据。
10. **转义范围不止正文**：`data-*` 里的 id、`temperature`/`top_p`/`maxTokens` 等数值同样要 `esc()`；来源 URL 统一过 `safeUrl()`，只放行 `https?://`。

---

## 10. 测试与验证

### 语法检查
```bash
node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const m=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)];fs.writeFileSync('.chk.js',m[m.length-1][1])" \
  && node --check .chk.js && rm .chk.js
```

### 本地冒烟（推荐）
- 用 `python -m http.server` 起服务。
- 覆盖 `window.fetch`，返回按文档构造的 SSE：
  - 普通内容块
  - `reasoning_content`
  - `server_tool_event`（call_started / call_completed）
  - 最后一块带 `server_tool_calls` / `annotations` / `usage`
- 检查：请求体字段、流式状态、来源列表、刷新后 IndexedDB 恢复、历史回放内容。

### 已做过的验证（2026-12-13）
- 无头 Chrome + CDP 驱动真实 DOM：发送、流式、停止、重试、图片附件、lightbox、联网状态/来源、跨刷新持久化、草稿、主题、清空、长按菜单。
- 联网与 usage 使用假 SSE 验证；**尚未用真实 Key 打过 DeepSeek 的联网接口**。
- 无头环境无剪贴板权限，复制显示失败；真机点击手势下走 `navigator.clipboard`。
- 导入原子性：缺 id 的坏备份被拒且旧数据完好；合法备份单事务替换，API Key 保留。
- 流式持久化：流中途直接离开页面，重载后部分回复仍在，且不显示成生成中。
- 长按图片只弹操作菜单、普通点击仍打开灯箱；来源链接只保留 `https?://`。
- 纯函数用例覆盖 `parseBackup` / `safeUrl`（16 条）。
- 空会话生命周期：新建/切换/刷新后清理，有草稿的空会话保留并在重载后恢复。
- 助手入口：抽屉内 `✎` 编辑、`＋` 新建助手；空状态与助手选择面板同样可新建；保存不会误建会话。
- 流错误：流内 `{"error":...}` 与非 SSE 200 响应会显性报错，不再产出空回复。
- 流式中删除会话：刷新后不会复活；「清空所有会话」保留 API Key 与助手。
- 回答版本：重新生成保留旧回答，气泡内 `‹ i/n ›` 切换；刷新后版本与当前选择都保留。
- 历史回放：切到旧版后发送，抓到的请求体使用选中版本内容，不使用未选中的新版本。
- 重新生成只对最后一条助手回答生效；错误消息的「重试」也走同一套版本逻辑。
- 待补：真机 Safari 全链路（添加照片、联网、长按、深浅色、键盘）。

---

## 11. 已知限制 / 可做的下一步

**当前限制**
- 无 manifest / Service Worker / 离线壳 / 原生图标；主屏图标可能是页面截图。
- 无 iCloud 或多设备同步；换设备/换域名 = 数据清零。
- Markdown 渲染很最小：没有列表、标题、表格、引用、语法高亮。
- 图片固定转 JPEG、最多 6 张；没有 Files API、粘贴/拖拽上传。
- 草稿只保存文字；切换会话会清空未发送的附件。
- 长按会禁用气泡内文本选择，复制统一走菜单。
- 联网来源是底部链接列表，没有做正文内联引用角标。
- Anthropic 通道未接 `thinking` 块、tool_use、usage 展示。
- 联网、thinking 的开关只对 DeepSeek 展示。
- 无成本估算；只有 token usage。

**与官方 `deepseek-ai/chat-demo` 的主要差距（2026-12-13 对照自检）**
- 仅支持「助手回答版本」：重新生成保留旧版并可切换；仍不支持编辑用户提问生成分支、完整消息树/树状视图，重新生成也只对最后一条回答生效。
- 未接 Files API：图片压成 JPEG 内联（最多 6 张）；官方上传原件、支持文档与粘贴/拖拽。
- 无服务端自动标题、`latest_reminder`、`safety_check`，也没有会话摘要与按需加载（本项目启动时全量读入）。
- 导入导出为 JSON；官方为 ZIP v3 + 暂存区校验 + 消息树。
- 无 i18n、语音输入/朗读、KaTeX/Mermaid、完整 Markdown。
- 协议：官方走 `deepseek.com/anthropic/v1/messages`；本项目默认 OpenAI 兼容 `/chat/completions`，Anthropic 通道未接 thinking/tools/usage。

**候选下一步**
- `title: {enabled:true}` 自动标题。
- `response_format: {type:'json_object'}` 开关。
- 前缀续写（beta base URL + assistant prefix）。
- 通用 function calling / 工具循环。
- Service Worker + manifest + PNG 图标。
- 内联引用角标、搜索过程折叠面板。
- 按单价估算费用。
- 图片粘贴/拖拽、Files API 复用。
- 自建同步后端（会打破“纯本地”前提，需重新评估）。

---

## 12. 交接清单

1. 先读 `index.html` 顶部常量 → `effective` → `historyFor` → `streamOpenAI` → `msgEl` → `bindEvents` → `boot`。
2. 部署一个 Pages 地址，填自己的 Key，跑通「新建 → 发送 → 流式 → 刷新恢复」。
3. 打开联网、发一张图、长按、切主题，确认四项都正常。
4. 真机第一次联网建议看一次实际返回，确认 `server_tool_event` 的字段位置与文档一致。
5. 任何 schema 改动前，先让用户导出 JSON。
6. 预览文件在会话可视化目录（`.../chat-harness-preview.html`），只是侧边栏演示，使用模拟回复，**不参与部署**；改主文件后如需要可同步。

---

## 13. 文件清单

```
ios-chat-harness/
├─ index.html   # 应用本体（约 2753 行 / 104 KB）
└─ README.md    # 本文件
```

外部预览（非部署产物，路径按 ZCode 会话目录而变）：
```
D:\tech\ai\zuser\.zcode\v2\visualizations\b9c9ad91b5ec0b1693b58af603ffd1c37aebbd1ac6112d0823d8eebce052981f\chat-harness-preview.html
```
