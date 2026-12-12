import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  JOURNAL_PRESETS,
  type FigureSettings,
  type MethodColumn,
  type ProjectData,
  type SampleRow,
} from '../types';
import { extractRoiPatchDataUrl, loadImage } from './imageMetrics';
import { MM_TO_PT, computeFigureLayout } from './layoutEngine';

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function isWinAnsiSafe(text: string): boolean {
  // Printable ASCII + basic Latin-1 subset supported by PDF StandardFonts
  return /^[\x20-\x7E\u00A0-\u00FF]*$/.test(text);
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
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  c.getContext('2d')!.drawImage(img, 0, 0);
  const pngUrl = c.toDataURL('image/png');
  return dataUrlToPngBytes(pngUrl);
}

/** Render non-ASCII (e.g. CJK) label to a crisp transparent high-DPI PNG for PDF fallback */
async function renderTextToPngBytes(
  text: string,
  fontCss: string,
  fontSizePt: number,
  colorHex: string,
  rotate90CCW = false
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number }> {
  const scale = 6; // ~432 DPI crisp text
  const fontSizePx = fontSizePt * scale;
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = `${fontSizePx}px ${fontCss}`;
  const metrics = mctx.measureText(text);
  const pad = Math.ceil(fontSizePx * 0.25);
  const wPx = Math.ceil(metrics.width + pad * 2);
  const hPx = Math.ceil(fontSizePx * 1.4 + pad);

  const c = document.createElement('canvas');
  if (rotate90CCW) {
    c.width = hPx;
    c.height = wPx;
  } else {
    c.width = wPx;
    c.height = hPx;
  }
  const ctx = c.getContext('2d')!;
  ctx.font = `${fontSizePx}px ${fontCss}`;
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

  const bytes = await dataUrlToPngBytes(c.toDataURL('image/png'));
  return {
    bytes,
    widthPt: c.width / scale,
    heightPt: c.height / scale,
  };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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

      // Optional metrics badge in top-left of main image
      if (cell.metricsText) {
        const badgeSize = Math.max(6.2, settings.fontSizePt * 0.72);
        const padX = 2.6;
        const padY = 1.6;
        const textW = stdFontBold.widthOfTextAtSize(cell.metricsText, badgeSize);
        const boxW = textW + padX * 2;
        const boxH = badgeSize + padY * 2;
        const bx = mainX + 2;
        const by = mainY + mainH - boxH - 2;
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
      }

      // Optional Error Residual Heatmap Strip
      if (cell.errorMapRectMm && cell.image.errorMapDataUrl) {
        const ex = cell.errorMapRectMm.x * MM_TO_PT;
        const ey = toPdfY(cell.errorMapRectMm.y, cell.errorMapRectMm.h);
        const ew = cell.errorMapRectMm.w * MM_TO_PT;
        const eh = cell.errorMapRectMm.h * MM_TO_PT;
        const errImg = await pdfDoc.embedPng(await dataUrlToPngBytes(cell.image.errorMapDataUrl));
        page.drawImage(errImg, { x: ex, y: ey, width: ew, height: eh });
        page.drawRectangle({
          x: ex,
          y: ey,
          width: ew,
          height: eh,
          borderColor: rgb(0.25, 0.25, 0.25),
          borderWidth: 0.5,
        });
      } else if (cell.errorMapRectMm && cell.isGroundTruth) {
        // Subtle GT Error Reference placeholder
        const ex = cell.errorMapRectMm.x * MM_TO_PT;
        const ey = toPdfY(cell.errorMapRectMm.y, cell.errorMapRectMm.h);
        const ew = cell.errorMapRectMm.w * MM_TO_PT;
        const eh = cell.errorMapRectMm.h * MM_TO_PT;
        page.drawRectangle({
          x: ex,
          y: ey,
          width: ew,
          height: eh,
          color: rgb(0.95, 0.96, 0.98),
          borderColor: rgb(0.75, 0.78, 0.82),
          borderWidth: 0.5,
        });
        const gtLabel = `|Pred - GT| (${settings.errorGain.toFixed(0)}x)`;
        const fs = Math.max(6.5, settings.fontSizePt * 0.75);
        const tw = stdFont.widthOfTextAtSize(gtLabel, fs);
        page.drawText(gtLabel, {
          x: ex + (ew - tw) / 2,
          y: ey + (eh - fs) / 2,
          size: fs,
          font: stdFont,
          color: rgb(0.3, 0.35, 0.42),
        });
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
  }

  // Column labels (true vector font for Latin, crisp high-DPI fallback for CJK)
  for (const label of layout.columnLabels) {
    if (isWinAnsiSafe(label.text)) {
      const tw = stdFont.widthOfTextAtSize(label.text, settings.fontSizePt);
      page.drawText(label.text, {
        x: label.centerXMm * MM_TO_PT - tw / 2,
        y: pageH - label.baselineYMm * MM_TO_PT,
        size: settings.fontSizePt,
        font: stdFont,
        color: rgb(0.08, 0.08, 0.1),
      });
    } else {
      const rendered = await renderTextToPngBytes(label.text, fontCss, settings.fontSizePt, '#14141a');
      const png = await pdfDoc.embedPng(rendered.bytes);
      page.drawImage(png, {
        x: label.centerXMm * MM_TO_PT - rendered.widthPt / 2,
        y: pageH - label.baselineYMm * MM_TO_PT - rendered.heightPt * 0.22,
        width: rendered.widthPt,
        height: rendered.heightPt,
      });
    }
  }

  // Row side labels (rotated 90° CCW)
  for (const rLabel of layout.rowLabels) {
    if (isWinAnsiSafe(rLabel.text)) {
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
    .replace(/"/g, '&quot;');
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

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.totalWidthMm.toFixed(2)}mm" height="${layout.totalHeightMm.toFixed(2)}mm" viewBox="0 0 ${layout.totalWidthMm.toFixed(2)} ${layout.totalHeightMm.toFixed(2)}">`
  );
  parts.push(
    `<rect x="0" y="0" width="${layout.totalWidthMm.toFixed(2)}" height="${layout.totalHeightMm.toFixed(2)}" fill="${settings.backgroundColor}" />`
  );

  for (const cell of layout.cells) {
    const m = cell.mainImageRectMm;
    if (cell.image) {
      parts.push(
        `<image href="${cell.image.dataUrl}" x="${m.x.toFixed(3)}" y="${m.y.toFixed(3)}" width="${m.w.toFixed(3)}" height="${m.h.toFixed(3)}" preserveAspectRatio="none" />`
      );

      for (const ins of cell.insets) {
        const r = ins.roiRectMm;
        parts.push(
          `<rect x="${r.x.toFixed(3)}" y="${r.y.toFixed(3)}" width="${r.w.toFixed(3)}" height="${r.h.toFixed(3)}" fill="none" stroke="${ins.roi.color}" stroke-width="${strokeMm.toFixed(3)}" />`
        );
        for (const line of ins.connectorLines) {
          parts.push(
            `<line x1="${line.x1.toFixed(3)}" y1="${line.y1.toFixed(3)}" x2="${line.x2.toFixed(3)}" y2="${line.y2.toFixed(3)}" stroke="${ins.roi.color}" stroke-width="${(strokeMm * 0.7).toFixed(3)}" stroke-dasharray="0.9,0.7" />`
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
        parts.push(
          `<image href="${patchUrl}" x="${ir.x.toFixed(3)}" y="${ir.y.toFixed(3)}" width="${ir.w.toFixed(3)}" height="${ir.h.toFixed(3)}" preserveAspectRatio="none" style="image-rendering:${settings.pixelated ? 'pixelated' : 'auto'}" />`
        );
        parts.push(
          `<rect x="${ir.x.toFixed(3)}" y="${ir.y.toFixed(3)}" width="${ir.w.toFixed(3)}" height="${ir.h.toFixed(3)}" fill="none" stroke="${ins.roi.color}" stroke-width="${strokeMm.toFixed(3)}" />`
        );
      }

      if (cell.metricsText) {
        const bFont = Math.max(2.1, fontSizeMm * 0.72);
        const estW = cell.metricsText.length * bFont * 0.56 + 1.8;
        const estH = bFont * 1.45;
        parts.push(
          `<rect x="${(m.x + 0.7).toFixed(3)}" y="${(m.y + 0.7).toFixed(3)}" width="${estW.toFixed(3)}" height="${estH.toFixed(3)}" fill="#0f172a" fill-opacity="0.78" rx="0.4" />`
        );
        parts.push(
          `<text x="${(m.x + 1.5).toFixed(3)}" y="${(m.y + 0.7 + bFont * 1.08).toFixed(3)}" font-family="${fontCss}" font-weight="bold" font-size="${bFont.toFixed(3)}" fill="#ffffff">${escapeXml(cell.metricsText)}</text>`
        );
      }

      if (cell.errorMapRectMm && cell.image.errorMapDataUrl) {
        const er = cell.errorMapRectMm;
        parts.push(
          `<image href="${cell.image.errorMapDataUrl}" x="${er.x.toFixed(3)}" y="${er.y.toFixed(3)}" width="${er.w.toFixed(3)}" height="${er.h.toFixed(3)}" preserveAspectRatio="none" />`
        );
        parts.push(
          `<rect x="${er.x.toFixed(3)}" y="${er.y.toFixed(3)}" width="${er.w.toFixed(3)}" height="${er.h.toFixed(3)}" fill="none" stroke="#475569" stroke-width="0.18" />`
        );
      }
    }
  }

  for (const label of layout.columnLabels) {
    parts.push(
      `<text x="${label.centerXMm.toFixed(3)}" y="${label.baselineYMm.toFixed(3)}" text-anchor="middle" font-family="${fontCss}" font-size="${fontSizeMm.toFixed(3)}" fill="#14141a">${escapeXml(label.text)}</text>`
    );
  }

  for (const rLabel of layout.rowLabels) {
    parts.push(
      `<text x="${rLabel.centerXMm.toFixed(3)}" y="${rLabel.centerYMm.toFixed(3)}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${rLabel.centerXMm.toFixed(3)} ${rLabel.centerYMm.toFixed(3)})" font-family="${fontCss}" font-size="${fontSizeMm.toFixed(3)}" fill="#14141a">${escapeXml(rLabel.text)}</text>`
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
  canvas.width = Math.round(layout.totalWidthMm * pxPerMm);
  canvas.height = Math.round(layout.totalHeightMm * pxPerMm);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = settings.backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const strokePx = (settings.boxLineWidthPt / MM_TO_PT) * pxPerMm;
  const fontSizePx = (settings.fontSizePt / MM_TO_PT) * pxPerMm;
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

      for (const ins of cell.insets) {
        const ir = ins.insetRectMm;
        const sx = ins.roi.x * img.naturalWidth;
        const sy = ins.roi.y * img.naturalHeight;
        const sw = ins.roi.w * img.naturalWidth;
        const sh = ins.roi.h * img.naturalHeight;

        ctx.imageSmoothingEnabled = !settings.pixelated;
        if (!settings.pixelated) ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, sw, sh, ir.x * pxPerMm, ir.y * pxPerMm, ir.w * pxPerMm, ir.h * pxPerMm);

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
        const bx = mx + pxPerMm * 0.7;
        const by = my + pxPerMm * 0.7;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(bx, by, tw + padX * 2, bFontPx + padY * 2);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(cell.metricsText, bx + padX, by + padY);
      }

      if (cell.errorMapRectMm && cell.image.errorMapDataUrl) {
        const er = cell.errorMapRectMm;
        const eImg = await loadImage(cell.image.errorMapDataUrl);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(eImg, er.x * pxPerMm, er.y * pxPerMm, er.w * pxPerMm, er.h * pxPerMm);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = Math.max(1, pxPerMm * 0.18);
        ctx.strokeRect(er.x * pxPerMm, er.y * pxPerMm, er.w * pxPerMm, er.h * pxPerMm);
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

  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
  triggerDownload(blob, `zoomgrid-${settings.presetId}-${settings.exportDpi}dpi.png`);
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
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `zoomgrid-project-${new Date().toISOString().slice(0, 10)}.zoomgrid.json`);
}

export function generateLatexSnippet(
  columns: MethodColumn[],
  settings: FigureSettings
): string {
  const preset = JOURNAL_PRESETS.find((p) => p.id === settings.presetId);
  const env = preset?.latexEnv ?? 'figure*';
  const widthSpec = env === 'figure*' ? '\\textwidth' : '\\linewidth';
  const methodList = columns.map((c, i) => `(${String.fromCharCode(97 + i)}) ${c.label}`).join(', ');

  return `\\begin{${env}}[t]
  \\centering
  \\includegraphics[width=${widthSpec}]{figures/zoomgrid-${settings.presetId}.pdf}
  \\caption{\\textbf{Qualitative comparison} across ${methodList}. Colored boxes highlight synchronized zoom-in regions for fine-grained visual inspection. Best viewed zoomed in.}
  \\label{fig:qualitative_comparison}
\\end{${env}}`;
}
