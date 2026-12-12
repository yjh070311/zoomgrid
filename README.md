<div align="center">

# ZoomGrid

**100% Browser-Local Scientific Qualitative Comparison & Synchronized Zoom-in Inset Studio**
*Built for CVPR, ICCV, IEEE TPAMI, and Nature / Science papers.*

English | [简体中文](./README.zh-CN.md)

[![Live Studio](https://img.shields.io/badge/Live%20Studio-Try%20Now%20(Zero%20Upload)-18181b?style=flat-square)](https://yjh070311.github.io/zoomgrid/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/yjh070311/zoomgrid?style=flat-square)](https://github.com/yjh070311/zoomgrid/stargazers)
[![TypeScript](https://img.shields.io/badge/React%2019-TypeScript-3178c6?style=flat-square)](package.json)
[![Privacy](https://img.shields.io/badge/Privacy-100%25%20Browser--Local-059669?style=flat-square)](#privacy-guarantee)

### 👉 [Launch Online Studio (No Login · Zero Upload · Built-in Demos)](https://yjh070311.github.io/zoomgrid/)

</div>

---

![ZoomGrid Studio — Real Kodak-08 CV Super-Resolution Benchmark](docs/preview.png)

![ZoomGrid Studio — Real NIH Fluorescence Microscopy with 1:1 Residual Error Heatmap & Turbo Colorbar](docs/preview_rgbd.png)

## Why ZoomGrid?

Making **qualitative comparison figures with synchronized zoom-in boxes** for computer vision, medical imaging, remote sensing, or RGB-D papers usually traps researchers between two painful extremes:

| Dimension | PowerPoint / Illustrator | Python / Matplotlib Scripts | Desktop Tools (e.g. MulimgViewer) | **ZoomGrid** |
| :--- | :--- | :--- | :--- | :--- |
| **Setup Friction** | Heavy app, manual alignment | Write & debug coordinate boilerplate | Local runtime / packaging install | **Zero install — opens in any browser** |
| **Unpublished Data Privacy** | Local | Local | Local | **100% client-side, zero cloud upload** |
| **Synced Multi-ROI Zoom** | Tedious manual cropping | Blind coordinate tweaking | Supported | **Visual 4-corner aspect-locked drag + Live Pixel Dock** |
| **Pixel Sharpness (SR / Depth)** | Easily blurred on resize | Manual interpolation flags | Supported | **1-click Nearest-Neighbor pixel-crisp toggle** |
| **PSNR/SSIM & Residual Maps** | None | Separate Python script | None | **Auto RGB / Y-channel PSNR & SSIM + 1:1 Error Heatmap + Colorbar** |
| **Publication Output** | Manual mm conversion | Tedious font/margin sizing | Mostly raster | **CVPR / IEEE / Nature mm presets + Hybrid Vector PDF + LaTeX** |
| **Rebuttal Updates** | Rebuild from scratch | Re-run & tweak code | Reconfigure manually | **Portable `.zoomgrid.json` — add a new baseline in 10s** |

## Key Features

- **Synchronized Multi-ROI Zoom + Live Pixel Magnifier Dock**: Drag or aspect-lock resize up to 2 colored ROI boxes on any method; every column in the row updates at the exact same normalized coordinates, while a bottom Detail Magnifier shows crisp zoomed patches side-by-side without losing global layout context.
- **Zero-Distortion & Nearest-Neighbor Mode**: Aspect-ratio locking ensures magnified insets are never stretched; toggle **Nearest-Neighbor** to inspect sharp raw pixel grids for super-resolution, denoising, segmentation, and depth estimation.
- **3 Publication Layouts & Venue Width Presets**: Built-in millimeter column widths and typography for **CVPR / ICCV** (`175 mm` / `83 mm`), **IEEE TPAMI** (`181.6 mm` / `88.9 mm`), and **Nature / Science** (`180 mm` / `89 mm`), with **Bottom Split**, **Right Stack**, and **Corner Inset** (with dashed vector connectors).
- **Local Quantitative Metrics & 1:1 Error Heatmaps**: Mark any column as `GT` to compute full-resolution **PSNR / SSIM** (RGB or ITU-R BT.601 Y-channel) locally, click any badge to manually override with paper Table 1 values (e.g. `LPIPS`, `RMSE`, `↑/↓`), and append 1:1 `|Pred - GT|` residual heatmaps (`Turbo` / `Viridis` / `Inferno`) with a scaled vector Colorbar.
- **True Hybrid Vector PDF + SVG + 600 DPI PNG + Overleaf LaTeX**: Powered by `pdf-lib` client-side — experimental images remain lossless while ROI boxes, connectors, colorbar ticks, and typography render as crisp vectors ready for `\includegraphics`.
- **Researcher-Grade Ergonomics**: 40-step Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), IndexedDB draft auto-save, same-row drag-to-swap images, `Ctrl+V` clipboard image paste, Fit Page / Fit Width modes, Light & Dark Studio themes, and portable `.zoomgrid.json` files for painless Rebuttal updates.

## Privacy Guarantee

**Your unpublished manuscript figures never leave your machine.**
All image decoding, pixel cropping, PSNR/SSIM computation, colormap rendering, and PDF/SVG assembly execute 100% locally in your browser using HTML5 Canvas and `pdf-lib`. You can verify zero outgoing image requests in DevTools Network tab (and even disconnect from the internet once loaded).

## Local Development & Self-Hosting

```bash
git clone https://github.com/yjh070311/zoomgrid.git
cd zoomgrid
npm install
npm run dev
```

Zero backend required — deploy the static `dist/` build to **GitHub Pages**, **Cloudflare Pages**, or **Vercel** for free.

## Citation

If ZoomGrid saves you time preparing paper figures, feel free to star the repo or cite it in acknowledgments:

```bibtex
@software{zoomgrid2026,
  author = {yjh070311},
  title  = {ZoomGrid: Browser-Local Scientific Qualitative Comparison and Synchronized Zoom-in Inset Studio},
  year   = {2026},
  url    = {https://github.com/yjh070311/zoomgrid}
}
```

## License

[MIT](LICENSE)
