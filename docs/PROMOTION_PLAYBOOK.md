# ZoomGrid 零预算冷启动与开源增长实战手册（Promotion Playbook）

> **目标项目**：[ZoomGrid](https://github.com/yjh070311/zoomgrid) · 在线工作台：[https://yjh070311.github.io/zoomgrid/](https://yjh070311.github.io/zoomgrid/)  
> **核心定位**：面向 CV / 医学影像 / 遥感 / 3D / RGB-D 科研论文的 **100% 浏览器本地** 定性对比图与同步局部放大工作台（零云端上传、Nearest-Neighbor 像素无损放大、本地自动计算 PSNR/SSIM 与带 Colorbar 的残差误差热力图、真混合矢量 PDF + SVG + 600 DPI PNG + Overleaf LaTeX 代码、Rebuttal `.zoomgrid.json` 工程保存与重载）。  
> **执行原则**：**零投放预算（$0）**、**以演示动图与“即点即用”体验为核心转化引擎**、**用真实科研人/开发者口吻赢得口碑而非硬广刷屏**。

---

## 一、开源工具冷启动真实案例复盘（6 大标杆拆解）

为了避免“闭门造车式发帖被删或沉底”，以下拆解 6 个真实开源/开发者/科研工具的增长路径，提炼可直接复用于 ZoomGrid 的钩子、视觉资产与避坑红线：

| 案例项目 | 领域与量级 | 真正引爆增长的 Hook（钩子） | 带来高转化的视觉资产 | 踩坑 / 翻车警示 | 对 ZoomGrid 的直接启示 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[MulimgViewer](https://github.com/nachifur/MulimgViewer)** (`nachifur`) | CV 论文多图对比与放大桌面工具（1.4k+ Stars） | 精准命中 CV 硕博生在 PS/PPT 里手工拼对比图、对齐放大框的“工伤级”痛点 | README 首屏直接展示多图并排 + 同坐标红框局部放大的成品对比图 | 基于 Python/wxPython 桌面端，存在本地环境配置与安装包门槛；无矢量混合 PDF、无内置误差热力图与 Rebuttal 工程恢复 | **ZoomGrid 的天然对标位**：“免安装、打开即用、100% 本地不传图、真矢量 PDF + 自动 PSNR/SSIM & 热力图”构成清晰的代差卖点 |
| **[SciencePlots](https://github.com/garrettj403/SciencePlots)** (9.5k+ Stars) & **[PlotNeuralNet](https://github.com/HarisIqbal88/PlotNeuralNet)** (25k+ Stars) | 科研论文绘图规范与网络结构图工具 | **“顶会/顶刊关键词锚定”**：直接把 `IEEE`、`Nature`、`CVPR` 写进核心卖点，满足论文作者“一眼像顶会”的审美与过审焦虑 | **Before / After 极强反差图**：用 1 张丑陋默认图 vs 1 张期刊级高清矢量图，3 秒完成价值说服 | 仅贴代码或长文字介绍、不放期刊级成图预览的科研工具在 GitHub/Reddit 转化极低 | 推广素材必须直接展示 **CVPR 双栏 175mm 真实成图**（带 `(a)(b)(c)`、PSNR/SSIM、Turbo 误差热力图与 Colorbar），让导师/审稿人视角一眼心动 |
| **[Excalidraw](https://github.com/excalidraw/excalidraw)** (`@vjeux`) | 浏览器端手绘风架构图工具（首两周即获 1.5k Stars、1.2 万活跃用户） | **“Scratch your own itch” + 零注册即点即画**：打开网址直接进入画布，Time-to-Value < 5 秒；在 X 上通过 Build in Public 连载开发切片 | 10–25 秒原生短视频/GIF，直拍鼠标拖拽、线条实时变化的丝滑交互 | 有流量却没准备清晰的 Issues Backlog，导致看客无法变成贡献者或留存用户 | ZoomGrid 拥有天然的 **内置双 Demo（超分 + RGB-D 深度误差图）**，务必保证链接点开即见可交互画布，并在 Repo 里提前建好 5–8 个 `enhancement` / `good first issue` |
| **沉浸式翻译（Immersive Translate）** (`Owen`) | 中文独立开发者爆款浏览器工具（后达千万级用户） | **极致单点切入**（只死磕“双语对照排版”）+ V2EX / GitHub 极客种子用户高频共创迭代 | 网页翻译前后对比动图，直观体现“不破坏原排版”的心流体验 | 2023 年在 V2EX 爆发过“假开源/License 边界模糊”风波，引发开发者社区激烈质疑（后靠诚恳公开复盘化解） | ZoomGrid 全程保持 **纯 MIT 协议 + 100% 前端开源无后端黑箱**，把“F12 Network 零请求、未发表论文原图绝不离机”作为核心信任壁垒 |
| **[LobeChat / LobeHub](https://github.com/lobehub/lobe-chat)** (60k–80k+ Stars) | 开源 AI 交互工作台 | **消费级 UI 审美降维打击**（告别“内部科研小脚本”的简陋感）+ 中英双语 README + Show HN / Reddit / PH / X 同步起势冲击 GitHub Trending | 高质感 Studio 暗色/亮色工作台整屏截图 + 清晰徽章 + 极简一键部署体验 | 只有中文 README 会直接劝退海外 HN/Reddit 流量；缺少 OG 卡片会导致 X/Discord 分享变成光秃秃的文字链接 | ZoomGrid 具备 Studio Light/Dark 双主题高颜值 UI，必须将主 `README.md` 升级为 **英文为主 + 顶栏 `README.zh-CN.md` 切换**，并配置 1280×640 Social Preview 图 |
| **Show HN & Reddit `r/ML` / `r/CV` 可视化工具发布复盘** | 各类 Diagram-as-Code / 模型评估看板开源项目 | **弥合“写脚本太僵硬 vs 手动拖 PPT 太痛苦”的中间空白**；在 HN 首评坦诚交代技术难点（如 SVG/PDF 坐标变换、Canvas 性能）与局限性 | 3 秒内看懂的顶部高帧率 GIF + 无登录墙的 Live Playground | **最常见被删/冷场原因**：① 标题堆砌“Best/Revolutionary/AI-powered”营销词；② `r/MachineLearning` 漏加 `[P]` 标签或夹带商业引流被 Mod 秒删；③ 假装路人“偶然发现神器”被识破踩爆；④ 仅贴链接无任何技术背景说明；⑤ 小红书正文/评论直接放外链、微信号或“私我/代做”触发限流 | 严格执行“一平台一语境”：HN 讲工程架构，Reddit 讲科研痛点与透明开源，V2EX 讲独立开发契机，小红书/知乎讲论文提效与导师夸赞的视觉对比 |

### 核心增长规律提炼（ZoomGrid 的 4 张王牌）
1. **隐私杀手锏（Zero Upload）**：科研党最怕未发表的 CVPR / Nature 实验原图泄露，**“断网也能跑 / F12 零上传”** 在中英文科研圈都是极强转发理由。
2. **Rebuttal 杀手锏（`.zoomgrid.json`）**：任何写过论文的人都经历过“审稿人要求补一个新 Baseline，结果 PPT/AI 里之前画的 6 组放大框全部返工”的绝望，这个痛点极易在评论区引发共鸣。
3. **像素与矢量双重洁癖（Nearest-Neighbor + Hybrid Vector PDF）**：直击超分/去噪/分割/深度估计研究者最在意的细节——图像无损、像素不糊、框线与文字无限放大不发虚、直接粘进 Overleaf。
4. **零安装即点即试（Live Demo First）**：相比需要装 Python/Qt 环境的同类工具，点开 `https://yjh070311.github.io/zoomgrid/` 3 秒内就能拖动 Demo 1 / Demo 2 的红绿框并看到底部实时像素放大条与 Colorbar，这是最高的 Star 转化杠杆。

---

## 二、ZoomGrid 两周零预算上线日历（2-Week Launch Calendar）

> **节奏策略**：先打磨承接页与视觉弹药（Day 1–3）→ 用中文高密度技术/科研社区做种子冷启动、修完首批真实 Bug（Day 4–6）→ 在产品最稳态时集中引爆英文全球科研与极客渠道（Day 7–10）→ 用 Awesome Lists / 周刊 / Rebuttal 场景沉淀长尾自然流量（Day 11–14）。

| 天数 | 阶段 | 核心动作清单 | 最佳发布时间 | 阶段目标 / 验收标准 |
| :--- | :--- | :--- | :--- | :--- |
| **Day 1** | 仓库承接力打磨 | 升级主 `README.md`（英文为主）+ 新增 `README.zh-CN.md`；补充与 PPT / Matplotlib / MulimgViewer 的对比表；配置 GitHub About、12+ Topics、MIT 徽章与 Live Demo 醒目入口 | 全天 | 陌生访问者在 5 秒内看懂“是什么 + 为什么不用云端 + 点哪试用” |
| **Day 2** | 视觉弹药制作 | 按第六章分镜脚本录制 **25 秒无水印 Demo 视频（MP4）** 与 **高帧率 GIF（< 8MB）**；制作 1280×640 GitHub Social Preview OG 图 + 3 张高反差静态图（CVPR 超分对比 / RGB-D 误差热力图+Colorbar / PDF 局部放大 800% 矢量锐度验证） | 全天 | `docs/demo.gif` 嵌入 README 首屏；GitHub Social Preview 上传生效 |
| **Day 3** | 稳定性封板与预热 | 跑通真实浏览器冒烟测试（Chrome/Edge/Safari，测试 Demo 1/2、导出 PDF/SVG/600 DPI PNG、Overleaf 实测编译通过）；发布 GitHub `v1.0.0` Release；在 Repo 建好 5 个清晰的 Roadmap Issues；在实验室/同学小群做 5 人内测修完低级 Bug | 全天 | 线上 Demo 零 Console 报错；`v1.0.0` 正式 Tag 可见；首批内测无阻塞 Bug |
| **Day 4** | 中文极客冷启动 | **发布 V2EX「分享创造」**（附截图 + 线上免登录体验链接 + GitHub MIT 仓库）；全天高强度秒回评论、记录真实需求与边缘 Case | 周二或周三 **10:00–11:00 CST**（工作日上午摸鱼高峰） | 获取首批 30–150 Stars + 10+ 条硬核工程/功能反馈 |
| **Day 5** | 中文独立开发 & 开源周刊沉淀 | ① 提交 PR 到 **`1c7/chinese-independent-developer`**（严格遵守单行“先定性，再加分”格式）；② 在 **`ruanyf/weekly`**（阮一峰科技爱好者周刊）提开源自荐 Issue；③ 在 **HelloGitHub** 官网提交自荐表单 | 周三/周四 **14:00–18:00 CST**（赶在周五周刊定稿前） | 3 个高权重中文长期曝光入口全部提交完毕 |
| **Day 6** | 中文科研垂类破圈 | **发布小红书图文/短视频笔记**（3:4 高对比封面，聚焦“CVPR/SCI 论文对比图 3 分钟出矢量 PDF”）+ **发布知乎文章/回答**（切入“科研论文如何高效制作带局部放大框的实验对比图？”话题） | 小红书：**19:30–21:30 CST**；知乎：**12:00 或 20:00 CST** | 打通硕博生自然收藏与转发池；安全承接搜索“ZoomGrid GitHub”的自然流量 |
| **Day 7** | 快速迭代修复（`v1.0.1`） | 汇总 Day 4–6 中文社区（V2EX/知乎/小红书）最集中的 2–3 个高频痛点或小 Bug，快速发一版 `v1.0.1` 修复；把 Reddit 账号在 `r/computervision` / `r/MachineLearning` 真诚参与几条技术讨论（保持健康发帖比例） | 周末或周一 | 确保海外爆发前体验零硬伤；沉淀出“已根据首批研究者反馈迭代”的真实故事 |
| **Day 8** | 英文极客主战场（Show HN + X） | **发布 Hacker News `Show HN`**（直链 GitHub 仓库或 Live Demo，发布后 1 分钟内贴出准备好的 First Comment）；**同步发 X / Twitter 首条英文 Launch Thread**（带 25 秒原生 MP4 视频，不放外链在首条推文，把链接放第 2 条或回复区提升算法曝光） | **周二或周三 8:30–10:00 AM ET**（即 **北京时间 21:30–23:00**，夏令时 20:30–22:00） | 冲击 HN 首页并承接 4 小时高强度英文技术问答，撬动首波国际 Stars |
| **Day 9** | 英文视觉垂类（Reddit `r/computervision`） | 在 **`r/computervision`** 发布研究者视角开源分享贴（带短视频或 2 张对比图，坦诚说明自己是作者、纯 MIT、100% 本地零上传），回复每条评论并收集 CV 特定指标需求（如 LPIPS / FID / Depth RMSE） | **周三或周四 9:00–11:00 AM ET**（北京时间 22:00–24:00） | 触达高精准 CV 硕博与算法工程师群体 |
| **Day 10** | 英文 ML 大盘（Reddit `r/MachineLearning`）+ LaTeX 社区 | 在 **`r/MachineLearning`** 以严格 **`[P]`** 标签发帖（侧重工程架构：前端 Hybrid Vector PDF 合成 + 客户端 Y-channel SSIM/PSNR + 科研复现工作流），**禁止任何营销词**；同步可轻发 `r/LaTeX` 或 `r/GradSchool`（视反响间隔 24h，切忌同一小时跨版轰炸） | **周四或周五 9:00–11:00 AM ET** | 避开 self-promo 误杀，赢得硬核 ML 研究者口碑与真实 Issues |
| **Day 11** | 开发者工具榜（Product Hunt / DevHunt） | **周日轻竞争窗口上线 Product Hunt**（可选）或同步上架 **DevHunt** & **AlternativeTo**（关联为 MulimgViewer / ImageJ / Illustrator 论文拼图场景的免费开源 Web 替代品） | **周日 12:01 AM PT**（北京时间 15:01 / 16:01） | 低成本收割开发者早鸟徽章与长期搜索引擎权重 |
| **Day 12** | Awesome Lists 集中 PR | 向精选的 **6–8 个真实活跃 Awesome 仓库**（见第四章清单）逐一提交简洁规范的 PR（每个 PR 仔细阅读该仓库的 `CONTRIBUTING.md` 字母排序与格式） | 全天 | 拿下长期精准 SEO 与学术工具导航入口 |
| **Day 13** | 数据复盘与 `v1.1` 规划 | 查看 GitHub `Insights -> Traffic`（Referrers 排行与 Popular Content，完全免费），统计各渠道 Star 转化率；合并社区反馈，整理 `v1.1` Milestone（例如新指标、批量导出、快捷键优化） | 全天 | 明确哪类用户留存最高、哪类功能最能驱动二次传播 |
| **Day 14** | Build in Public 二次传播 | 发布一篇真诚的复盘帖（V2EX 附言 / 知乎 / X Thread）：“上线两周，来自 CV/遥感/医学影像研究者的真实反馈让我改了这 5 个细节（附 `v1.1` 更新）” | 工作日晚间 | 把一次性发布变成持续活跃的开源项目心智，滚起第二波自然 Star |

> **零预算流量追踪小技巧**：不要在公开链接上挂丑陋的 `?utm_source=xxx`（HN 和 Reddit 用户非常反感追踪参数）。直接用 GitHub 自带的 **`Insights → Traffic → Referring sites`**（每 14 天滚动记录，记得第 7 天和第 14 天各截图存档一次）即可无痛看清 V2EX、HN、Reddit、X、知乎的真实引流与 Star 转化。

---

## 三、即拷即用多渠道发布文案库（Ready-to-Copy Drafts）

> 以下所有文案均已填入 ZoomGrid 真实线上地址 `https://yjh070311.github.io/zoomgrid/` 与 GitHub 仓库 `https://github.com/yjh070311/zoomgrid`，仅需替换 `[你的昵称]`、`[你的城市]` 等少量个人标识即可直接发布。

---

### 1. `1c7/chinese-independent-developer` PR 提交模板

#### 规则核对（基于该仓库真实 `CONTRIBUTING.md` 与 README 规范）
- **文件选择**：ZoomGrid 是打开网址即可直接使用的科研 Web 工具（无需命令行/编程基础），符合主 **`README.md`** 收录标准（若被归类偏向极客/程序员向，也可同步看 `README-Programmer-Friendly.md` 是否适用，优先提主 `README.md`）。
- **一句话铁律（先定性，再加分，拒绝空话/AI 腔）**：
  - 必须单行、逻辑通顺；
  - 开头直接用最短的词定性“它是什么工具”，紧接着给出最具体可验证的差异化结果（如纯浏览器本地、同步放大、混合矢量 PDF），绝不出现“赋能、一站式、革命性、极大提升效率”等空洞修饰语。
- **格式要求**：使用 `:white_check_mark:` 状态图标，链接间用**英文逗号**分隔。

#### 可直接复制的 Markdown 条目
```markdown
#### [你的昵称]([你的城市]) - [Github](https://github.com/yjh070311)
* :white_check_mark: [ZoomGrid](https://yjh070311.github.io/zoomgrid/)：科研论文实验对比图与同步局部放大工具，100% 浏览器本地运行零上传，自动算 PSNR/SSIM 与误差热力图，一键导出混合矢量 PDF 与 Overleaf LaTeX 代码。
```

#### PR 标题与正文（提 PR 时直接复制）
- **PR 标题**：`Add ZoomGrid - 科研论文实验对比图与同步局部放大工具`
- **PR 说明**：
  ```markdown
  新增独立开发的开源科研工具 **ZoomGrid**：
  - 在线地址：https://yjh070311.github.io/zoomgrid/
  - 开源仓库（MIT）：https://github.com/yjh070311/zoomgrid
  - 说明：纯前端静态 Web 应用，无需注册和命令行，打开即用（内置两套 CV 超分与 RGB-D 深度对比示例），所有图像裁剪、指标计算和矢量 PDF 导出均在浏览器本地完成。已按 CONTRIBUTING.md 的单行“先定性再加分”规范排版。
  ```

---

### 2. V2EX「分享创造」发帖文案（中文 · 真诚独立开发者口吻）

- **节点**：`分享创造`
- **标题（2 选 1，推荐第 1 个）**：
  - 备选 A：`受够了用 PPT 手抠论文对比放大框，我做了个 100% 浏览器本地的矢量科研拼图工作台（开源免登录）`
  - 备选 B：`开源一个面向 CV / 图像论文的纯本地多图同步放大工具：自动算 PSNR/SSIM + 热力图 + 真矢量 PDF`

- **正文（可直接复制，发布后在正文顶部配 1 张 Demo GIF 或对比成品图）**：

```markdown
先放地址（纯静态页面，免登录，无任何后端上传，打开 F12 可验证）：
- 在线工作台：https://yjh070311.github.io/zoomgrid/
- GitHub 源码（MIT）：https://github.com/yjh070311/zoomgrid

[此处插入 25 秒 Demo GIF 或 CVPR 成品对比图]

### 为什么要做这个轮子？

写过 CV / 医学影像 / 遥感 / 3D 论文的同学大概都经历过这种折磨：
实验终于跑完了，但要做图里的 Qualitative Comparison（多方法对比 + 局部红绿框放大）：
1. 用 **PPT / Illustrator / Figma** 手动对齐：每张图抠同一个坐标的局部放大框太费眼睛，放大倍数稍微差 1 像素就被审稿人挑刺“对比不公平”；到了 **Rebuttal** 阶段审稿人让补一个新 Baseline，整张图又要推倒重排。
2. 用 **Python / Matplotlib** 写脚本：调一次框坐标跑一次脚本，调字体、栏宽、连线、Colorbar 能写几百行面条代码，换张图又得重改硬编码坐标。
3. 找在线工具：未发表的论文实验原图，打死也不敢往陌生云端服务器传。

所以干脆自己撸了一个 **100% 浏览器本地跑** 的工作台 **ZoomGrid**，把从拖图、选框到进 Overleaf 编译的链路串顺了。

### 目前已经做好的核心功能

- **零云端上传（隐私底线）**：所有图像缩放、裁剪、指标计算、PDF 合成全在浏览器 Canvas + `pdf-lib` 本地完成，断网也能正常用。
- **多图实时同步 ROI 放大 + 底部像素放大条**：在任意一张图上拖红/绿框（支持四角锁定比例缩放 & 方向键微调），整组对比方法实时同步截取完全一致的归一化坐标；顶部看论文全局栏宽，底部实时看所有方法的像素细节。
- **Nearest-Neighbor 像素级无损放大开关**：做超分、去噪、分割、深度图时，保留锐利像素网格，不被双线性插值糊掉。
- **内置顶会/顶刊栏宽预设**：一键切 `CVPR / ICCV`（双栏 175mm / 单栏 83mm）、`IEEE TPAMI`、`Nature / Science` 毫米宽度与 Times / Helvetica 字体，支持下方双拼、右侧竖排、角标嵌入（带矢量虚线连线）3 种常见排版。
- **浏览器本地算指标 + 科学误差热力图**：点选任意一列设为 `GT`，本地自动算 `PSNR / SSIM / MAE`（也支持手动覆写 LPIPS/RMSE 等自定义指标），并自动生成 `|Pred - GT|` 的 Turbo / Viridis / Inferno 残差热力图与带刻度 Colorbar。
- **真混合矢量 PDF + SVG + 600 DPI PNG + LaTeX 代码**：导出的 PDF 里底图是无损位图，放大框、连接虚线、文字和 Colorbar 全是真矢量，直接放 Overleaf `\includegraphics` 放大 800% 也不糊；附带一键复制 `\begin{figure*}` 代码。
- **Rebuttal 救命功能**：一键导出/导入 `.zoomgrid.json` 工程文件，两个月后审稿人让加一列新方法，拖进去 10 秒原样重新出图。

### 技术栈 & 欢迎拍砖

React 19 + TypeScript + Vite + Tailwind CSS v4 + HTML5 Canvas + `pdf-lib`，代码结构比较干净，已完全 MIT 开源，也支持自己一键部署到 Cloudflare Pages / GitHub Pages。

网页里内置了 2 套免上传示例（超分对比 & RGB-D 深度补全+误差热力图），点开就能直接拖着玩。

因为我自己主要偏视觉/RGB-D 方向，对医学影像（如多模态切片）、遥感大图、或者大家习惯的排版细节肯定还有照顾不到的地方。**欢迎 V 友试用拍砖**，遇到 Bug 或缺什么功能直接回帖或提 Issue，我这几天都会盯着改！如果刚好帮上忙，求个 Star 鼓励一下 🙏
```

---

### 3. 小红书 & 知乎「科研绘图 / CVPR 画图」爆款文案

#### A. 小红书图文 / 短视频笔记（3 个高点击备选标题）

- **封面标题备选 1（痛点反差型 · 推荐）**：  
  `写CVPR别再用PPT抠放大框了！3分钟出顶会矢量PDF🔥`
- **封面标题备选 2（隐私+效率型）**：  
  `不传云端！纯本地论文对比图神器，自动算PSNR+热力图✨`
- **封面标题备选 3（Rebuttal 共鸣型）**：  
  `Rebuttal补图救星！免费开源的CV论文同步放大工作台💡`

#### 小红书视觉配图建议（4–6 张 3:4 竖版卡片，直接决定点赞收藏率）
1. **图 1（封面）**：上半部分放一张凌乱的 PPT 手动对齐草稿（标红字：`手抠对齐 2 小时`），下半部分放 ZoomGrid 导出的高清 CVPR 双栏对比图（红绿放大框 + 底部像素清晰格 + Turbo 误差热力图与 Colorbar，标醒目大字：`纯本地开源 · 3 分钟直出矢量 PDF`）。
2. **图 2（功能卖点图）**：录屏动图或分步截图，突出“拖 1 个框，整排方法同步放大 + 底部实时像素条”。
3. **图 3（像素细节反差）**：左侧展示传统插值模糊放大的对比图，右侧展示开启 `Nearest-Neighbor` 后的像素格清晰对比 + PDF 放大 800% 矢量框线不发虚的特写。
4. **图 4（一键指标+热力图）**：展示点一下 `GT` 自动出 PSNR/SSIM + 误差热力图 + Colorbar 的画面。
5. **图 5（LaTeX + Rebuttal）**：展示一键复制 Overleaf `\begin{figure*}` 代码和 `.zoomgrid.json` 工程存档卡片。

#### 小红书正文文案（已做防限流合规处理，不含任何站外违禁引流词）

```markdown
搞 CV / 图像 / 遥感 / 医学影像 / 3D 论文的宝子们，真的别再熬夜用 PPT 和 Illustrator 手抠对比图放大框了！！😭

之前赶 ddl 画 Qualitative Comparison：
❌ 每张结果图手动框选放大，对齐到怀疑人生
❌ 放大后像素糊成马赛克，超分/去噪细节根本看不清
❌ 算完 PSNR/SSIM 还要手打标签、再另写 Python 脚本画误差热力图
❌ 最崩溃的是 Rebuttal 审稿人让加一个对比方法，整张图全部重画…
❌ 未发表的实验原图又绝对不敢传到陌生在线网站！

实在受不了，自己写了一个 **免费开源、纯浏览器本地运行** 的论文对比图工作台 **ZoomGrid**，直接分享给科研同门👇

✅ **100% 本地运行不传云端**
所有裁剪、算指标、导出全在自己电脑浏览器里完成，断网也能用，未发表论文原图完全安心🔒

✅ **多图实时同步局部放大 + 像素无损模式**
在任意一张图上拖红/绿框，同一行所有方法同步截取完全一致的坐标！还能一键开 `Nearest-Neighbor` 无损放大，像素边缘清清楚楚。

✅ **内置顶会/顶刊栏宽预设**
CVPR / ICCV（175mm 双栏 / 83mm 单栏）、IEEE TPAMI、Nature / Science 毫米栏宽和 Times / Helvetica 字体一键切换，支持下方双拼、右侧竖排、角标虚线放大 3 种经典排版📐

✅ **自动算 PSNR/SSIM + 误差热力图 + Colorbar**
把真值那一列点选为 GT，本地自动出指标数值，还能一键生成 Turbo / Viridis / Inferno 残差热力图和带刻度的 Colorbar（也支持手动改写 LPIPS / RMSE 等自定义指标）。

✅ **直出真矢量 PDF + Overleaf 代码 + Rebuttal 存档**
导出的 PDF 底图无损、框线文字全矢量，直接扔进 Overleaf 放大看超清晰！还能保存 `.zoomgrid.json` 工程文件，Rebuttal 补新方法 10 秒原样重导！

🔍 **怎么用（完全免费开源，MIT 协议）**：
直接去 GitHub 搜 **`yjh070311/zoomgrid`**（在线免安装工作台和源码都在仓库首页 README 第一行），网页自带超分 & RGB-D 深度两套示例，点开就能试！

大家画论文图还踩过哪些坑、或者希望加上什么期刊模板/指标，评论区告诉我，我持续更新迭代 🙌

#科研绘图 #CVPR #论文画图 #计算机视觉 #研究生日常 #科研神器 #Overleaf #LaTeX #开源工具 #读研必备
```

> **小红书避坑提醒**：
> 1. 正文和置顶评论**绝不出现**“微信、加我、链接、私信领、代做”等词；引导搜索 **`GitHub 搜 yjh070311/zoomgrid`** 是目前最安全且零限流的方式。
> 2. 笔记发完如果数据一般，**千万不要删除重发**（易触发风控限流），可微调封面或隔 3–5 天换“RGB-D 误差热力图 / Rebuttal 补图”切入点发第二篇。

---

#### B. 知乎文章 / 高赞回答模板（适合发专栏 + 同步回答“如何制作 CVPR 论文实验对比图？”等问题）

- **标题**：`如何 3 分钟做出 CVPR / Nature 级别的论文定性对比图（同步放大 + 自动 PSNR/SSIM + 误差热力图 + 真矢量 PDF）？`
- **结构与核心文案**：

```markdown
做计算机视觉（超分、去噪、图像恢复、语义分割、RGB-D 深度补全、3D 重建）或遥感/医学影像论文时，**定性实验对比图（Qualitative Comparison with Zoom-in Insets）** 几乎是审稿人第一眼决定印象分的关键图。

但传统做法长期处于两个极端：
- **PPT / Illustrator / Figma 手动画**：排版所见即所得，但多方法同坐标裁剪极易偏差、插值易糊、Rebuttal 加一列新 Baseline 时近乎崩溃；
- **Python / Matplotlib / OpenCV 写脚本**：坐标精确、可复现，但调红绿框位置、双栏毫米宽、子图间距、虚线连接、Colorbar 刻度与字体字号，每次都要反复改代码跑几十遍。

为了彻底终结这个痛点，我开源了一个 **100% 浏览器本地运行** 的科研定性对比图工作台 **ZoomGrid**：
- **在线免安装工作台（纯本地零上传）**：https://yjh070311.github.io/zoomgrid/
- **GitHub 开源仓库（MIT 协议）**：https://github.com/yjh070311/zoomgrid

### 它和传统方案的核心区别

| 对比维度 | PPT / Illustrator | Python / Matplotlib | 桌面工具 (如 MulimgViewer) | **ZoomGrid** |
| :--- | :--- | :--- | :--- | :--- |
| 安装与上手成本 | 需装软件、手动对齐耗时 | 需写并维护脚本 | 需配桌面运行环境 | **打开浏览器即用，零安装** |
| 未发表原图隐私 | 本地 | 本地 | 本地 | **100% 浏览器本地，零云端上传** |
| 同坐标同步缩放 | 手动对齐易偏 | 改数字盲调 | 支持 | **可视化拖拽/锁定比例缩放 + 实时像素放大条** |
| 像素锐利度 (SR/去噪) | 易被自动平滑 | 需手动设 interpolation | 支持 | **一键切换 Nearest-Neighbor 像素无损放大** |
| PSNR/SSIM & 误差图 | 不支持 | 需另写计算与绘图脚本 | 不支持 | **指定 GT 后本地自动算指标 + 科学热力图与 Colorbar** |
| 期刊出版质量 | 需手动换算 mm | 调字号栏宽繁琐 | 以位图拼接为主 | **内置 CVPR/IEEE/Nature 栏宽 + 真混合矢量 PDF + LaTeX** |
| Rebuttal 增补方法 | 基本重画 | 改脚本重跑 | 需重新选图配置 | **保存/重载 `.zoomgrid.json` 工程，10 秒复现重导** |

### 3 步标准工作流（以 RGB-D / 超分论文为例）

1. **拖入各方法结果图 & 选期刊模板**：右侧选择 `CVPR / ICCV 双栏 (175 mm)` 或 `Nature / Science (180 mm)`，系统自动匹配对应字体与字号；支持多行数据集批量排版。
2. **拖框同步放大 + 开启指标/误差图**：在任意一列拖动或锁定比例缩放红/绿 ROI 框，底部 Detail Dock 同步展示所有方法的像素级放大结果；点选真值列为 `GT`，即可在浏览器本地自动计算 PSNR / SSIM（支持 RGB 或 Y 通道，亦支持手动覆写 LPIPS / RMSE），并一键叠加 `|Pred - GT|` Turbo/Viridis/Inferno 误差热力图与 Colorbar。
3. **导出矢量 PDF + 复制 LaTeX**：点击导出 **Hybrid Vector PDF**（底层实验图无损保留，放大框、虚线连接、标注文字与 Colorbar 全为真矢量，直接传 Overleaf 无限放大不发虚），顺手复制内置的 `\begin{figure*}` 代码即可完成插图。

网页默认内置了「CV 超分对比」和「RGB-D 深度补全+误差热力图」两套示例数据，不用传自己的图就能直接体验完整流程。项目采用 MIT 协议完全开源，欢迎大家试用、提 Issue 或 Star 支持！
```

---

### 4. Reddit 英文发帖文案（`r/computervision` & `r/MachineLearning` 双定制版）

> **防删帖红线提醒**：
> - 绝不在标题或正文用“game-changing / ultimate / revolutionary / best”等营销词；
> - 明确坦白自己是作者（"I built..."），强调 100% free、MIT open-source、zero login、zero cloud upload；
> - `r/MachineLearning` **必须带 `[P]` 前缀**，且务必先发 `r/computervision`，间隔 24–48 小时再发 `r/MachineLearning`（切忌两分钟内群发多个 Subreddit 触发 Reddit 反垃圾过滤）。

#### Version A：`r/computervision`（偏实操科研痛点，建议配 25 秒 MP4 视频或高对比图片贴，正文放首条评论或图文贴正文）

- **Title**:  
  `I built a 100% browser-local open-source studio for paper qualitative comparisons (synchronized pixel-crisp zoom insets, auto PSNR/SSIM & error heatmaps, hybrid vector PDF)`

- **Body**:
```markdown
Hi everyone,

Like many of you working on low-level vision, depth estimation, or segmentation papers, I got tired of the awkward tradeoff when making qualitative comparison figures for CVPR / IEEE / Nature submissions:

- **PPT / Illustrator / Figma**: Great visual control, painful to crop exact normalized coordinates across 6 methods, easy to accidentally blur super-resolution pixels, and brutal to redo during **rebuttal** when Reviewer 2 asks for one more baseline.
- **Matplotlib / OpenCV scripts**: Reproducible, but iterating on bounding box coordinates, zoom connectors, double-column mm widths, and colorbars turns into 200 lines of throwaway boilerplate.
- **Random online tools**: Nobody wants to upload unpublished paper results to a third-party server.

So I built **ZoomGrid** — a free, MIT-licensed, **100% client-side** web studio specifically for scientific qualitative comparison figures:

- **Live Demo (zero login, zero upload, works offline once loaded):** https://yjh070311.github.io/zoomgrid/
- **GitHub (MIT):** https://github.com/yjh070311/zoomgrid

### What it does
1. **Synchronized ROI Zoom + Live Pixel Dock:** Drag or aspect-lock resize multiple ROI boxes on any method and every column updates at the exact same normalized coordinates. A bottom detail dock shows zoomed patches side-by-side while you edit the full publication-width layout.
2. **Nearest-Neighbor Toggle:** Keeps raw pixel boundaries sharp (essential for SR, denoising, segmentation, and depth maps) instead of bilinear mush.
3. **Journal Width & Layout Presets:** Built-in millimeter widths & fonts for CVPR/ICCV (175mm / 83mm), IEEE TPAMI, and Nature/Science, with bottom-split, right-stack, or corner-inset (with dashed vector connectors) layouts.
4. **Local PSNR / SSIM & Residual Error Heatmaps:** Mark any column as GT to compute PSNR/SSIM/MAE locally (RGB or Y-channel, plus custom metric text override for LPIPS/RMSE/IoU) and render `|Pred - GT|` heatmaps (Turbo / Viridis / Inferno) with a properly scaled colorbar.
5. **True Hybrid Vector PDF + SVG + 600 DPI PNG + LaTeX:** Uses `pdf-lib` client-side so raw image pixels stay lossless while ROI boxes, connectors, labels, and colorbars remain crisp vectors ready for Overleaf `\includegraphics`.
6. **Rebuttal-Friendly Save/Reload:** Export a `.zoomgrid.json` project file so adding a new method months later takes 10 seconds instead of rebuilding the whole figure.

It ships with two built-in sample sets (Super-Resolution & RGB-D Depth with Error Heatmap) so you can try the workflow right away without dropping your own data.

I'm still actively improving it—what edge cases or journal conventions am I missing (e.g., medical imaging multi-slice layouts, custom colormap ranges, specific metric formats)? Feedback, bug reports, and PRs are very welcome!
```

---

#### Version B：`r/MachineLearning`（严格 `[P]` 标签，强化技术实现细节与学术合规，彻底杜绝推广感）

- **Title**:  
  `[P] ZoomGrid: A 100% client-side, open-source tool for publication-ready qualitative comparison figures (hybrid vector PDF, synchronized nearest-neighbor insets, local PSNR/SSIM & error maps)`

- **Body**:
```markdown
**Live Demo (client-side only, zero upload):** https://yjh070311.github.io/zoomgrid/  
**GitHub (MIT License):** https://github.com/yjh070311/zoomgrid

I built this open-source browser tool after repeatedly burning hours aligning zoom-in comparison grids in Illustrator or tweaking brittle Matplotlib coordinate scripts before paper deadlines and rebuttals.

### Technical & Workflow Highlights
- **Strict Local Privacy:** Everything runs in React + TypeScript + HTML5 Canvas + `pdf-lib` directly inside the browser. No images ever leave the local machine (easy to verify in DevTools Network tab), making it safe for unpublished manuscripts and private lab datasets.
- **Hybrid Vector PDF Export (not rasterized screenshots):** Rather than rasterizing the entire canvas to a blurry PDF, `exporters.ts` computes physical millimeter layout coordinates (`CVPR 175mm/83mm`, `IEEE TPAMI`, `Nature/Science`), embeds lossless image patches, and draws ROI boxes, dashed connectors, tick marks, and typography as native PDF vector primitives (plus SVG, 600 DPI PNG, and an Overleaf-ready `\begin{figure*}` snippet).
- **Client-Side Quantitative Overlays & Residual Maps:** Selecting a Ground Truth column runs local PSNR / SSIM (RGB or luminance Y-channel) and MAE calculations, renders scientific colormaps (Turbo / Viridis / Inferno) with aspect-preserved error strips and a colorbar in the GT slot, and allows manual metric overrides (e.g., LPIPS, RMSE, IoU) when metrics come from external Python evaluation scripts.
- **Reproducible Figure State:** Full figure layouts (multi-row datasets, normalized ROI coordinates, styling, labels) serialize cleanly to `.zoomgrid.json` for painless rebuttal updates.

Built-in demo datasets (SR and RGB-D depth completion) load out of the box if you want to test the layout engine and PDF output immediately.

**Known limitations / things I'd love feedback on:**
- Very large multi-row 600 DPI PNG exports can hit browser canvas memory limits (Vector PDF / SVG is always recommended for camera-ready papers).
- Currently focused on 2D RGB / grayscale / depth visualizations (no native NIfTI/DICOM slice browser yet).

Would love to hear from other researchers what paper-figure pain points or export quirks you run into most often!
```

---

### 5. Hacker News (`Show HN`) 标题与首评模板

#### 标题候选（严格遵循 HN 反吹嘘、纯描述、≤80 字符规则）
- **首选**：`Show HN: ZoomGrid – Browser-local studio for paper zoom-in comparison figures`（77 chars）
- **备选 1**：`Show HN: ZoomGrid – Client-side zoom-in comparison & vector PDF tool for papers`（79 chars）
- **备选 2**：`Show HN: A 100% browser-local tool for CVPR/Nature zoom-in comparison figures`（77 chars）
- **提交 URL**：优先直接提交 **`https://yjh070311.github.io/zoomgrid/`**（HN 极度偏爱点开即可玩转的 Live Demo，且页眉/首评直接给出 GitHub MIT 链接；若更看重直接 Star 转化，也可提交 GitHub URL 并在 README 第一屏给出最醒目的 Live Demo 按钮）。

#### Maker's First Comment（提交后 1 分钟内发布，决定讨论深度与上首页概率）

```text
Hi HN! I built ZoomGrid (MIT, https://github.com/yjh070311/zoomgrid) to solve a recurring headache when writing computer vision and scientific papers: creating side-by-side qualitative comparison figures with synchronized zoom-in boxes.

Previously I kept bouncing between two frustrating extremes:
1. Illustrator / PowerPoint / Figma: easy to tweak visually, awful for keeping normalized crop coordinates identical across 5-8 methods, prone to accidental bilinear blurring on pixel-level tasks (super-resolution, denoising, depth), and painful to redo during paper rebuttals when reviewers ask for an extra baseline.
2. Python / Matplotlib scripts: reproducible, but writing and re-running coordinate boilerplate for double-column millimeter widths, dashed inset connectors, font sizes, and colorbars eats way too much time.

And for unpublished manuscripts, uploading raw experimental images to a cloud web app is a non-starter.

A few technical details that made this fun to build:
- 100% browser-local: React 19 + TypeScript + HTML5 Canvas + `pdf-lib`. No backend, no telemetry, zero uploads (works offline once loaded).
- Hybrid Vector PDF export: Instead of rasterizing the whole figure, the layout engine computes exact millimeter geometry (presets for CVPR/ICCV 175mm, IEEE TPAMI 181.6mm, Nature 180mm), embeds lossless PNG patches (respecting Nearest-Neighbor pixel crispness when toggled), and draws all ROI boxes, dashed connectors, colorbar ticks, and typography as native PDF vectors. Non-WinAnsi text (like CJK or Unicode arrows ↑/↓) falls back cleanly so `pdf-lib` doesn't choke.
- Client-side metrics & residual maps: Marking any column as Ground Truth computes PSNR, SSIM (RGB or Y-channel), and MAE locally in the browser and generates `|Pred - GT|` Turbo/Viridis/Inferno heatmaps with a matched colorbar—while also letting you override the badge text with external metrics like LPIPS or RMSE.
- Rebuttal-friendly state: Everything saves to a portable `.zoomgrid.json` file (plus local IndexedDB autosave) so adding a new method months later is trivial.

It loads with two built-in benchmark demos (Super-Resolution and RGB-D Depth with Error Heatmap) so you can drag the ROI boxes and test the PDF/SVG/LaTeX export right away without preparing images.

Current limitations:
- Huge multi-row 600 DPI PNG exports can still run into browser canvas size limits (the hybrid vector PDF or SVG export is much sharper and smaller anyway).
- Only standard browser image formats for now (no direct 16-bit TIFF/EXR or DICOM/NIfTI loader yet).

I'd love any feedback on the layout engine, PDF/LaTeX output quality, or workflow rough edges!
```

---

### 6. X / Twitter Launch Thread（英文）+ 25 秒 Demo GIF 分镜脚本

#### A. X / Twitter 首发串推（4 条精简高转化结构）
> **X 算法铁律**：第 1 条推文只放 **原生上传的 25 秒 MP4 视频** + 强痛点钩子，**绝对不要在第 1 条放外链**（X 算法会对首条外链降权）；把 Live Demo 与 GitHub 链接放在第 2 条！

- **Tweet 1（带 25 秒原生 MP4 视频）**：
  ```text
  Still aligning zoom-in comparison boxes in PowerPoint or tweaking 200-line Matplotlib scripts before paper deadlines? 🫠

  I built ZoomGrid — a 100% browser-local, open-source studio for CVPR / IEEE / Nature qualitative comparison figures.

  Zero cloud upload. Pixel-crisp zoom. Auto PSNR/SSIM & error heatmaps. True hybrid vector PDF.

  Watch a 25s walkthrough 🧵👇
  ```
- **Tweet 2（放核心链接 + 技术亮点）**：
  ```text
  Try it right now (no login, works locally in your browser):
  👉 https://yjh070311.github.io/zoomgrid/

  MIT Open Source:
  ⭐ https://github.com/yjh070311/zoomgrid

  Built-in features researchers actually need:
  • Synchronized multi-ROI drag & aspect-locked resize
  • Nearest-Neighbor pixel-crisp toggle (no blurry SR patches)
  • CVPR / IEEE / Nature exact mm presets (1-col & 2-col)
  ```
- **Tweet 3（配 1 张 RGB-D 误差热力图 + Colorbar & PDF 放大特写拼图）**：
  ```text
  My two favorite parts:

  1. Click "GT" on any column → browser locally computes PSNR/SSIM (RGB or Y-channel) and renders a `|Pred - GT|` Turbo/Viridis/Inferno residual heatmap with a crisp colorbar.
  2. Export Hybrid Vector PDF + Overleaf `\begin{figure*}` snippet — raw images stay lossless while boxes, connectors & labels stay sharp vectors at 800% zoom.
  ```
- **Tweet 4（Rebuttal 钩子 + 互动收尾）**：
  ```text
  And for the worst moment in academia — Reviewer 2 asking for one more baseline during rebuttal:

  Export a `.zoomgrid.json` project file, reload it months later, drop in the new method, and re-export in 10 seconds.

  Built-in SR & RGB-D demos are preloaded so you can play immediately. What paper-figure annoyance should I tackle next?
  ```

---

#### B. 25 秒高转化 Demo GIF / MP4 分镜脚本（Shot-by-Shot Storyboard）

> **录制参数规范**：
> - 窗口尺寸：**`1280 × 720`（16:9）**，浏览器缩放 `100%`，隐藏书签栏与无关扩展图标，使用干净的 Studio Light 主题（白底在 GitHub/X/Reddit/知乎上学术感最强，可在第 20 秒切一次 Dark Mode 或保持全程高对比白底）。
> - 录屏软件：OBS / Screen Studio / ScreenToGif / ShareX（30fps 录原始 MP4，用 `ffmpeg` 调色板两遍压缩成 `< 8MB`、15–20fps、宽 1000px 的高清 GIF 给 GitHub README，原始 30fps MP4 给 X / Reddit / 小红书）。
> - 鼠标动作：慢而稳，避免乱晃，每个操作停顿 0.5 秒让观众看清反馈。

| 时间轴 | 画面与操作动作 | 屏幕底部极简字幕（英文通用） | 观众心理触发点 |
| :--- | :--- | :--- | :--- |
| **00:00 – 00:03** | 打开 ZoomGrid，默认展示已加载好的 **CVPR 双栏超分对比图**（多列方法 + 红绿 ROI 框 + 底部实时像素放大条已就位） | `100% Browser-Local Paper Figure Studio · Zero Upload` | **3 秒定调**：不用看空白界面，一眼秒懂“这是画顶会对比图的神器” |
| **00:03 – 00:08** | 鼠标拖动红框移动位置，再抓红框右下角等比缩放；画面清晰呈现 **同一行所有列红框同步移动 + 底部 Detail Dock 实时同步放大像素细节** | `Synchronized Multi-ROI Zoom + Live Pixel Dock` | **Aha Moment #1**：彻底碾压 PPT/Illustrator 手动对齐 |
| **00:08 – 00:12** | 点击右侧面板的 **Nearest-Neighbor（像素无损）开关** 来回切换一次，底部放大格肉眼可见从模糊平滑变成锐利像素格；顺手切一次排版（`Bottom Split` → `Corner Inset` 出现矢量虚线连线） | `Pixel-Crisp Nearest-Neighbor & 3 Journal Inset Layouts` | **专业度击穿**：CV 超分/去噪研究者瞬间觉得“作者懂行” |
| **00:12 – 00:17** | 顶部一键切换到 **Demo 2（RGB-D 深度补全）**，展示点选 `GT` 列后自动出现的 **PSNR / SSIM 徽章** 与下方 **Turbo 误差热力图 + GT 槽位清晰 Colorbar**（可顺手切一次 Viridis/Turbo） | `Auto Local PSNR/SSIM & Residual Error Heatmap + Colorbar` | **Aha Moment #2**：省掉写 Python 算指标和拼热力图的全部苦力 |
| **00:17 – 00:21** | 点击顶部 **`Export PDF`**（展示导出成功提示）与 **`LaTeX`** 弹窗，一眼展示自动生成的 `\begin{figure*}` Overleaf 代码并点击 Copy | `True Hybrid Vector PDF + SVG + 600 DPI PNG + Overleaf LaTeX` | **出版级信任闭环**：从作图到论文编译一步到位 |
| **00:21 – 00:25** | 快速切到导出的 PDF 阅读器放大到 **500%–800%**（展示框线、文字、Colorbar 刻度绝对锐利无锯齿），最后 1.5 秒定格在 `.zoomgrid.json` Rebuttal 保存按钮 + 项目网址卡片 `yjh070311.github.io/zoomgrid` | `Vector-Sharp at 800% · Save .zoomgrid.json for Rebuttal` | **强力收尾 CTA**：留下深刻记忆点并诱导立即点开试玩 / Star |

---

### 7. 附赠：阮一峰《科技爱好者周刊》& HelloGitHub 自荐文案

#### A. `ruanyf/weekly`（GitHub Issues 自荐）
- **Issue 标题**：`【开源自荐】ZoomGrid：100% 浏览器本地运行的科研论文实验对比图与同步局部放大工具`
- **Issue 正文**：
  ```markdown
  - 项目名称：ZoomGrid
  - 在线体验（纯静态免登录）：https://yjh070311.github.io/zoomgrid/
  - GitHub 仓库（MIT 开源）：https://github.com/yjh070311/zoomgrid

  **推荐理由**：
  写 CV / 图像 / 遥感 / 医学影像类科研论文时，制作多方法对比的局部放大图（Qualitative Comparison）通常要在 PPT/Illustrator 里手工对齐，或者写繁琐的 Matplotlib 脚本；而未发表论文的原图又不适合上传到陌生在线服务。

  ZoomGrid 是一个纯前端静态 Web 工作台，所有图像处理、指标计算和矢量导出都在浏览器本地完成（零后端、零上传）：
  1. 支持多图同坐标同步放大框、Nearest-Neighbor 像素无损放大（保留清晰像素网格）；
  2. 内置 CVPR / IEEE / Nature 单双栏毫米宽度与字体预设；
  3. 选中真值列后本地自动计算 PSNR / SSIM 并生成带 Colorbar 的残差误差热力图；
  4. 导出底层无损位图 + 框线文字全矢量的混合 PDF，附带一键复制 Overleaf LaTeX 代码及 Rebuttal 工程存档（`.zoomgrid.json`）。

  网页自带两套示例数据，打开即可直接体验。
  ```

#### B. HelloGitHub（官网 `hellogithub.com` 提交）
- **一句话简介**：`纯浏览器本地运行的开源科研论文对比图工作台，支持多图同步无损局部放大、自动算 PSNR/SSIM 与误差热力图，一键导出混合矢量 PDF 与 LaTeX 代码。`
- **推荐标签**：`科研工具`、`计算机视觉`、`TypeScript`、`React`、`可视化`

---

## 四、GitHub 仓库高转化自检清单（Conversion Checklist）

把 GitHub 仓库当成 **产品官网 + 转化漏斗** 来打磨。以下逐项勾选完成后，再启动 Day 4 的对外推广：

### 1. README 结构重构（英文主版 + 中文副版）
- [ ] **双语切换**：当前 `README.md` 以中文段落为主，建议将主 **`README.md` 改为自然英文**（承接 HN / Reddit / X / GitHub Trending 全球流量，以及 LLM 搜索推荐），并在顶部第 2 行放醒目切换链接：`English | [简体中文](./README.zh-CN.md)`。
- [ ] **3 秒黄金首屏（Above the Fold）**：
  1. 居中标题 + 极简一句话副标题（直接包含 `100% Browser-Local`、`CVPR / IEEE / Nature`、`Hybrid Vector PDF`）；
  2. 一排干净克制的 Badges（4–5 个即可，切忌堆砌花哨徽章）；
  3. 醒目的 **Live Studio 入口按钮/加粗链接**（`https://yjh070311.github.io/zoomgrid/`），明确标注 `Zero Upload · No Login · Built-in Demos`；
  4. **25 秒高清 `docs/demo.gif`** 直接放首屏（替代当前静态 `docs/preview.png`，或 GIF 置顶 + 静态成图放下方）。
- [ ] **核心对比表**：放一张简洁的对比矩阵（ZoomGrid vs PowerPoint/Illustrator vs Matplotlib/Python vs 桌面拼图工具），直接帮助访客 5 秒建立差异化认知。
- [ ] **隐私声明专区（Privacy Guarantee）**：单列 3 行加粗说明“所有计算基于 Canvas + `pdf-lib` 本地运行，打开浏览器 DevTools Network 面板可验证零图片上传”。
- [ ] **学术引用区（Citation / BibTeX）**：提供一个简洁的 `@software{zoomgrid2026, ...}` BibTeX 代码块——科研工具放 Citation 块能显著提升学者信任度，甚至带来论文致谢里的自然反向传播！
- [ ] **Footer 留存钩子**：放上 Roadmap 勾选清单（让用户看到项目持续演进）与 `Star History` 图表占位。

### 2. Social Preview OG 卡片（1280 × 640 px）
当别人在 X / Discord / Slack / 微信 / V2EX 转发 `https://github.com/yjh070311/zoomgrid` 时，GitHub 默认只显示丑陋的头像+纯文字，配置 OG 卡片后点击率通常可翻倍：
- [ ] **尺寸**：`1280 × 640 px`（PNG，四周保留 ≥ 64px 安全边距，防止圆角裁切）。
- [ ] **构图方案**：
  - 左侧 42%：深色极简留白区，大号标题 **`ZoomGrid`** + 3 行高信息密度标签：`100% Browser-Local · Zero Upload` / `Sync Pixel-Crisp Zoom & Error Heatmaps` / `Hybrid Vector PDF for CVPR · IEEE · Nature`；
  - 右侧 58%：斜放或平铺一张 ZoomGrid 高清工作台截图（清晰可见红绿同步框、底部像素放大条与 Turbo 误差热力图 Colorbar）。
- [ ] **上传路径**：GitHub 仓库 `Settings` → `General` → `Social preview` → `Edit` → `Upload an image`。
- [ ] **同步配置 `index.html` 的 Open Graph / Twitter Card Meta 标签**：确保直接分享 `https://yjh070311.github.io/zoomgrid/` 时也能渲染同一张 1280×640 预览图。

### 3. Badges 与仓库元数据（SEO & LLM 发现优化）
- [ ] **推荐精简 Badges（5 个）**：
  ```markdown
  [![Live Studio](https://img.shields.io/badge/Live%20Studio-Try%20Now%20(Zero%20Upload)-2563eb?style=flat-square)](https://yjh070311.github.io/zoomgrid/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](LICENSE)
  [![GitHub Stars](https://img.shields.io/github/stars/yjh070311/zoomgrid?style=flat-square)](https://github.com/yjh070311/zoomgrid/stargazers)
  [![TypeScript](https://img.shields.io/badge/TypeScript-React%2019-3178c6?style=flat-square)](package.json)
  [![Privacy](https://img.shields.io/badge/Privacy-100%25%20Browser--Local-18181b?style=flat-square)](#privacy)
  ```
- [ ] **Repository About（右上角齿轮）**：
  - **Description**：`100% browser-local scientific qualitative comparison & synchronized zoom-in inset studio for CVPR/IEEE/Nature papers. Auto PSNR/SSIM, error heatmaps & hybrid vector PDF.`
  - **Website**：`https://yjh070311.github.io/zoomgrid/`
  - **Topics（复制粘贴这 14 个高搜索词）**：
    `computer-vision` `cvpr` `scientific-visualization` `latex` `overleaf` `image-comparison` `zoom-in` `psnr` `ssim` `vector-pdf` `research-tools` `academic-writing` `browser-local` `privacy-first`
- [ ] **开启 GitHub Discussions 或置顶 1 个 Feedback Issue**：降低非程序员科研用户提建议的心理门槛。
- [ ] **发布 `v1.0.0` Release**：写清楚核心亮点与在线链接，让仓库右侧 `Releases` 不再显示灰暗的 “No releases published”。

### 4. 精准 Awesome Lists & 学术/开源导航提交清单（全部已核实存在）

> 提交 PR 前务必先查看目标仓库的 `CONTRIBUTING.md`、排序规则与近期 Commit 活跃度，**用一句话客观描述工具功能，不带感叹号与主观赞美词**。

| 优先级 | 目标仓库 / 平台 | 所属赛道 | 提交方式 | 建议归类与适配理由 |
| :---: | :--- | :--- | :--- | :--- |
| **P0** | [`1c7/chinese-independent-developer`](https://github.com/1c7/chinese-independent-developer) | 中文独立开发者列表 | GitHub PR | 主 `README.md`；免安装即用 Web 工具，中文流量极大 |
| **P0** | [`ruanyf/weekly`](https://github.com/ruanyf/weekly) | 阮一峰《科技爱好者周刊》 | GitHub Issue | 每周五发布，“工具/软件”栏目常年带来数百至上千精准曝光 |
| **P0** | [`521xueweihan/HelloGitHub`](https://github.com/521xueweihan/HelloGitHub) / [hellogithub.com](https://hellogithub.com/) | 中文精选开源月刊 | 官网自荐表单 | 界面美观、实用性强、文档清晰，极符合 HelloGitHub 审美 |
| **P1** | [`jbhuang0604/awesome-computer-vision`](https://github.com/jbhuang0604/awesome-computer-vision) | 经典 CV 资源总表 | GitHub PR | 放入 Tools / Visualization / Paper Writing 相关小节 |
| **P1** | [`haofanwang/Awesome-Computer-Vision`](https://github.com/haofanwang/Awesome-Computer-Vision) | 现代 CV / Diffusion / 3D 列表 | GitHub PR | 切中图像恢复、生成、3D/深度视觉论文对比需求 |
| **P1** | [`tkoyama010/awesome-scientific-visualization`](https://github.com/tkoyama010/awesome-scientific-visualization) | 科学可视化工具集 | GitHub PR | 强匹配科研可视化与矢量出版场景 |
| **P1** | [`egeerardyn/awesome-LaTeX`](https://github.com/egeerardyn/awesome-LaTeX) | LaTeX 工具生态 | GitHub PR | 放入 Figures / Drawing / External Tools 板块（直出矢量 PDF + `\begin{figure*}`） |
| **P2** | [`xinychen/awesome-latex-drawing`](https://github.com/xinychen/awesome-latex-drawing) | 论文绘图与 LaTeX 图表 | GitHub PR | 若接受配套工具推荐，可作为定性对比图矢量生成方案提交 |
| **P2** | [`kristw/awesome-research`](https://github.com/kristw/awesome-research) | 科研效率与写作工具 | GitHub PR | 放入 Writing / Figures / Visualization 工具条目 |
| **P2** | [Product Hunt](https://www.producthunt.com/) & [DevHunt](https://devhunt.org/) & [AlternativeTo](https://alternativeto.net/) | 海外工具导航与搜索长尾 | 免费提交 | 在 AlternativeTo 将 ZoomGrid 标记为 MulimgViewer / Matplotlib / Illustrator 论文拼图场景的免费开源 Web 替代 |

---

## 五、上线后 72 小时应急与互动守则

1. **首 3 小时全员在线（黄金互动窗）**：无论是 V2EX、Show HN 还是 Reddit，帖子发出后的前 3 小时回复速度与技术含金量直接决定算法能否推上首页。
2. **遇到尖锐质疑怎么回（黄金公式）**：`承认局限 + 解释取舍 + 给出现有替代方案/Roadmap`  
   - *例（被问“为什么不支持 16-bit TIFF / DICOM？”）*：“Great point — right now I kept everything pure Canvas/zero-WASM to keep bundle size tiny and load time instant for standard PNG/JPG paper outputs. Adding an optional client-side UTIF / 16-bit depth loader is high on my `v1.1` list; opened Issue #X if you want to drop a sample file!”
3. **把每一条好建议变成公开进展**：修完评论区提到的 Bug 后，回到原楼层礼貌回复 `Just pushed a fix to live demo, thanks for catching this!` —— 这种“活人作者极速响应”是开源项目最强的口碑放大器。
4. **严格遵守学术与开源伦理**：始终保持 **MIT License** 清晰透明、无暗藏埋点统计、不收集用户图片数据；遇到科研用户反馈论文被接收或 Rebuttal 救场成功，征得同意后收集 1–2 句真实好评放进后续迭代分享中，形成持续飞轮。
