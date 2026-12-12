# ZoomGrid

> **100% Browser-Local Scientific Qualitative Comparison & Synchronized Zoom-in Inset Studio**
> 面向 CV / 医学影像 / 遥感 / 3D / 材料论文的纯本地实验对比图与同步局部放大工作台。

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-yjh070311.github.io%2Fzoomgrid-18181b.svg)](https://yjh070311.github.io/zoomgrid/)

**Online Studio (100% Browser-Local, Zero Upload):** 👉 **https://yjh070311.github.io/zoomgrid/**

![ZoomGrid Studio Preview](docs/preview.png)

## Why ZoomGrid?

科研论文中做视觉/图像/深度图实验对比时，手动在 PPT 或 Illustrator 里对齐多组结果图、画同坐标放大框、调期刊栏宽极其耗时；而未发表论文原图又绝不敢上传陌生云端网站。

**ZoomGrid** 把整套流程塞进纯前端浏览器本地执行：

- **100% 浏览器本地处理**：所有图像裁剪、PSNR/SSIM 计算、误差热力图生成与矢量 PDF/SVG 导出均在本地完成，原图零上传。
- **全局排版 + 底部实时像素放大条同步预览**：上方一眼看清完整论文栏宽排版，下方同步放大展示当前 ROI 框在所有方法中的像素级细节，彻底告别“放大看不到全局、全局看不清像素”。
- **多图实时同步放大（Synchronized ROI）**：在任意一张图上拖动或缩放红/绿框，同组所有对比方法实时同步截取完全相同的归一化坐标。
- **像素级无损放大开关**：一键切换 `Nearest-Neighbor`（保留清晰像素格，超分/去噪/分割必备）与平滑插值。
- **3 种顶会经典排版 + 期刊栏宽预设**：内置 `CVPR / ICCV`、`IEEE TPAMI`、`Nature / Science` 单双栏毫米预设与字体规范，支持下方双拼、右侧竖排、角标嵌入（带矢量连接虚线）。
- **自动 PSNR / SSIM & 误差热力图**：点选任意列为 `GT`，浏览器本地自动计算指标并生成 `|Pred - GT|` 科学伪彩色热力图（Turbo / Viridis / Inferno）。
- **真矢量混合 PDF + SVG + 600 DPI PNG + LaTeX 代码**：PDF 内底层实验图无损嵌入、放大框/连线/文字全矢量，直接放 Overleaf `\includegraphics`。
- **Rebuttal 友好**：一键保存/载入 `.zoomgrid.json` 工程文件，审稿人要求补新对比方法时 10 秒原样重导。

## Quick Start

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`，内置 30 秒新手引导与 2 套基准示例（CV 超分对比 & RGB-D 深度补全）。

## Zero-Cost Deploy

纯静态站点，零后端依赖，可直接一键部署到 **Cloudflare Pages**、**Vercel** 或 **GitHub Pages**：

- Build command: `npm run build`
- Output directory: `dist`

## Tech Stack

- React 19 + TypeScript + Vite + Tailwind CSS v4
- HTML5 Canvas (Nearest-Neighbor pixel zoom + local PSNR/SSIM & scientific colormaps)
- `pdf-lib` (Hybrid Vector PDF export: lossless PNG imagery + true vector boxes/connectors/fonts)

## License

MIT
