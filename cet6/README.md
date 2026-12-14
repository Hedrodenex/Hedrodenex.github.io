# CET-6 六级单词表 · 交互版

把 `../data/cet6.json` 的 6,093 词做成**双击就能用**的单词表：检索、按层筛选、逐词标记、生词本、间隔复习、进度统计，
零依赖、零构建；本地双击与单文件版完全离线，静态托管版按需加载详情。四级版
（`../../Vocabulary-of-CET-4-master/web`）用同一套交互，数据换成六级。

```
web/
├── index.html                 # 全部界面（HTML + CSS + JS 内联），双击即开
├── data/core.js               # 首屏核心词库（由 ../data/cet6.json 生成，勿手改）
├── data/details/A–Z.js        # 按首字母拆分的详情分片（按需加载，勿手改）
├── dist/cet6-standalone.html  # 单文件版（构建产物）
├── tools/build-standalone.mjs # 打包成单文件
└── README.md
```

## 打开

直接双击 `index.html`，或起个静态服务。首屏用 `<script src="data/core.js">` 加载核心词库；
打开词条详情或进入学习/复习卡时，再加载对应的 `data/details/<首字母>.js` 分片。分片同样走 `<script>`，
所以 `file://` 下也能跑。

> 学习进度存在浏览器 localStorage，按网址隔离：`file://` 打开和 `http://127.0.0.1` 打开是两份互不相通的进度。
> 需要搬动用菜单「导出学习进度 / 导入学习进度」。

## 与四级版的功能差异

| 区域 | 六级版新增/不同 |
| --- | --- |
| 筛选栏 | 新增「收录层级」：**全部 / 词书 / 考纲 / 拓展**；新增 **四级未收** 开关（隐藏四级应用已收录的词，6,093 → 3,495） |
| 每行 | 非词书词带小徽标（`纲` = 考纲补充、`拓` = 拓展进阶）；每题右侧 `ⓘ` 打开详情 |
| **详情弹窗** | 义项逐条标来源（`四级补`/`辅源`/`校订`）、英美双音标（同形异音词列出全部读音，标「多读」）、难度分层、BNC 词频、考频、真题例句、例句、短语、助记、英文释义、易混词、搭配 |
| 其余 | 三态标记、遮释义自测、进度环、30 天热力图、键盘快捷键 |

## 学习台（原「生词本」）

三个入口 + 三个分类：

```
[学新词 20]  [复习到期 47]  [随机抽查 20]        ⚙
生词 132 | 熟词 891 | 困难 7
```

| 入口 | 取词 | 操作 | 对进度的影响 |
| --- | --- | --- | --- |
| **学新词** | 还没学过的词（`s=0`），按当前筛选取，**高频（BNC）优先** | 直接显示释义/音标/例句，选 `生词 1` / `已掌握 2` / `跳过 3` | 写生词或已掌握（后者自动排第一次复习） |
| **复习到期** | `due<=今天` 的生词 + 熟词 | 揭示后 `忘了/模糊/记得` | 按间隔序列改排期，`Backspace` 可撤销 |
| **随机抽查** | 已学的词随机抽 N 个（可限生词/熟词） | 自评（`记得/忘了`）或拼写（看释义写单词，逐字母 diff） | **默认不动排期**；设置里可勾「错词打回生词」 |

- **困难词**：复习中同一个词连续 2 次评「忘了」自动打标，复习队列里优先安排，学习台可单独筛。
- **学习成果**（进度页）：抽查正确率（7 天）、累计抽查、复习回忆率（7 天）、困难词数。
- 复习卡与学习卡的「▸ 例句与短语」可展开真题例句、例句、短语。
- 抽查记录单独存 `cet6:quiz:v1`，清空学习进度不会影响它。

## 单文件版（拷到手机用）

```bash
node web/tools/build-standalone.mjs                       # → web/dist/cet6-standalone.html（约 8.2 MB）；在仓库根目录运行
node web/tools/build-standalone.mjs --progress 进度.json   # 顺带把现有进度烧进文件
```

- 核心词库与全部详情分片内联进 HTML，**零外部请求**；
- `--progress` 的种子只在「该设备还没有任何进度」时导入一次，不会覆盖手机上的新记录；
- 手机：把 html 传过去 → Chrome 打开 → 菜单「添加到主屏幕」；
- iOS Safari 不能打开本地 HTML（用局域网或静态托管）；Android 建议在 Chrome 地址栏直接输 `file:///sdcard/Download/xxx.html`。

## 键盘

- 浏览：`/` 搜索 · `j`/`k` 或 ↑↓ 移动 · `空格` 循环切换 · `Q` 已掌握 · `W` 生词 · `R` 揭示 · `Enter` 朗读 · `Esc` 清除筛选
- 学新词：`1` 生词 · `2` 已掌握 · `3` 跳过 · `Enter` 朗读 · `Esc` 退出
- 复习：`空格` 显示释义 · `1`/`2`/`3` 忘了/模糊/记得 · `Backspace` 撤销 · `Enter` 朗读 · `Esc` 退出
- 抽查自评：`空格` 显示释义 · `1` 记得 · `2` 忘了 · `Esc` 退出
- 抽查拼写：打字 · `Enter` 检查 · 检查后 `Enter`/`空格` 下一个 · `Esc` 退出
- 详情：`Esc` 关闭

## 存储键

| key | 内容 |
| --- | --- |
| `cet6:progress:v1` | `{schema, updatedAt, dataVersion, words:{<id>:{s,t,n,due,iv,lv,last,rv,f}}, daily:{'YYYY-MM-DD':{learned,mastered,reviewed,recalled}}}`；`f` = 连续「忘了」次数（≥2 即困难词） |
| `cet6:settings:v1` | 主题、字号、筛选（含 `scope` / `notCet4`）、排序、视图、光标位置、自测模式、`learnCount`、`wbTab`、`review`（含 `mix` 复习范围）、`quiz`（`count`/`type`/`scope`/`applyFail`） |
| `cet6:quiz:v1` | 抽查记录：`{sessions:[{at,type,n,ok,scope}], words:{<id>:{n,ok,at,wrong}}}`，最多留 200 轮 |
| `cet6:data:override:v1` | 应用内导入并保存的增量词条 |
| `<上述键>.corrupt` | 只在该键的内容损坏（不是合法 JSON 或不是对象）时出现：启动前另存的原始文本备份，应用不再读取，可手动查看或删除 |

进度按 `id = word.toLowerCase()` 存：**和四级版同 id 的词天然对齐**，将来若要合并两套进度，按 id 并即可。
换词库（重跑 `tools/build-web-data.mjs`）后已掌握记录会自动继承。

## 词库从哪来

`node ../tools/build-cet6.mjs` 校验 `../source/` 并生成 `../data/cet6.json`（派生字段 + 一致性检查），
再在仓库根目录运行 `node tools/build-web-data.mjs`，生成 `data/core.js` 与 `data/details/A–Z.js`：
核心词库只保留浏览、搜索、筛选与进度所需字段，详情分片保留短语（最多 20）、例句（最多 3）等扩展内容。

数据口径、补全规则与整理规则见 [`../docs/DATA.md`](../docs/DATA.md)，构建链路见
[`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)，来源与许可见
[`../THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md)。

## 部署

**静态托管（在线试用）**：把本目录（`web/`）作为站点根上传即可。首屏加载 `data/core.js`，
详情按首字母加载 `data/details/<字母>.js`，不要把 `data/` 拆散或改名。

- GitHub Pages：目录里放一个空的 `.nojekyll`，Pages 源选该目录；`dist/cet6-standalone.html` 也会一并可访问。
- 任意静态托管（对象存储 / Nginx）：把 `index.html` 与完整的 `data/` 目录放在同一目录下。
- 不需要任何服务端逻辑，也不需要构建步骤。

**单文件分发**：直接把 `dist/cet6-standalone.html` 发出去，词库已内联，零外部请求。
发布时建议改名为 `cet6-standalone-<词库版本>.html`（版本号见页脚），方便用户分辨新旧。

> 不同源（`file://`、`https://`、不同域名或端口）的 `localStorage` 互不相通。
> 网页版试用的进度不会跟着下载的文件走，需要时用菜单「导出学习进度」再在另一处导入。

## 隐私

- 无 CDN、无字体、无外部 API、无统计脚本、无遥测；`file://` 双击版和单文件版不发起任何网络请求，断网可用。
- 静态托管版首次只加载 `index.html` 与 `data/core.js`；打开详情或学习卡时只加载对应字母的详情分片，
  已加载分片在本次会话中复用。
- 无账号、无跟踪、无遥测。
- 进度 / 设置 / 抽查记录只写本机 `localStorage`（`cet6:*`），可用「导出学习进度」与「导出 CSV」随时带走。
