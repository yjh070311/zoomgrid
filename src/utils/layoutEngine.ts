import {
  JOURNAL_PRESETS,
  type CellImage,
  type CornerPosition,
  type FigureSettings,
  type MethodColumn,
  type RoiBox,
  type SampleRow,
} from '../types';

export const MM_TO_PT = 72 / 25.4; // 2.83464567 pt per mm
export const PT_TO_MM = 25.4 / 72;

export interface RectMm {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ComputedInsetLayout {
  roi: RoiBox;
  roiRectMm: RectMm;
  insetRectMm: RectMm;
  connectorLines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
}

export interface ComputedCellLayout {
  rowId: string;
  colId: string;
  colIndex: number;
  rowIndex: number;
  image: CellImage | null;
  isGroundTruth: boolean;
  cellRectMm: RectMm;
  mainImageRectMm: RectMm;
  insets: ComputedInsetLayout[];
  errorMapRectMm: RectMm | null;
  metricsText: string | null;
  metricsPosition: CornerPosition;
}

export interface ComputedColumnLabel {
  colId: string;
  text: string;
  centerXMm: number;
  baselineYMm: number;
}

export interface ComputedRowLabel {
  rowId: string;
  text: string;
  centerXMm: number;
  centerYMm: number;
}

export interface ComputedFigureLayout {
  totalWidthMm: number;
  totalHeightMm: number;
  paddingMm: number;
  metricsPosition: CornerPosition;
  cells: ComputedCellLayout[];
  columnLabels: ComputedColumnLabel[];
  rowLabels: ComputedRowLabel[];
}

/**
 * Return the physical width/height aspect ratio of each inset slot for the active layout mode,
 * so ROI boxes can lock aspect ratio without distorting magnified patches.
 */
export function getInsetSlotAspect(
  settings: FigureSettings,
  roiCount: number,
  mainAspect: number,
  colWidthMm?: number
): number {
  const safeAspect = mainAspect > 0 && Number.isFinite(mainAspect) ? mainAspect : 4 / 3;
  const n = Math.max(1, Math.min(2, roiCount));
  const ratio = Math.max(0.1, Math.min(0.85, settings.insetRatio));

  if (settings.insetLayout === 'bottom_split') {
    if (colWidthMm && colWidthMm > 0) {
      const mainH = colWidthMm / safeAspect;
      const eachW = Math.max(1, (colWidthMm - settings.insetGapMm * (n - 1)) / n);
      const insetH = Math.max(1, mainH * ratio);
      return eachW / insetH;
    }
    return safeAspect / (n * ratio);
  }

  if (settings.insetLayout === 'right_stack') {
    if (colWidthMm && colWidthMm > 0) {
      const insetW = Math.max(1, Math.min(colWidthMm * ratio, colWidthMm - settings.insetGapMm - 2));
      const mainW = Math.max(2, colWidthMm - insetW - settings.insetGapMm);
      const mainH = mainW / safeAspect;
      const eachH = Math.max(1, (mainH - settings.insetGapMm * (n - 1)) / n);
      return insetW / eachH;
    }
    return (ratio * safeAspect * n) / Math.max(0.1, 1 - ratio);
  }

  // corner_inset: insetW = mainW * ratio, insetH = mainH * ratio => exact mainAspect
  return safeAspect;
}

export function getTargetWidthMm(settings: FigureSettings): number {
  if (settings.presetId === 'custom') {
    return Math.max(40, Math.min(300, settings.customWidthMm));
  }
  const preset = JOURNAL_PRESETS.find((p) => p.id === settings.presetId);
  return preset ? preset.widthMm : 175;
}

export function formatColumnLabel(
  label: string,
  colIndex: number,
  prefixStyle: FigureSettings['labelPrefixStyle']
): string {
  const letter = String.fromCharCode(97 + (colIndex % 26));
  if (prefixStyle === 'abc_paren') return `(${letter}) ${label}`;
  if (prefixStyle === 'abc_dot') return `${letter}. ${label}`;
  return label;
}

function getRowAspectRatio(row: SampleRow, columns: MethodColumn[]): number {
  for (const col of columns) {
    const cell = row.cells[col.id];
    if (cell && cell.width > 0 && cell.height > 0) {
      return cell.width / cell.height;
    }
  }
  return 4 / 3;
}

/**
 * Compute exact WYSIWYG geometry in millimeters for interactive preview, SVG, PNG, and Vector PDF.
 */
export function computeFigureLayout(
  columns: MethodColumn[],
  rows: SampleRow[],
  settings: FigureSettings
): ComputedFigureLayout {
  const totalWidthMm = getTargetWidthMm(settings);
  const paddingMm = 2.0;
  const rowLabelWidthMm = settings.showRowLabels ? 8.5 : 0;
  const nCols = Math.max(1, columns.length);
  const usableWidthMm = totalWidthMm - paddingMm * 2 - rowLabelWidthMm;
  const colWidthMm = Math.max(4, (usableWidthMm - settings.colGapMm * (nCols - 1)) / nCols);
  const metricsPosition: CornerPosition = settings.metricsPosition ?? 'tl';

  const fontHeightMm = settings.fontSizePt * PT_TO_MM;
  const labelBandHeightMm = fontHeightMm * 1.45 + 1.2;

  const hasGtColumn = columns.some((c) => c.isGroundTruth);
  const showErrorStrip = settings.showErrorHeatmap && hasGtColumn;

  let cursorY = paddingMm;

  const columnLabels: ComputedColumnLabel[] = [];
  const rowLabels: ComputedRowLabel[] = [];
  const cells: ComputedCellLayout[] = [];

  if (settings.labelPosition === 'top') {
    columns.forEach((col, ci) => {
      const colX = paddingMm + rowLabelWidthMm + ci * (colWidthMm + settings.colGapMm);
      columnLabels.push({
        colId: col.id,
        text: formatColumnLabel(col.label, ci, settings.labelPrefixStyle),
        centerXMm: colX + colWidthMm / 2,
        baselineYMm: cursorY + fontHeightMm * 1.05,
      });
    });
    cursorY += labelBandHeightMm;
  }

  rows.forEach((row, ri) => {
    const aspect = getRowAspectRatio(row, columns); // width / height
    const rois = row.rois.slice(0, 2);
    const hasRois = rois.length > 0;

    let mainW = colWidthMm;
    let mainH = colWidthMm / aspect;
    let cellTotalH = mainH;

    if (hasRois && settings.insetLayout === 'right_stack') {
      const insetW = Math.min(
        colWidthMm * settings.insetRatio,
        Math.max(1, colWidthMm - settings.insetGapMm - 2)
      );
      mainW = Math.max(2, colWidthMm - insetW - settings.insetGapMm);
      mainH = mainW / aspect;
      cellTotalH = mainH;
    } else if (hasRois && settings.insetLayout === 'bottom_split') {
      mainW = colWidthMm;
      mainH = mainW / aspect;
      const insetH = mainH * settings.insetRatio;
      cellTotalH = mainH + settings.insetGapMm + insetH;
    } else {
      // corner_inset or no rois
      mainW = colWidthMm;
      mainH = mainW / aspect;
      cellTotalH = mainH;
    }

    // Preserve 1:1 natural image aspect ratio across all layout modes (including right_stack)
    const errorStripH = showErrorStrip ? colWidthMm / aspect : 0;
    const rowBlockH = cellTotalH + (showErrorStrip ? settings.insetGapMm + errorStripH : 0);

    if (settings.showRowLabels) {
      rowLabels.push({
        rowId: row.id,
        text: row.label,
        centerXMm: paddingMm + rowLabelWidthMm * 0.45,
        centerYMm: cursorY + rowBlockH / 2,
      });
    }

    columns.forEach((col, ci) => {
      const colX = paddingMm + rowLabelWidthMm + ci * (colWidthMm + settings.colGapMm);
      const image = row.cells[col.id] ?? null;

      const mainImageRectMm: RectMm = {
        x: colX,
        y: cursorY,
        w: mainW,
        h: mainH,
      };

      const computedInsets: ComputedInsetLayout[] = [];

      if (hasRois) {
        if (settings.insetLayout === 'bottom_split') {
          const insetY = cursorY + mainH + settings.insetGapMm;
          const insetH = mainH * settings.insetRatio;
          const n = rois.length;
          const eachW = Math.max(1, (colWidthMm - settings.insetGapMm * (n - 1)) / n);

          rois.forEach((roi, k) => {
            const roiRectMm: RectMm = {
              x: mainImageRectMm.x + roi.x * mainW,
              y: mainImageRectMm.y + roi.y * mainH,
              w: roi.w * mainW,
              h: roi.h * mainH,
            };
            const insetRectMm: RectMm = {
              x: colX + k * (eachW + settings.insetGapMm),
              y: insetY,
              w: eachW,
              h: insetH,
            };
            computedInsets.push({ roi, roiRectMm, insetRectMm, connectorLines: [] });
          });
        } else if (settings.insetLayout === 'right_stack') {
          const insetX = colX + mainW + settings.insetGapMm;
          const insetW = Math.max(1, colWidthMm - mainW - settings.insetGapMm);
          const n = rois.length;
          const eachH = Math.max(1, (mainH - settings.insetGapMm * (n - 1)) / n);

          rois.forEach((roi, k) => {
            const roiRectMm: RectMm = {
              x: mainImageRectMm.x + roi.x * mainW,
              y: mainImageRectMm.y + roi.y * mainH,
              w: roi.w * mainW,
              h: roi.h * mainH,
            };
            const insetRectMm: RectMm = {
              x: insetX,
              y: cursorY + k * (eachH + settings.insetGapMm),
              w: insetW,
              h: eachH,
            };
            computedInsets.push({ roi, roiRectMm, insetRectMm, connectorLines: [] });
          });
        } else {
          // corner_inset (supports 1st ROI in primary corner, optional 2nd ROI in adjacent corner)
          const margin = 0.8;
          const insetW = mainW * settings.insetRatio;
          const insetH = mainH * settings.insetRatio;

          rois.forEach((roi, k) => {
            const roiRectMm: RectMm = {
              x: mainImageRectMm.x + roi.x * mainW,
              y: mainImageRectMm.y + roi.y * mainH,
              w: roi.w * mainW,
              h: roi.h * mainH,
            };

            let pos = settings.cornerPosition;
            if (k === 1) {
              // Place second corner inset neatly in opposite horizontal corner
              if (pos === 'br') pos = 'bl';
              else if (pos === 'bl') pos = 'br';
              else if (pos === 'tr') pos = 'tl';
              else pos = 'tr';
            }

            let ix = mainImageRectMm.x + mainW - insetW - margin;
            let iy = mainImageRectMm.y + mainH - insetH - margin;
            if (pos === 'bl') {
              ix = mainImageRectMm.x + margin;
              iy = mainImageRectMm.y + mainH - insetH - margin;
            } else if (pos === 'tr') {
              ix = mainImageRectMm.x + mainW - insetW - margin;
              iy = mainImageRectMm.y + margin;
            } else if (pos === 'tl') {
              ix = mainImageRectMm.x + margin;
              iy = mainImageRectMm.y + margin;
            }

            const insetRectMm: RectMm = { x: ix, y: iy, w: insetW, h: insetH };
            const connectorLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

            if (settings.showConnectors) {
              if (pos === 'br') {
                connectorLines.push(
                  { x1: roiRectMm.x + roiRectMm.w, y1: roiRectMm.y, x2: insetRectMm.x + insetRectMm.w, y2: insetRectMm.y },
                  { x1: roiRectMm.x, y1: roiRectMm.y + roiRectMm.h, x2: insetRectMm.x, y2: insetRectMm.y + insetRectMm.h }
                );
              } else if (pos === 'bl') {
                connectorLines.push(
                  { x1: roiRectMm.x, y1: roiRectMm.y, x2: insetRectMm.x, y2: insetRectMm.y },
                  { x1: roiRectMm.x + roiRectMm.w, y1: roiRectMm.y + roiRectMm.h, x2: insetRectMm.x + insetRectMm.w, y2: insetRectMm.y + insetRectMm.h }
                );
              } else if (pos === 'tr') {
                connectorLines.push(
                  { x1: roiRectMm.x, y1: roiRectMm.y, x2: insetRectMm.x, y2: insetRectMm.y },
                  { x1: roiRectMm.x + roiRectMm.w, y1: roiRectMm.y + roiRectMm.h, x2: insetRectMm.x + insetRectMm.w, y2: insetRectMm.y + insetRectMm.h }
                );
              } else {
                connectorLines.push(
                  { x1: roiRectMm.x + roiRectMm.w, y1: roiRectMm.y, x2: insetRectMm.x + insetRectMm.w, y2: insetRectMm.y },
                  { x1: roiRectMm.x, y1: roiRectMm.y + roiRectMm.h, x2: insetRectMm.x, y2: insetRectMm.y + insetRectMm.h }
                );
              }
            }

            computedInsets.push({ roi, roiRectMm, insetRectMm, connectorLines });
          });
        }
      }

      const errorMapRectMm: RectMm | null = showErrorStrip
        ? {
            x: colX,
            y: cursorY + cellTotalH + settings.insetGapMm,
            w: colWidthMm,
            h: errorStripH,
          }
        : null;

      let metricsText: string | null = null;
      if (settings.showMetricsBadge && image) {
        const customText = image.customMetricsText?.trim();
        if (customText) {
          metricsText = customText;
        } else if (image.metrics && !col.isGroundTruth) {
          metricsText = `${image.metrics.psnr.toFixed(2)} dB / ${image.metrics.ssim.toFixed(3)}`;
        } else if (col.isGroundTruth) {
          metricsText = 'Reference (GT)';
        }
      }

      cells.push({
        rowId: row.id,
        colId: col.id,
        colIndex: ci,
        rowIndex: ri,
        image,
        isGroundTruth: Boolean(col.isGroundTruth),
        cellRectMm: { x: colX, y: cursorY, w: colWidthMm, h: rowBlockH },
        mainImageRectMm,
        insets: computedInsets,
        errorMapRectMm,
        metricsText,
        metricsPosition,
      });
    });

    cursorY += rowBlockH;
    if (ri < rows.length - 1) {
      cursorY += settings.rowGapMm;
    }
  });

  if (settings.labelPosition === 'bottom') {
    cursorY += 1.0;
    columns.forEach((col, ci) => {
      const colX = paddingMm + rowLabelWidthMm + ci * (colWidthMm + settings.colGapMm);
      columnLabels.push({
        colId: col.id,
        text: formatColumnLabel(col.label, ci, settings.labelPrefixStyle),
        centerXMm: colX + colWidthMm / 2,
        baselineYMm: cursorY + fontHeightMm * 1.05,
      });
    });
    cursorY += labelBandHeightMm - 1.0;
  }

  const totalHeightMm = cursorY + paddingMm;

  return {
    totalWidthMm,
    totalHeightMm,
    paddingMm,
    metricsPosition,
    cells,
    columnLabels,
    rowLabels,
  };
}
