<div align="center">

# ZoomGrid

**100% 浏览器本地运行的科研论文定性对比图与同步局部放大工作台**
*专为 CVPR / ICCV / IEEE TPAMI / Nature / Science 论文视觉对比图打造。*

[English](./README.md) | 简体中文

[![Live Studio](https://img.shields.io/badge/在线工作台-免登录立即试用-18181b?style=flat-square)](https://yjh070311.github.io/zoomgrid/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/yjh070311/zoomgrid?style=flat-square)](https://github.com/yjh070311/zoomgrid/stargazers)
[![Privacy](https://img.shields.io/badge/隐私保障-100%25%20纯本地零上传-059669?style=flat-square)](#隐私与安全保证)

### 👉 [打开在线工作台（免安装 · 零上传 · 内置双基准示例）](https://yjh070311.github.io/zoomgrid/)

</div>

---

![ZoomGrid 亮色工作台 — 真实 Kodak-08 CV 超分对比](docs/preview.png)

![ZoomGrid 真实 NIH 荧光显微降噪 — 1:1 误差热力图与 Turbo Colorbar](docs/preview_rgbd.png)

## 为什么做 ZoomGrid？

写 CV / 医学影像 / 遥感 / 3D / RGB-D 论文时，制作多方法定性对比图（Qualitative Comparison）长期面临两难：
- **PPT / Illustrator 手动画**：对齐同坐标放大框极耗时、放大容易糊、Rebuttal 审稿人让补一个新 Baseline 时几乎要重画整张图；
- **Python / Matplotlib 写脚本**：调红绿框坐标、双栏毫米宽、虚线连线、Colorbar 与字号非常折磨；
- **陌生在线网站**：未发表论文的实验原图绝不敢上传到第三方服务器。

**ZoomGrid** 把整套流程完全放进浏览器本地执行，3 分钟直出可放进 Overleaf 的顶会级混合矢量 PDF。

## 核心亮点

- **100% 浏览器本地处理**：零后端、零云端上传，打开 DevTools Network 可验证零图片外传，加载后断网也可用。
- **多图实时同步放大 + 底部像素放大条**：在任意方法图上拖拽或四角等比缩放红/绿框，整行方法同步截取一致坐标；上方看论文全局排版，下方同步对比像素细节。
- **锁定比例 + Nearest-Neighbor 像素无损**：防止放大块被拉伸变形，保留锐利像素网格（超分、去噪、分割、深度图必备）。
- **顶会/顶刊栏宽预设与 3 种排版**：内置 `CVPR / ICCV`、`IEEE TPAMI`、`Nature / Science` 单双栏毫米宽度与字体预设，支持下方双拼、右侧竖排、角标嵌入（矢量虚线连线）。
- **本地 PSNR / SSIM 与 1:1 误差热力图 + Colorbar**：指定任意列为 `GT` 后本地全分辨率计算指标（支持 RGB 与超分常用 Y 亮度通道，也支持点击角标手动覆盖为论文 Table 1 精确数值），并自动在 GT 槽位生成带刻度的 `Turbo / Viridis / Inferno` Colorbar。
- **真混合矢量 PDF + SVG + 600 DPI PNG + LaTeX 代码**：底图无损嵌入、放大框/连线/文字/Colorbar 全矢量，一键复制 `\begin{figure*}` 代码。
- **科研级顺手体验**：40 步 `Ctrl+Z/Y` 撤销重做、IndexedDB 草稿自动保存、同行格间拖图互换、`Ctrl+V` 剪贴板贴图、适配整页/适配栏宽、亮/暗双主题，以及 `.zoomgrid.json` 工程文件支持 Rebuttal 10 秒补图重导。

## 隐私与安全保证

所有图像解码、裁剪、PSNR/SSIM 评估、热力图生成与 PDF/SVG 合成全部在本地浏览器内通过 Canvas 与 `pdf-lib` 完成，**不收集任何统计数据，不上传任何实验图片**。

## 本地运行与零成本部署

```bash
git clone https://github.com/yjh070311/zoomgrid.git
cd zoomgrid
npm install
npm run dev
```

纯静态站点，直接部署 `dist/` 到 **GitHub Pages**、**Cloudflare Pages** 或 **Vercel** 即可免费托管。

## 开源协议

[MIT](LICENSE)
