import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont } from 'pdf-lib';
import {
  JOURNAL_PRESETS,
  type ColormapName,
  type CornerPosition,
  type FigureSettings,
  type MethodColumn,
  type ProjectData,
  type SampleRow,
} from '../types';
import {
  extractRoiPatchDataUrl,
  getErrorMaxValue,
  loadImage,
  sampleColormap,
} from './imageMetrics';
import {
  MM_TO_PT,
  computeFigureLayout,
  type ComputedFigureLayout,
  type RectMm,
} from './layoutEngine';

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(expanded, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function isWinAnsiSafe(text: string): boolean {
  // Printable ASCII + basic Latin-1 subset supported by PDF StandardFonts
  return /^[\x20-\x7E\u00A0-\u00FF]*$/.test(text);
}

function canEncodeWithPdfFont(font: PDFFont, text: string): boolean {
  if (!isWinAnsiSafe(text)) return false;
  try {
    font.widthOfTextAtSize(text, 10);
    return true;
  } catch {
    return false;
  }
}

async function dataUrlToPngBytes(dataUrl: string): Promise<Uint8Array> {
  if (dataUrl.startsWith('data:image/png;base64,')) {
    const base64 = dataUrl.slice('data:image/png;base64,'.length);
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  const img = await loadImage(dataUrl);
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.naturalWidth || img.width);
  c.height = Math.max(1, img.naturalHeight || img.height);
  c.getContext('2d')!.drawImage(img, 0, 0);
  const pngUrl = c.toDataURL('image/png');
  c.width = 0;
  c.height = 0;
  return dataUrlToPngBytes(pngUrl);
}

/** Render non-WinAnsi (e.g. CJK or Unicode symbols) text to a crisp high-DPI transparent PNG for PDF fallback */
async function renderTextToPngBytes(
  text: string,
  fontCss: string,
  fontSizePt: number,
  colorHex: string,
  rotate90CCW = false,
  bold = false
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number }> {
  const scale = 6; // ~432 DPI crisp text
  const fontSizePx = fontSizePt * scale;
  const fontDecl = `${bold ? 'bold ' : ''}${fontSizePx}px ${fontCss}`;
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = fontDecl;
  const metrics = mctx.measureText(text);
  const pad = Math.ceil(fontSizePx * 0.22);
  const wPx = Math.max(2, Math.ceil(metrics.width + pad * 2));
  const hPx = Math.max(2, Math.ceil(fontSizePx * 1.38 + pad));

  const c = document.createElement('canvas');
  if (rotate90CCW) {
    c.width = hPx;
    c.height = wPx;
  } else {
    c.width = wPx;
    c.height = hPx;
  }
  const ctx = c.getContext('2d')!;
  ctx.font = fontDecl;
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (rotate90CCW) {
    ctx.translate(hPx / 2, wPx / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(text, 0, 0);
  } else {
    ctx.fillText(text, wPx / 2, hPx / 2);
  }

  const widthPt = c.width / scale;
  const heightPt = c.height / scale;
  const bytes = await dataUrlToPngBytes(c.toDataURL('image/png'));
  c.width = 0;
  c.height = 0;
  measureCanvas.width = 0;
  measureCanvas.height = 0;
  return { bytes, widthPt, heightPt };
}

/** Generate a smooth 256px horizontal gradient strip PNG for PDF colorbar embedding */
async function renderColorbarStripPngBytes(colormap: ColormapName): Promise<Uint8Array> {
  const w = 256;
  const h = 16;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const imgData = ctx.createImageData(w, h);
  for (let x = 0; x < w; x++) {
    const [r, g, b] = sampleColormap(colormap, x / (w - 1));
    for (let y = 0; y < h; y++) {
      const o = (y * w + x) * 4;
      imgData.data[o] = r;
      imgData.data[o + 1] = g;
      imgData.data[o + 2] = b;
      imgData.data[o + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  const bytes = await dataUrlToPngBytes(c.toDataURL('image/png'));
  c.width = 0;
  c.height = 0;
  return bytes;
}

interface ColorbarGeometryMm {
  barX: number;
  barY: number;
  barW: number;
  barH: number;
  titleText: string;
  titleCenterX: number;
  titleBaselineY: number;
  titleSizeMm: number;
  tickTopY: number;
  tickBotY: number;
  tickBaselineY: number;
  tickSizeMm: number;
  ticks: Array<{ label: string; xMm: number; align: 'left' | 'center' | 'right' }>;
}

/** Shared physical mm geometry for the GT Colorbar legend across PDF, SVG, and PNG */
function computeColorbarGeometryMm(
  rect: RectMm,
  fontSizeMm: number,
  errorMaxValue: number
): ColorbarGeometryMm {
  const padX = Math.max(1.4, rect.w * 0.1);
  const barX = rect.x + padX;
  const barW = Math.max(2, rect.w - padX * 2);

  const titleSizeMm = Math.max(1.75, Math.min(fontSizeMm * 0.8, rect.h * 0.16, barW * 0.14));
  const tickSizeMm = Math.max(1.55, Math.min(fontSizeMm * 0.7, rect.h * 0.14, barW * 0.12));
  const barH = Math.max(2.0, Math.min(rect.h * 0.22, 4.8));
  const titleGap = Math.max(0.8, Math.min(rect.h * 0.08, 2.0));
  const tickLen = Math.max(0.65, Math.min(barH * 0.3, 1.4));
  const tickGap = Math.max(0.45, Math.min(rect.h * 0.05, 1.1));

  const stackH = titleSizeMm + titleGap + barH + tickLen + tickGap + tickSizeMm;
  const stackTop = rect.y + Math.max(0.6, (rect.h - stackH) / 2);

  const titleBaselineY = stackTop + titleSizeMm * 0.85;
  const barY = stackTop + titleSizeMm + titleGap;
  const tickTopY = barY + barH;
  const tickBotY = tickTopY + tickLen;
  const tickBaselineY = tickBotY + tickGap + tickSizeMm * 0.85;

  const maxNorm = errorMaxValue / 255;
  const midNorm = maxNorm / 2;

  return {
    barX,
    barY,
    barW,
    barH,
    titleText: '|Pred - GT|',
    titleCenterX: barX + barW / 2,
    titleBaselineY,
    titleSizeMm,
    tickTopY,
    tickBotY,
    tickBaselineY,
    tickSizeMm,
    ticks: [
      { label: '0', xMm: barX, align: 'left' },
      { label: midNorm.toFixed(2), xMm: barX + barW / 2, align: 'center' },
      { label: maxNorm.toFixed(2), xMm: barX + barW, align: 'right' },
    ],
  };
}

function resolveRowErrorMax(
  layout: ComputedFigureLayout,
  rowId: string,
  errorGain: number
): number {
  for (const c of layout.cells) {
    if (c.rowId === rowId && c.image?.errorMaxValue !== undefined) {
      return c.image.errorMaxValue;
    }
  }
  return getErrorMaxValue(errorGain);
}

function placeCornerBoxTopDown(
  container: { x: number; y: number; w: number; h: number },
  boxW: number,
  boxH: number,
  margin: number,
  pos: CornerPosition
): { x: number; y: number } {
  const x =
    pos === 'tr' || pos === 'br'
      ? container.x + container.w - boxW - margin
      : container.x + margin;
  const y =
    pos === 'bl' || pos === 'br'
      ? container.y + container.h - boxH - margin
      : container.y + margin;
  return { x, y };
}

function placeCornerBoxPdf(
  mainX: number,
  mainY: number,
  mainW: number,
  mainH: number,
  boxW: number,
  boxH: number,
  margin: number,
  pos: CornerPosition
): { x: number; y: number } {
  const x =
    pos === 'tr' || pos === 'br' ? mainX + mainW - boxW - margin : mainX + margin;
  const y =
    pos === 'bl' || pos === 'br' ? mainY + margin : mainY + mainH - boxH - margin;
  return { x, y };
}

/** Measure rendered text width in mm using an offscreen canvas (accurate for Latin, symbols & CJK) */
function measureTextWidthMm(
  text: string,
  fontSizeMm: number,
  fontCss: string,
  bold = false
): number {
  try {
    const refPx = 48;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.font = `${bold ? 'bold ' : ''}${refPx}px ${fontCss}`;
      const w = ctx.measureText(text).width;
      c.width = 0;
      c.height = 0;
      return (w / refPx) * fontSizeMm;
    }
  } catch {
    // Fallback heuristic if canvas unavailable
  }
  let units = 0;
  for (const ch of text) {
    units += ch.charCodeAt(0) > 255 ? 1.05 : 0.56;
  }
  return units * fontSizeMm;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Export true Hybrid Vector PDF (lossless PNG imagery + crisp vector ROI boxes, connectors & StandardFonts).
 * Directly ready for Overleaf \includegraphics{figure.pdf}.
 */
export async function exportVectorPdf(
  columns: MethodColumn[],
  rows: SampleRow[],
  settings: FigureSettings
): Promise<void> {
  const layout = computeFigureLayout(columns, rows, settings);
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('ZoomGrid Qualitative Comparison Figure');
  pdfDoc.setCreator('ZoomGrid (100% Browser-Local)');

  const pageW = layout.totalWidthMm * MM_TO_PT;
  const pageH = layout.totalHeightMm * MM_TO_PT;
  const page = pdfDoc.addPage([pageW, pageH]);

  const [bgR, bgG, bgB] = hexToRgb01(settings.backgroundColor);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageW,
    height: pageH,
    color: rgb(bgR, bgG, bgB),
  });

  const stdFont = await pdfDoc.embedFont(
    settings.fontFamily === 'times' ? StandardFonts.TimesRoman : StandardFonts.Helvetica
  );
  const stdFontBold = await pdfDoc.embedFont(
    settings.fontFamily === 'times' ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
  );
  const fontCss =
    settings.fontFamily === 'times'
      ? '"Times New Roman", Times, serif'
      : 'Helvetica, Arial, sans-serif';

  const toPdfY = (yMm: number, hMm: number) => pageH - (yMm + hMm) * MM_TO_PT;
  const pxPerMm = settings.exportDpi / 25.4;
  const fontSizeMm = settings.fontSizePt / MM_TO_PT;

  // Embed colorbar gradient strip once if any GT cell displays an error-map legend
  const needsColorbar = layout.cells.some((c) => c.errorMapRectMm && c.isGroundTruth);
  const colorbarPdfImg = needsColorbar
    ? await pdfDoc.embedPng(await renderColorbarStripPngBytes(settings.colormap))
    : null;

  // Draw cells
  for (const cell of layout.cells) {
    const mainX = cell.mainImageRectMm.x * MM_TO_PT;
    const mainY = toPdfY(cell.mainImageRectMm.y, cell.mainImageRectMm.h);
    const mainW = cell.mainImageRectMm.w * MM_TO_PT;
    const mainH = cell.mainImageRectMm.h * MM_TO_PT;

    if (cell.image) {
      const pngBytes = await dataUrlToPngBytes(cell.image.dataUrl);
      const pdfImg = await pdfDoc.embedPng(pngBytes);
      page.drawImage(pdfImg, { x: mainX, y: mainY, width: mainW, height: mainH });

      // Vector ROI overlays on main image
      for (const ins of cell.insets) {
        const [r, g, b] = hexToRgb01(ins.roi.color);
        page.drawRectangle({
          x: ins.roiRectMm.x * MM_TO_PT,
          y: toPdfY(ins.roiRectMm.y, ins.roiRectMm.h),
          width: ins.roiRectMm.w * MM_TO_PT,
          height: ins.roiRectMm.h * MM_TO_PT,
          borderColor: rgb(r, g, b),
          borderWidth: settings.boxLineWidthPt,
        });

        // Optional vector connector lines (for corner inset)
        for (const line of ins.connectorLines) {
          page.drawLine({
            start: { x: line.x1 * MM_TO_PT, y: pageH - line.y1 * MM_TO_PT },
            end: { x: line.x2 * MM_TO_PT, y: pageH - line.y2 * MM_TO_PT },
            color: rgb(r, g, b),
            thickness: Math.max(0.75, settings.boxLineWidthPt * 0.7),
            dashArray: [2.5, 2],
          });
        }
      }

      // Draw zoomed inset patches + crisp vector border
      for (const ins of cell.insets) {
        const targetW = Math.round(ins.insetRectMm.w * pxPerMm);
        const targetH = Math.round(ins.insetRectMm.h * pxPerMm);
        const patchUrl = await extractRoiPatchDataUrl(
          cell.image.dataUrl,
          ins.roi,
          targetW,
          targetH,
          settings.pixelated
        );
        const patchImg = await pdfDoc.embedPng(await dataUrlToPngBytes(patchUrl));
        const ix = ins.insetRectMm.x * MM_TO_PT;
        const iy = toPdfY(ins.insetRectMm.y, ins.insetRectMm.h);
        const iw = ins.insetRectMm.w * MM_TO_PT;
        const ih = ins.insetRectMm.h * MM_TO_PT;

        page.drawImage(patchImg, { x: ix, y: iy, width: iw, height: ih });
        const [r, g, b] = hexToRgb01(ins.roi.color);
        page.drawRectangle({
          x: ix,
          y: iy,
          width: iw,
          height: ih,
          borderColor: rgb(r, g, b),
          borderWidth: settings.boxLineWidthPt,
        });
      }

      // Optional metrics badge at configured corner (WinAnsi vector or high-DPI PNG fallback for CJK/Unicode)
      if (cell.metricsText) {
        const badgeSize = Math.max(6.2, settings.fontSizePt * 0.72);
        const padX = 2.6;
        const padY = 1.6;
        const marginPt = 0.7 * MM_TO_PT;

        if (canEncodeWithPdfFont(stdFontBold, cell.metricsText)) {
          const textW = stdFontBold.widthOfTextAtSize(cell.metricsText, badgeSize);
          const boxW = textW + padX * 2;
          const boxH = badgeSize + padY * 2;
          const { x: bx, y: by } = placeCornerBoxPdf(
            mainX,
            mainY,
            mainW,
            mainH,
            boxW,
            boxH,
            marginPt,
            cell.metricsPosition
          );
          page.drawRectangle({
            x: bx,
            y: by,
            width: boxW,
            height: boxH,
            color: rgb(0.06, 0.09, 0.16),
            opacity: 0.78,
          });
          page.drawText(cell.metricsText, {
            x: bx + padX,
            y: by + padY + 0.8,
            size: badgeSize,
            font: stdFontBold,
            color: rgb(1, 1, 1),
          });
        } else {
          const rendered = await renderTextToPngBytes(
            cell.metricsText,
            fontCss,
            badgeSize,
            '#ffffff',
            false,
            true
          );
          const png = await pdfDoc.embedPng(rendered.bytes);
          const boxW = rendered.widthPt + padX;
          const boxH = Math.max(badgeSize + padY * 2, rendered.heightPt);
          const { x: bx, y: by } = placeCornerBoxPdf(
            mainX,
            mainY,
            mainW,
            mainH,
            boxW,
            boxH,
            marginPt,
            cell.metricsPosition
          );
          page.drawRectangle({
            x: bx,
            y: by,
            width: boxW,
            height: boxH,
            color: rgb(0.06, 0.09, 0.16),
            opacity: 0.78,
          });
          page.drawImage(png, {
            x: bx + (boxW - rendered.widthPt) / 2,
            y: by + (boxH - rendered.heightPt) / 2,
            width: rendered.widthPt,
            height: rendered.heightPt,
          });
        }
      }
    } else {
      // Empty placeholder box
      page.drawRectangle({
        x: mainX,
        y: mainY,
        width: mainW,
        height: mainH,
        color: rgb(0.94, 0.95, 0.97),
        borderColor: rgb(0.8, 0.82, 0.86),
        borderWidth: 0.5,
      });
    }

    // Optional Error Residual Heatmap Strip / GT Colorbar Legend
    if (cell.errorMapRectMm) {
      const er = cell.errorMapRectMm;
      const ex = er.x * MM_TO_PT;
      const ey = toPdfY(er.y, er.h);
      const ew = er.w * MM_TO_PT;
      const eh = er.h * MM_TO_PT;

      if (cell.image?.errorMapDataUrl && !cell.isGroundTruth) {
        const errImg = await pdfDoc.embedPng(await dataUrlToPngBytes(cell.image.errorMapDataUrl));
        page.drawImage(errImg, { x: ex, y: ey, width: ew, height: eh });
        page.drawRectangle({
          x: ex,
          y: ey,
          width: ew,
          height: eh,
          borderColor: rgb(0.28, 0.33, 0.41),
          borderWidth: 0.5,
        });
      } else if (cell.isGroundTruth && colorbarPdfImg) {
        // Publication-grade scientific Colorbar legend in GT error-map slot
        const errorMax = resolveRowErrorMax(layout, cell.rowId, settings.errorGain);
        const cb = computeColorbarGeometryMm(er, fontSizeMm, errorMax);

        page.drawRectangle({
          x: ex,
          y: ey,
          width: ew,
          height: eh,
          color: rgb(0.973, 0.98, 0.988),
          borderColor: rgb(0.796, 0.835, 0.882),
          borderWidth: 0.5,
        });

        // Title above bar
        const titlePt = cb.titleSizeMm * MM_TO_PT;
        const titleW = stdFontBold.widthOfTextAtSize(cb.titleText, titlePt);
        page.drawText(cb.titleText, {
          x: cb.titleCenterX * MM_TO_PT - titleW / 2,
          y: pageH - cb.titleBaselineY * MM_TO_PT,
          size: titlePt,
          font: stdFontBold,
          color: rgb(0.118, 0.161, 0.231),
        });

        // Gradient bar + crisp border
        const bxPt = cb.barX * MM_TO_PT;
        const byPt = toPdfY(cb.barY, cb.barH);
        const bwPt = cb.barW * MM_TO_PT;
        const bhPt = cb.barH * MM_TO_PT;
        page.drawImage(colorbarPdfImg, { x: bxPt, y: byPt, width: bwPt, height: bhPt });
        page.drawRectangle({
          x: bxPt,
          y: byPt,
          width: bwPt,
          height: bhPt,
          borderColor: rgb(0.2, 0.255, 0.333),
          borderWidth: 0.45,
        });

        // Tick marks & numeric tick labels
        const tickPt = cb.tickSizeMm * MM_TO_PT;
        for (const tick of cb.ticks) {
          const txPt = tick.xMm * MM_TO_PT;
          page.drawLine({
            start: { x: txPt, y: pageH - cb.tickTopY * MM_TO_PT },
            end: { x: txPt, y: pageH - cb.tickBotY * MM_TO_PT },
            color: rgb(0.2, 0.255, 0.333),
            thickness: 0.45,
          });
          const tw = stdFont.widthOfTextAtSize(tick.label, tickPt);
          const lx =
            tick.align === 'left'
              ? txPt
              : tick.align === 'right'
                ? txPt - tw
                : txPt - tw / 2;
          page.drawText(tick.label, {
            x: lx,
            y: pageH - cb.tickBaselineY * MM_TO_PT,
            size: tickPt,
            font: stdFont,
            color: rgb(0.2, 0.255, 0.333),
          });
        }
      }
    }
  }

  // Column labels (true vector font for WinAnsi, crisp high-DPI fallback for CJK/Unicode)
  for (const label of layout.columnLabels) {
    if (canEncodeWithPdfFont(stdFont, label.text)) {
      const tw = stdFont.widthOfTextAtSize(label.text, settings.fontSizePt);
      page.drawText(label.text, {
        x: label.centerXMm * MM_TO_PT - tw / 2,
        y: pageH - label.baselineYMm * MM_TO_PT,
        size: settings.fontSizePt,
        font: stdFont,
        color: rgb(0.08, 0.08, 0.1),
      });
    } else {
      const rendered = await renderTextToPngBytes(
        label.text,
        fontCss,
        settings.fontSizePt,
        '#14141a'
      );
      const png = await pdfDoc.embedPng(rendered.bytes);
      page.drawImage(png, {
        x: label.centerXMm * MM_TO_PT - rendered.widthPt / 2,
        y: pageH - label.baselineYMm * MM_TO_PT - rendered.heightPt * 0.26,
        width: rendered.widthPt,
        height: rendered.heightPt,
      });
    }
  }

  // Row side labels (rotated 90° CCW)
  for (const rLabel of layout.rowLabels) {
    if (canEncodeWithPdfFont(stdFont, rLabel.text)) {
      const tw = stdFont.widthOfTextAtSize(rLabel.text, settings.fontSizePt);
      page.drawText(rLabel.text, {
        x: rLabel.centerXMm * MM_TO_PT + settings.fontSizePt * 0.35,
        y: pageH - rLabel.centerYMm * MM_TO_PT - tw / 2,
        size: settings.fontSizePt,
        font: stdFont,
        color: rgb(0.08, 0.08, 0.1),
        rotate: degrees(90),
      });
    } else {
      const rendered = await renderTextToPngBytes(
        rLabel.text,
        fontCss,
        settings.fontSizePt,
        '#14141a',
        true
      );
      const png = await pdfDoc.embedPng(rendered.bytes);
      page.drawImage(png, {
        x: rLabel.centerXMm * MM_TO_PT - rendered.widthPt / 2,
        y: pageH - rLabel.centerYMm * MM_TO_PT - rendered.heightPt / 2,
        width: rendered.widthPt,
        height: rendered.heightPt,
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  triggerDownload(blob, `zoomgrid-${settings.presetId}.pdf`);
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Export standalone Vector SVG with physical millimeter dimensions (opens at exact print scale in Illustrator/Inkscape).
 */
export async function exportVectorSvg(
  columns: MethodColumn[],
  rows: SampleRow[],
  settings: FigureSettings
): Promise<void> {
  const layout = computeFigureLayout(columns, rows, settings);
  const pxPerMm = settings.exportDpi / 25.4;
  const strokeMm = settings.boxLineWidthPt / MM_TO_PT;
  const fontSizeMm = settings.fontSizePt / MM_TO_PT;
  const fontCss =
    settings.fontFamily === 'times'
      ? 'Times New Roman, Times, serif'
      : 'Helvetica, Arial, sans-serif';
  const fontCssAttr = escapeXml(fontCss);

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.totalWidthMm.toFixed(2)}mm" height="${layout.totalHeightMm.toFixed(2)}mm" viewBox="0 0 ${layout.totalWidthMm.toFixed(2)} ${layout.totalHeightMm.toFixed(2)}">`
  );

  // Emit smooth vector colormap gradient if GT colorbar is present
  const needsColorbar = layout.cells.some((c) => c.errorMapRectMm && c.isGroundTruth);
  if (needsColorbar) {
    const stopCount = 16;
    const stops: string[] = [];
    for (let i = 0; i <= stopCount; i++) {
      const t = i / stopCount;
      const [r, g, b] = sampleColormap(settings.colormap, t);
      stops.push(
        `      <stop offset="${(t * 100).toFixed(2)}%" stop-color="rgb(${r},${g},${b})" />`
      );
    }
    parts.push(
      `  <defs>\n    <linearGradient id="zoomgrid-cbar-grad" x1="0%" y1="0%" x2="100%" y2="0%">\n${stops.join('\n')}\n    </linearGradient>\n  </defs>`
    );
  }

  parts.push(
    `<rect x="0" y="0" width="${layout.totalWidthMm.toFixed(2)}" height="${layout.totalHeightMm.toFixed(2)}" fill="${escapeXml(settings.backgroundColor)}" />`
  );

  for (const cell of layout.cells) {
    const m = cell.mainImageRectMm;
    if (cell.image) {
      parts.push(
        `<image href="${cell.image.dataUrl}" x="${m.x.toFixed(3)}" y="${m.y.toFixed(3)}" width="${m.w.toFixed(3)}" height="${m.h.toFixed(3)}" preserveAspectRatio="none" />`
      );

      for (const ins of cell.insets) {
        const r = ins.roiRectMm;
        const colorAttr = escapeXml(ins.roi.color);
        parts.push(
          `<rect x="${r.x.toFixed(3)}" y="${r.y.toFixed(3)}" width="${r.w.toFixed(3)}" height="${r.h.toFixed(3)}" fill="none" stroke="${colorAttr}" stroke-width="${strokeMm.toFixed(3)}" />`
        );
        for (const line of ins.connectorLines) {
          parts.push(
            `<line x1="${line.x1.toFixed(3)}" y1="${line.y1.toFixed(3)}" x2="${line.x2.toFixed(3)}" y2="${line.y2.toFixed(3)}" stroke="${colorAttr}" stroke-width="${(strokeMm * 0.7).toFixed(3)}" stroke-dasharray="0.9,0.7" />`
          );
        }
      }

      for (const ins of cell.insets) {
        const patchUrl = await extractRoiPatchDataUrl(
          cell.image.dataUrl,
          ins.roi,
          Math.round(ins.insetRectMm.w * pxPerMm),
          Math.round(ins.insetRectMm.h * pxPerMm),
          settings.pixelated
        );
        const ir = ins.insetRectMm;
        const colorAttr = escapeXml(ins.roi.color);
        parts.push(
          `<image href="${patchUrl}" x="${ir.x.toFixed(3)}" y="${ir.y.toFixed(3)}" width="${ir.w.toFixed(3)}" height="${ir.h.toFixed(3)}" preserveAspectRatio="none" style="image-rendering:${settings.pixelated ? 'pixelated' : 'auto'}" />`
        );
        parts.push(
          `<rect x="${ir.x.toFixed(3)}" y="${ir.y.toFixed(3)}" width="${ir.w.toFixed(3)}" height="${ir.h.toFixed(3)}" fill="none" stroke="${colorAttr}" stroke-width="${strokeMm.toFixed(3)}" />`
        );
      }

      if (cell.metricsText) {
        const bFont = Math.max(2.1, fontSizeMm * 0.72);
        const padX = bFont * 0.45;
        const padY = bFont * 0.25;
        const textW = measureTextWidthMm(cell.metricsText, bFont, fontCss, true);
        const boxW = textW + padX * 2;
        const boxH = bFont + padY * 2;
        const { x: bx, y: by } = placeCornerBoxTopDown(
          m,
          boxW,
          boxH,
          0.7,
          cell.metricsPosition
        );
        parts.push(
          `<rect x="${bx.toFixed(3)}" y="${by.toFixed(3)}" width="${boxW.toFixed(3)}" height="${boxH.toFixed(3)}" fill="#0f172a" fill-opacity="0.78" rx="0.4" />`
        );
        parts.push(
          `<text x="${(bx + padX).toFixed(3)}" y="${(by + padY + bFont * 0.84).toFixed(3)}" font-family="${fontCssAttr}" font-weight="bold" font-size="${bFont.toFixed(3)}" fill="#ffffff">${escapeXml(cell.metricsText)}</text>`
        );
      }
    } else {
      // Consistent empty placeholder box
      parts.push(
        `<rect x="${m.x.toFixed(3)}" y="${m.y.toFixed(3)}" width="${m.w.toFixed(3)}" height="${m.h.toFixed(3)}" fill="#f0f2f7" stroke="#ccd1db" stroke-width="0.18" />`
      );
    }

    // Error Residual Heatmap Strip / GT Colorbar Legend
    if (cell.errorMapRectMm) {
      const er = cell.errorMapRectMm;
      if (cell.image?.errorMapDataUrl && !cell.isGroundTruth) {
        parts.push(
          `<image href="${cell.image.errorMapDataUrl}" x="${er.x.toFixed(3)}" y="${er.y.toFixed(3)}" width="${er.w.toFixed(3)}" height="${er.h.toFixed(3)}" preserveAspectRatio="none" />`
        );
        parts.push(
          `<rect x="${er.x.toFixed(3)}" y="${er.y.toFixed(3)}" width="${er.w.toFixed(3)}" height="${er.h.toFixed(3)}" fill="none" stroke="#475569" stroke-width="0.18" />`
        );
      } else if (cell.isGroundTruth) {
        const errorMax = resolveRowErrorMax(layout, cell.rowId, settings.errorGain);
        const cb = computeColorbarGeometryMm(er, fontSizeMm, errorMax);

        parts.push(
          `<rect x="${er.x.toFixed(3)}" y="${er.y.toFixed(3)}" width="${er.w.toFixed(3)}" height="${er.h.toFixed(3)}" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.18" />`
        );
        parts.push(
          `<text x="${cb.titleCenterX.toFixed(3)}" y="${cb.titleBaselineY.toFixed(3)}" text-anchor="middle" font-family="${fontCssAttr}" font-weight="bold" font-size="${cb.titleSizeMm.toFixed(3)}" fill="#1e293b">${escapeXml(cb.titleText)}</text>`
        );
        parts.push(
          `<rect x="${cb.barX.toFixed(3)}" y="${cb.barY.toFixed(3)}" width="${cb.barW.toFixed(3)}" height="${cb.barH.toFixed(3)}" fill="url(#zoomgrid-cbar-grad)" stroke="#334155" stroke-width="0.16" />`
        );
        for (const tick of cb.ticks) {
          const anchor =
            tick.align === 'left' ? 'start' : tick.align === 'right' ? 'end' : 'middle';
          parts.push(
            `<line x1="${tick.xMm.toFixed(3)}" y1="${cb.tickTopY.toFixed(3)}" x2="${tick.xMm.toFixed(3)}" y2="${cb.tickBotY.toFixed(3)}" stroke="#334155" stroke-width="0.16" />`
          );
          parts.push(
            `<text x="${tick.xMm.toFixed(3)}" y="${cb.tickBaselineY.toFixed(3)}" text-anchor="${anchor}" font-family="${fontCssAttr}" font-size="${cb.tickSizeMm.toFixed(3)}" fill="#334155">${escapeXml(tick.label)}</text>`
          );
        }
      }
    }
  }

  for (const label of layout.columnLabels) {
    parts.push(
      `<text x="${label.centerXMm.toFixed(3)}" y="${label.baselineYMm.toFixed(3)}" text-anchor="middle" font-family="${fontCssAttr}" font-size="${fontSizeMm.toFixed(3)}" fill="#14141a">${escapeXml(label.text)}</text>`
    );
  }

  for (const rLabel of layout.rowLabels) {
    parts.push(
      `<text x="${rLabel.centerXMm.toFixed(3)}" y="${rLabel.centerYMm.toFixed(3)}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${rLabel.centerXMm.toFixed(3)} ${rLabel.centerYMm.toFixed(3)})" font-family="${fontCssAttr}" font-size="${fontSizeMm.toFixed(3)}" fill="#14141a">${escapeXml(rLabel.text)}</text>`
    );
  }

  parts.push('</svg>');
  const blob = new Blob([parts.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `zoomgrid-${settings.presetId}.svg`);
}

/**
 * Export exact 300 DPI or 600 DPI PNG raster image locally via HTML5 Canvas.
 */
export async function exportHighDpiPng(
  columns: MethodColumn[],
  rows: SampleRow[],
  settings: FigureSettings
): Promise<void> {
  const layout = computeFigureLayout(columns, rows, settings);
  const pxPerMm = settings.exportDpi / 25.4;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(layout.totalWidthMm * pxPerMm));
  canvas.height = Math.max(1, Math.round(layout.totalHeightMm * pxPerMm));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error('Failed to initialize 2D canvas context for PNG export.');
  }

  try {
    ctx.fillStyle = settings.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const strokePx = (settings.boxLineWidthPt / MM_TO_PT) * pxPerMm;
    const fontSizeMm = settings.fontSizePt / MM_TO_PT;
    const fontSizePx = fontSizeMm * pxPerMm;
    const fontCss =
      settings.fontFamily === 'times'
        ? '"Times New Roman", Times, serif'
        : 'Helvetica, Arial, sans-serif';

    for (const cell of layout.cells) {
      const m = cell.mainImageRectMm;
      const mx = m.x * pxPerMm;
      const my = m.y * pxPerMm;
      const mw = m.w * pxPerMm;
      const mh = m.h * pxPerMm;

      if (cell.image) {
        const img = await loadImage(cell.image.dataUrl);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, mx, my, mw, mh);

        for (const ins of cell.insets) {
          const r = ins.roiRectMm;
          ctx.strokeStyle = ins.roi.color;
          ctx.lineWidth = strokePx;
          ctx.strokeRect(r.x * pxPerMm, r.y * pxPerMm, r.w * pxPerMm, r.h * pxPerMm);

          if (ins.connectorLines.length > 0) {
            ctx.save();
            ctx.setLineDash([strokePx * 2, strokePx * 1.5]);
            ctx.lineWidth = Math.max(1, strokePx * 0.7);
            for (const line of ins.connectorLines) {
              ctx.beginPath();
              ctx.moveTo(line.x1 * pxPerMm, line.y1 * pxPerMm);
              ctx.lineTo(line.x2 * pxPerMm, line.y2 * pxPerMm);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        const natW = Math.max(1, img.naturalWidth || img.width);
        const natH = Math.max(1, img.naturalHeight || img.height);

        for (const ins of cell.insets) {
          const ir = ins.insetRectMm;
          const sw = Math.max(1, Math.min(natW, Math.round(ins.roi.w * natW)));
          const sh = Math.max(1, Math.min(natH, Math.round(ins.roi.h * natH)));
          const sx = Math.max(0, Math.min(natW - sw, Math.round(ins.roi.x * natW)));
          const sy = Math.max(0, Math.min(natH - sh, Math.round(ins.roi.y * natH)));

          // Isolate 1:1 crop before scaling to prevent outside-ROI border bleed
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = sw;
          cropCanvas.height = sh;
          const cropCtx = cropCanvas.getContext('2d')!;
          cropCtx.imageSmoothingEnabled = false;
          cropCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

          ctx.imageSmoothingEnabled = !settings.pixelated;
          if (!settings.pixelated) ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(
            cropCanvas,
            0,
            0,
            sw,
            sh,
            ir.x * pxPerMm,
            ir.y * pxPerMm,
            ir.w * pxPerMm,
            ir.h * pxPerMm
          );
          cropCanvas.width = 0;
          cropCanvas.height = 0;

          ctx.strokeStyle = ins.roi.color;
          ctx.lineWidth = strokePx;
          ctx.strokeRect(ir.x * pxPerMm, ir.y * pxPerMm, ir.w * pxPerMm, ir.h * pxPerMm);
        }

        if (cell.metricsText) {
          const bFontPx = Math.max(12, fontSizePx * 0.72);
          ctx.font = `bold ${bFontPx}px ${fontCss}`;
          const tw = ctx.measureText(cell.metricsText).width;
          const padX = bFontPx * 0.45;
          const padY = bFontPx * 0.25;
          const boxW = tw + padX * 2;
          const boxH = bFontPx + padY * 2;
          const { x: bx, y: by } = placeCornerBoxTopDown(
            { x: mx, y: my, w: mw, h: mh },
            boxW,
            boxH,
            pxPerMm * 0.7,
            cell.metricsPosition
          );
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(bx, by, boxW, boxH);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(cell.metricsText, bx + padX, by + padY);
        }
      } else {
        // Consistent empty placeholder box
        ctx.fillStyle = '#f0f2f7';
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = '#ccd1db';
        ctx.lineWidth = Math.max(1, pxPerMm * 0.18);
        ctx.strokeRect(mx, my, mw, mh);
      }

      // Error Residual Heatmap Strip / GT Colorbar Legend
      if (cell.errorMapRectMm) {
        const er = cell.errorMapRectMm;
        const ex = er.x * pxPerMm;
        const ey = er.y * pxPerMm;
        const ew = er.w * pxPerMm;
        const eh = er.h * pxPerMm;

        if (cell.image?.errorMapDataUrl && !cell.isGroundTruth) {
          const eImg = await loadImage(cell.image.errorMapDataUrl);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(eImg, ex, ey, ew, eh);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = Math.max(1, pxPerMm * 0.18);
          ctx.strokeRect(ex, ey, ew, eh);
        } else if (cell.isGroundTruth) {
          const errorMax = resolveRowErrorMax(layout, cell.rowId, settings.errorGain);
          const cb = computeColorbarGeometryMm(er, fontSizeMm, errorMax);

          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(ex, ey, ew, eh);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = Math.max(1, pxPerMm * 0.18);
          ctx.strokeRect(ex, ey, ew, eh);

          // Title
          ctx.fillStyle = '#1e293b';
          ctx.font = `bold ${cb.titleSizeMm * pxPerMm}px ${fontCss}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(cb.titleText, cb.titleCenterX * pxPerMm, cb.titleBaselineY * pxPerMm);

          // Gradient bar
          const bx = cb.barX * pxPerMm;
          const by = cb.barY * pxPerMm;
          const bw = cb.barW * pxPerMm;
          const bh = cb.barH * pxPerMm;
          const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
          const stopCount = 16;
          for (let i = 0; i <= stopCount; i++) {
            const t = i / stopCount;
            const [r, g, b] = sampleColormap(settings.colormap, t);
            grad.addColorStop(t, `rgb(${r},${g},${b})`);
          }
          ctx.fillStyle = grad;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.max(1, pxPerMm * 0.16);
          ctx.strokeRect(bx, by, bw, bh);

          // Tick marks & labels
          ctx.font = `${cb.tickSizeMm * pxPerMm}px ${fontCss}`;
          ctx.fillStyle = '#334155';
          ctx.textBaseline = 'alphabetic';
          for (const tick of cb.ticks) {
            const tx = tick.xMm * pxPerMm;
            ctx.beginPath();
            ctx.moveTo(tx, cb.tickTopY * pxPerMm);
            ctx.lineTo(tx, cb.tickBotY * pxPerMm);
            ctx.stroke();

            ctx.textAlign = tick.align;
            ctx.fillText(tick.label, tx, cb.tickBaselineY * pxPerMm);
          }
        }
      }
    }

    ctx.fillStyle = '#14141a';
    ctx.font = `${fontSizePx}px ${fontCss}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const label of layout.columnLabels) {
      ctx.fillText(label.text, label.centerXMm * pxPerMm, label.baselineYMm * pxPerMm);
    }

    ctx.textBaseline = 'middle';
    for (const rLabel of layout.rowLabels) {
      ctx.save();
      ctx.translate(rLabel.centerXMm * pxPerMm, rLabel.centerYMm * pxPerMm);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(rLabel.text, 0, 0);
      ctx.restore();
    }

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else
          reject(
            new Error(
              'PNG encoding failed (canvas may exceed browser memory/dimension limits; try 300 DPI).'
            )
          );
      }, 'image/png')
    );
    triggerDownload(blob, `zoomgrid-${settings.presetId}-${settings.exportDpi}dpi.png`);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function exportProjectJson(
  columns: MethodColumn[],
  rows: SampleRow[],
  settings: FigureSettings
): void {
  const payload: ProjectData = {
    version: 1,
    savedAt: new Date().toISOString(),
    columns,
    rows,
    settings,
  };
  const json = JSON.stringify(
    payload,
    (key, value) => (key === 'raw16' ? undefined : value),
    2
  );
  const blob = new Blob([json], { type: 'application/json' });
  triggerDownload(blob, `zoomgrid-project-${new Date().toISOString().slice(0, 10)}.zoomgrid.json`);
}

function escapeLatex(s: string): string {
  const map: Record<string, string> = {
    '\\': '\\textbackslash{}',
    '&': '\\&',
    '%': '\\%',
    '$': '\\$',
    '#': '\\#',
    '_': '\\_',
    '{': '\\{',
    '}': '\\}',
    '~': '\\textasciitilde{}',
    '^': '\\textasciicircum{}',
  };
  return s.replace(/[\\&%$#_{}~^]/g, (ch) => map[ch] ?? ch);
}

export function generateLatexSnippet(
  columns: MethodColumn[],
  settings: FigureSettings
): string {
  const preset = JOURNAL_PRESETS.find((p) => p.id === settings.presetId);
  const env = preset?.latexEnv ?? 'figure*';
  const widthSpec = env === 'figure*' ? '\\textwidth' : '\\linewidth';
  const methodList = columns
    .map((c, i) => `(${String.fromCharCode(97 + (i % 26))}) ${escapeLatex(c.label)}`)
    .join(', ');

  return `\\begin{${env}}[t]
  \\centering
  \\includegraphics[width=${widthSpec}]{figures/zoomgrid-${settings.presetId}.pdf}
  \\caption{\\textbf{Qualitative comparison} across ${methodList}. Colored boxes highlight synchronized zoom-in regions for fine-grained visual inspection. Best viewed zoomed in.}
  \\label{fig:qualitative_comparison}
\\end{${env}}`;
}
