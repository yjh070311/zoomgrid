import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  ImagePlus,
  Images,
  Maximize2,
  MoveHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  Ruler,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  JOURNAL_PRESETS,
  type ColormapName,
  type CornerPosition,
  type FigureSettings,
  type InsetLayout,
  type Lang,
  type MethodColumn,
  type RoiBox,
  type SampleRow,
} from '../types';
import { t } from '../i18n';
import {
  MM_TO_PT,
  computeFigureLayout,
  getInsetSlotAspect,
} from '../utils/layoutEngine';
import { getErrorMaxValue, sampleColormap } from '../utils/imageMetrics';
import { SegmentedControl } from './ui/Primitives';

const CELL_DRAG_MIME = 'application/x-zoomgrid-cell';

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';
type FitMode = 'page' | 'width' | 'manual';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function buildColormapGradientCss(colormap: ColormapName): string {
  const stops: string[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const [r, g, b] = sampleColormap(colormap, frac);
    stops.push(`rgb(${r}, ${g}, ${b}) ${(frac * 100).toFixed(1)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

interface RoiPatchCanvasProps {
  src: string;
  roi: RoiBox;
  pixelated: boolean;
  contain?: boolean;
  borderColor?: string;
  className?: string;
}

/** Crisp inline cropped canvas honoring Nearest-Neighbor vs Smooth interpolation at 60fps */
export const RoiPatchCanvas: React.FC<RoiPatchCanvasProps> = ({
  src,
  roi,
  pixelated,
  contain = false,
  borderColor,
  className = 'w-full h-full block',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const drawPatch = useCallback(() => {
    const canvas = canvasRef.current;
    const loaded = imgRef.current;
    if (!canvas || !loaded) return;
    const w = loaded.naturalWidth || loaded.width;
    const h = loaded.naturalHeight || loaded.height;
    if (w <= 0 || h <= 0) return;

    const sx = Math.max(0, Math.min(w - 1, roi.x * w));
    const sy = Math.max(0, Math.min(h - 1, roi.y * h));
    const sw = Math.max(1, Math.min(w - sx, roi.w * w));
    const sh = Math.max(1, Math.min(h - sy, roi.h * h));

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(80, Math.round(rect.width * dpr));
    const ch = Math.max(60, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = !pixelated;
    if (!pixelated) ctx.imageSmoothingQuality = 'high';

    if (contain) {
      const srcAspect = sw / sh;
      const dstAspect = cw / ch;
      let dw = cw;
      let dh = ch;
      let dx = 0;
      let dy = 0;
      if (srcAspect > dstAspect) {
        dw = cw;
        dh = cw / srcAspect;
        dy = (ch - dh) / 2;
      } else {
        dh = ch;
        dw = ch * srcAspect;
        dx = (cw - dw) / 2;
      }
      ctx.drawImage(loaded, sx, sy, sw, sh, dx, dy, dw, dh);
      if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = Math.max(2, dpr * 1.5);
        ctx.strokeRect(dx + 0.5, dy + 0.5, Math.max(1, dw - 1), Math.max(1, dh - 1));
      }
    } else {
      ctx.drawImage(loaded, sx, sy, sw, sh, 0, 0, cw, ch);
    }
  }, [roi.x, roi.y, roi.w, roi.h, pixelated, contain, borderColor]);

  const drawPatchRef = useRef(drawPatch);
  drawPatchRef.current = drawPatch;

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      drawPatchRef.current();
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    drawPatch();
  }, [drawPatch]);

  // Create ResizeObserver once and delegate to ref (avoids recreating 60x/sec during drag)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => drawPatchRef.current());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ imageRendering: pixelated ? 'pixelated' : 'auto' }}
    />
  );
};

interface FigureCanvasProps {
  lang: Lang;
  columns: MethodColumn[];
  rows: SampleRow[];
  settings: FigureSettings;
  activeRowId: string;
  activeRoiId: string | null;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  onSelectRow: (rowId: string) => void;
  onSelectRoi: (roiId: string) => void;
  onAddColumn: () => void;
  onRenameColumn: (colId: string, label: string) => void;
  onToggleGtColumn: (colId: string) => void;
  onAddRow: () => void;
  onRenameRow: (rowId: string, label: string) => void;
  onDeleteRow: (rowId: string) => void;
  onAddRoi: (rowId: string) => void;
  onBeforeRoiDrag: () => void;
  onUpdateRoi: (
    rowId: string,
    roiId: string,
    patch: Partial<RoiBox>,
    historyGroupKey?: string
  ) => void;
  onDeleteRoi: (rowId: string, roiId: string) => void;
  onUploadCellImage: (rowId: string, colId: string, file: File) => void;
  onPasteCellImage: (rowId: string, colId: string, file: File) => void;
  onSwapCells: (rowId: string, colIdA: string, colIdB: string) => void;
  onUpdateCellCustomMetrics: (
    rowId: string,
    colId: string,
    customMetricsText: string | undefined
  ) => void;
  onBatchUploadRow: (rowId: string, files: FileList) => void;
  onUpdateSettings: (patch: Partial<FigureSettings>) => void;
}

export const FigureCanvas: React.FC<FigureCanvasProps> = ({
  lang,
  columns,
  rows,
  settings,
  activeRowId,
  activeRoiId,
  inspectorOpen,
  onToggleInspector,
  onSelectRow,
  onSelectRoi,
  onAddColumn,
  onRenameColumn,
  onToggleGtColumn,
  onAddRow,
  onRenameRow,
  onDeleteRow,
  onAddRoi,
  onBeforeRoiDrag,
  onUpdateRoi,
  onDeleteRoi,
  onUploadCellImage,
  onPasteCellImage,
  onSwapCells,
  onUpdateCellCustomMetrics,
  onBatchUploadRow,
  onUpdateSettings,
}) => {
  const [fitMode, setFitMode] = useState<FitMode>('page');
  const [manualZoom, setManualZoom] = useState<number>(1);
  const [viewportSize, setViewportSize] = useState({ w: 960, h: 480 });
  const [detailDockOpen, setDetailDockOpen] = useState(true);
  const [dragOverState, setDragOverState] = useState<{
    cellKey: string;
    mode: 'file' | 'swap';
  } | null>(null);
  const [selectedCell, setSelectedCell] = useState<{
    rowId: string;
    colId: string;
  } | null>(null);
  const [editingRowLabelId, setEditingRowLabelId] = useState<string | null>(null);
  const [editingMetricCell, setEditingMetricCell] = useState<{
    rowId: string;
    colId: string;
    value: string;
    hasCustom: boolean;
  } | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<{ rowId: string; colId: string } | null>(null);
  const draggingCellRef = useRef<{ rowId: string; colId: string } | null>(null);
  const activeDragCleanupRef = useRef<(() => void) | null>(null);

  const activeRow = rows.find((r) => r.id === activeRowId) ?? rows[0];
  const focusedRoi =
    activeRow?.rois.find((r) => r.id === activeRoiId) ?? activeRow?.rois[0] ?? null;

  const layout = useMemo(
    () => computeFigureLayout(columns, rows, settings),
    [columns, rows, settings]
  );

  const colormapGradient = useMemo(
    () => buildColormapGradientCss(settings.colormap),
    [settings.colormap]
  );

  // Clean up any active pointer drag listeners on unmount
  useEffect(() => {
    return () => {
      activeDragCleanupRef.current?.();
      activeDragCleanupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (cr && cr.width > 100 && cr.height > 80) {
        setViewportSize({ w: cr.width, h: cr.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smart Fit: Fit Page vs Fit Width
  const basePxPerMm = 5.2;
  const { fitPageZoom, fitWidthZoom } = useMemo(() => {
    const availW = Math.max(360, viewportSize.w - 48);
    const availH = Math.max(220, viewportSize.h - 108);
    const fitW = availW / (layout.totalWidthMm * basePxPerMm);
    const fitH = availH / (layout.totalHeightMm * basePxPerMm);
    return {
      fitPageZoom: Math.max(0.4, Math.min(1.65, Number(Math.min(fitW, fitH).toFixed(2)))),
      fitWidthZoom: Math.max(0.45, Math.min(2.0, Number(fitW.toFixed(2)))),
    };
  }, [viewportSize, layout.totalWidthMm, layout.totalHeightMm]);

  const effectiveZoom =
    fitMode === 'page'
      ? fitPageZoom
      : fitMode === 'width'
        ? fitWidthZoom
        : manualZoom;

  const effectiveZoomRef = useRef(effectiveZoom);
  effectiveZoomRef.current = effectiveZoom;

  // Native non-passive wheel listener to avoid Chromium passive-event warning on Ctrl+Wheel
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      const next = Math.max(0.4, Math.min(2.4, +(effectiveZoomRef.current + delta).toFixed(2)));
      setFitMode('manual');
      setManualZoom(next);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Keyboard Arrow Nudge & Delete/Backspace for focused ROI (only outside inputs & popovers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editingMetricCell || editingRowLabelId) return;
      if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
      if (!activeRow || !focusedRoi) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onDeleteRoi(activeRow.id, focusedRoi.id);
        return;
      }

      const step = e.shiftKey ? 0.02 : 0.005;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      const nx = Math.max(0, Math.min(1 - focusedRoi.w, focusedRoi.x + dx));
      const ny = Math.max(0, Math.min(1 - focusedRoi.h, focusedRoi.y + dy));
      onUpdateRoi(activeRow.id, focusedRoi.id, { x: nx, y: ny }, 'roi-nudge');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRow, focusedRoi, editingMetricCell, editingRowLabelId, onUpdateRoi, onDeleteRoi]);

  // Ctrl+V clipboard image paste into selected cell (or first empty cell of active row)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) return;
      const items = e.clipboardData?.items;
      let imageFile: File | null = null;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            imageFile = items[i].getAsFile();
            if (imageFile) break;
          }
        }
      }
      if (!imageFile && e.clipboardData?.files?.length) {
        const f = Array.from(e.clipboardData.files).find((file) =>
          file.type.startsWith('image/')
        );
        if (f) imageFile = f;
      }
      if (!imageFile) return;

      let targetRowId = selectedCell?.rowId ?? activeRow?.id;
      let targetColId = selectedCell?.colId;
      if (targetRowId && !targetColId) {
        const rowObj = rows.find((r) => r.id === targetRowId) ?? activeRow;
        if (rowObj) {
          const emptyCol = columns.find((c) => !rowObj.cells[c.id]);
          targetColId = emptyCol?.id ?? columns[0]?.id;
        }
      }
      if (!targetRowId || !targetColId) return;

      e.preventDefault();
      onPasteCellImage(targetRowId, targetColId, imageFile);
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [selectedCell, activeRow, rows, columns, onPasteCellImage]);

  const pxPerMm = basePxPerMm * effectiveZoom;
  const sheetW = layout.totalWidthMm * pxPerMm;
  const sheetH = layout.totalHeightMm * pxPerMm;
  const strokePx = (settings.boxLineWidthPt / MM_TO_PT) * pxPerMm;
  const fontSizePx = (settings.fontSizePt / MM_TO_PT) * pxPerMm;
  const fontCss =
    settings.fontFamily === 'times'
      ? '"Times New Roman", Times, serif'
      : 'Helvetica, Arial, sans-serif';

  const preset = JOURNAL_PRESETS.find((p) => p.id === settings.presetId);

  const startRoiDrag = (
    e: React.PointerEvent,
    mode: 'move' | ResizeCorner,
    rowId: string,
    roi: RoiBox,
    mainWpx: number,
    mainHpx: number,
    colWidthMm: number,
    roiCount: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectRow(rowId);
    onSelectRoi(roi.id);
    onBeforeRoiDrag();

    // Clean up any previous drag just in case
    activeDragCleanupRef.current?.();

    const startX = e.clientX;
    const startY = e.clientY;
    const init = { x: roi.x, y: roi.y, w: roi.w, h: roi.h };
    const mainAspect = mainHpx > 0 ? mainWpx / mainHpx : 4 / 3;
    const slotAspect = getInsetSlotAspect(settings, roiCount, mainAspect, colWidthMm);
    const normRatio = Math.max(0.15, Math.min(8, slotAspect / mainAspect));

    const handleMove = (ev: PointerEvent) => {
      const dxNorm = (ev.clientX - startX) / Math.max(1, mainWpx);
      const dyNorm = (ev.clientY - startY) / Math.max(1, mainHpx);

      if (mode === 'move') {
        const nx = Math.max(0, Math.min(1 - init.w, init.x + dxNorm));
        const ny = Math.max(0, Math.min(1 - init.h, init.y + dyNorm));
        onUpdateRoi(rowId, roi.id, { x: nx, y: ny });
        return;
      }

      // 4-corner resize anchored on the opposite corner
      const anchorX = mode === 'se' || mode === 'ne' ? init.x : init.x + init.w;
      const anchorY = mode === 'se' || mode === 'sw' ? init.y : init.y + init.h;
      const maxW = mode === 'se' || mode === 'ne' ? 1 - anchorX : anchorX;
      const maxH = mode === 'se' || mode === 'sw' ? 1 - anchorY : anchorY;

      const rawW =
        mode === 'se' || mode === 'ne' ? init.w + dxNorm : init.w - dxNorm;
      const rawH =
        mode === 'se' || mode === 'sw' ? init.h + dyNorm : init.h - dyNorm;

      let nw: number;
      let nh: number;

      if (settings.lockRoiAspect) {
        // Project desired (rawW, rawH) onto aspect vector (normRatio, 1)
        const projT = (rawW * normRatio + rawH) / (normRatio * normRatio + 1);
        const maxT = Math.min(maxW / normRatio, maxH);
        const minT = Math.min(maxT, Math.max(0.05 / normRatio, 0.05));
        const clampedT = Math.max(minT, Math.min(maxT, projT));
        nw = clampedT * normRatio;
        nh = clampedT;
      } else {
        nw = Math.max(Math.min(0.06, maxW), Math.min(maxW, rawW));
        nh = Math.max(Math.min(0.06, maxH), Math.min(maxH, rawH));
      }

      const nx = mode === 'se' || mode === 'ne' ? anchorX : anchorX - nw;
      const ny = mode === 'se' || mode === 'sw' ? anchorY : anchorY - nh;

      onUpdateRoi(rowId, roi.id, {
        x: Math.max(0, Math.min(1 - nw, nx)),
        y: Math.max(0, Math.min(1 - nh, ny)),
        w: nw,
        h: nh,
      });
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      if (activeDragCleanupRef.current === cleanup) {
        activeDragCleanupRef.current = null;
      }
    };

    activeDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  };

  const triggerCellUpload = (rowId: string, colId: string) => {
    uploadTargetRef.current = { rowId, colId };
    fileInputRef.current?.click();
  };

  const getBadgePositionStyle = (pos: CornerPosition): React.CSSProperties => {
    const pad = Math.max(2, 0.7 * pxPerMm);
    switch (pos) {
      case 'tr':
        return { right: pad, top: pad };
      case 'bl':
        return { left: pad, bottom: pad };
      case 'br':
        return { right: pad, bottom: pad };
      case 'tl':
      default:
        return { left: pad, top: pad };
    }
  };

  const pillBtn =
    'flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer whitespace-nowrap disabled:opacity-35';

  const cornerHandles: Array<{
    corner: ResizeCorner;
    posCls: string;
    cursorCls: string;
  }> = [
    { corner: 'nw', posCls: '-left-1.5 -top-1.5', cursorCls: 'cursor-nwse-resize' },
    { corner: 'ne', posCls: '-right-1.5 -top-1.5', cursorCls: 'cursor-nesw-resize' },
    { corner: 'sw', posCls: '-left-1.5 -bottom-1.5', cursorCls: 'cursor-nesw-resize' },
    { corner: 'se', posCls: '-right-1.5 -bottom-1.5', cursorCls: 'cursor-nwse-resize' },
  ];

  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden studio-canvas-bg relative">
      {/* Hidden file pickers */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.tif,.tiff"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && uploadTargetRef.current) {
            onUploadCellImage(uploadTargetRef.current.rowId, uploadTargetRef.current.colId, f);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={batchInputRef}
        type="file"
        accept="image/*,.tif,.tiff"
        multiple
        className="hidden"
        onChange={(e) => {
          if (activeRow && e.target.files && e.target.files.length > 0) {
            onBatchUploadRow(activeRow.id, e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Excalidraw / tldraw Style Floating Frosted Glass Pill Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-30 pointer-events-none flex items-center justify-between gap-2">
        {/* Left Floating Action Dock */}
        <div className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-xl bg-white/92 dark:bg-zinc-900/92 backdrop-blur-md shadow-sm ring-1 ring-zinc-200/90 dark:ring-zinc-800 select-none">
          <button
            type="button"
            onClick={() => batchInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 transition cursor-pointer whitespace-nowrap"
          >
            <Images className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'batchUploadRow')}</span>
          </button>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          <button type="button" onClick={onAddColumn} className={pillBtn}>
            <span>{t(lang, 'addCol')}</span>
          </button>
          <button type="button" onClick={onAddRow} className={pillBtn}>
            <span>{t(lang, 'addRow')}</span>
          </button>
          <button
            type="button"
            onClick={() => activeRow && onAddRoi(activeRow.id)}
            disabled={!activeRow || activeRow.rois.length >= 2}
            title={
              activeRow && activeRow.rois.length >= 2
                ? t(lang, 'maxRoiHint')
                : t(lang, 'addRoi')
            }
            className={pillBtn}
          >
            <Crosshair className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span>{t(lang, 'addRoi')}</span>
          </button>

          <div className="hidden xl:block w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-1" />

          <div className="hidden xl:block">
            <SegmentedControl<InsetLayout>
              value={settings.insetLayout}
              onChange={(v) => onUpdateSettings({ insetLayout: v })}
              size="xs"
              options={[
                { value: 'bottom_split', label: t(lang, 'layoutBottom') },
                { value: 'right_stack', label: t(lang, 'layoutRight') },
                { value: 'corner_inset', label: t(lang, 'layoutCorner') },
              ]}
            />
          </div>
        </div>

        {/* Right Floating Zoom & Dimensions Pill */}
        <div className="pointer-events-auto flex items-center gap-1 px-2 py-1 rounded-xl bg-white/92 dark:bg-zinc-900/92 backdrop-blur-md shadow-sm ring-1 ring-zinc-200/90 dark:ring-zinc-800 select-none">
          <span className="hidden lg:flex items-center gap-1 text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 pr-1.5 border-r border-zinc-200 dark:border-zinc-800">
            <Ruler className="w-3 h-3 text-zinc-400 shrink-0" />
            <span className="whitespace-nowrap">
              {layout.totalWidthMm.toFixed(1)}×{layout.totalHeightMm.toFixed(1)}mm
            </span>
            {preset && (
              <span className="hidden 2xl:inline text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                · {preset.id.split('_')[0].toUpperCase()}
              </span>
            )}
          </span>

          {/* Fit Page vs Fit Width */}
          <div className="inline-flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-800/90 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setFitMode('page')}
              title={t(lang, 'fitPage')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition whitespace-nowrap ${
                fitMode === 'page'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-2xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              <Maximize2 className="w-3 h-3 shrink-0" />
              <span className="hidden lg:inline">{t(lang, 'fitPage')}</span>
            </button>
            <button
              type="button"
              onClick={() => setFitMode('width')}
              title={t(lang, 'fitWidth')}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition whitespace-nowrap ${
                fitMode === 'width'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-2xs'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              <MoveHorizontal className="w-3 h-3 shrink-0" />
              <span className="hidden lg:inline">{t(lang, 'fitWidth')}</span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => {
              const next = Math.max(0.4, +(effectiveZoom - 0.15).toFixed(2));
              setFitMode('manual');
              setManualZoom(next);
            }}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-[11px] text-zinc-700 dark:text-zinc-200 w-9 text-center">
            {Math.round(effectiveZoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => {
              const next = Math.min(2.4, +(effectiveZoom + 0.15).toFixed(2));
              setFitMode('manual');
              setManualZoom(next);
            }}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          <button
            type="button"
            onClick={onToggleInspector}
            aria-label={inspectorOpen ? t(lang, 'hidePanel') : t(lang, 'showPanel')}
            title={inspectorOpen ? t(lang, 'hidePanel') : t(lang, 'showPanel')}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Global Paper Artboard Viewport (flex-col + my-auto prevents top clipping in Fit Width mode) */}
      <div
        ref={viewportRef}
        onClick={() => {
          setSelectedCell(null);
          setEditingMetricCell(null);
          setEditingRowLabelId(null);
        }}
        className="flex-1 overflow-auto pt-16 pb-6 px-6 flex flex-col"
      >
        <div
          className="m-auto flex flex-col items-center gap-2.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Multi-Row Switcher with Inline Row Rename (shown when > 1 row) */}
          {rows.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 mb-1">
              {rows.map((r, i) => {
                const isActive = r.id === activeRow?.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => onSelectRow(r.id)}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] cursor-pointer transition border ${
                      isActive
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent font-medium shadow-xs'
                        : 'bg-white/85 dark:bg-zinc-900/85 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {isActive ? (
                      <input
                        type="text"
                        value={r.label}
                        placeholder={t(lang, 'rowPlaceholder')}
                        aria-label={`${t(lang, 'rowPlaceholder')} ${i + 1}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onRenameRow(r.id, e.target.value)}
                        style={{
                          width: `${Math.max(6, Math.min(18, (r.label || '').length + 1))}ch`,
                        }}
                        className="bg-transparent text-[11px] font-medium text-white dark:text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:underline px-0.5"
                      />
                    ) : (
                      <span className="px-0.5">{r.label || `Sample ${i + 1}`}</span>
                    )}
                    <button
                      type="button"
                      aria-label={t(lang, 'deleteRow')}
                      title={t(lang, 'deleteRow')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRow(r.id);
                      }}
                      className="hover:text-rose-400 cursor-pointer p-0.5"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                aria-label={t(lang, 'addRow')}
                title={t(lang, 'addRow')}
                onClick={onAddRow}
                className="p-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Inline Column Quick-Edit Chips right above the paper */}
          <div className="relative h-6 select-none" style={{ width: sheetW }}>
            {columns.map((col) => {
              const firstCell = layout.cells.find((c) => c.colId === col.id && c.rowIndex === 0);
              if (!firstCell) return null;
              return (
                <div
                  key={col.id}
                  className="absolute top-0 flex items-center justify-center gap-1 px-1"
                  style={{
                    left: firstCell.cellRectMm.x * pxPerMm,
                    width: firstCell.cellRectMm.w * pxPerMm,
                  }}
                >
                  <input
                    type="text"
                    value={col.label}
                    aria-label={t(lang, 'colPlaceholder')}
                    onChange={(e) => onRenameColumn(col.id, e.target.value)}
                    className="min-w-0 max-w-[125px] bg-white/85 dark:bg-zinc-900/85 hover:bg-white dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 focus:border-zinc-400 rounded-md px-2 py-0.5 text-[11px] font-medium text-center text-zinc-800 dark:text-zinc-200 focus:outline-none truncate shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleGtColumn(col.id)}
                    title={t(lang, 'setAsGt')}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer shrink-0 border ${
                      col.isGroundTruth
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-white/85 dark:bg-zinc-900/85 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 border-zinc-200/90 dark:border-zinc-800'
                    }`}
                  >
                    {t(lang, 'gtTag')}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Crisp Museum-Print Publication Paper Sheet */}
          <div
            className="relative rounded-[2px] shadow-[0_12px_36px_rgba(0,0,0,0.09)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)] ring-1 ring-zinc-900/8 dark:ring-white/15 shrink-0"
            style={{
              width: sheetW,
              height: sheetH,
              backgroundColor: settings.backgroundColor,
            }}
          >
            {layout.cells.map((cell) => {
              const cellKey = `${cell.rowId}:${cell.colId}`;
              const isOver = dragOverState?.cellKey === cellKey;
              const isSwapOver = isOver && dragOverState?.mode === 'swap';
              const isSelectedCell =
                selectedCell?.rowId === cell.rowId && selectedCell?.colId === cell.colId;
              const isEditingThisMetric =
                editingMetricCell?.rowId === cell.rowId &&
                editingMetricCell?.colId === cell.colId;
              const mainLeft = cell.mainImageRectMm.x * pxPerMm;
              const mainTop = cell.mainImageRectMm.y * pxPerMm;
              const mainW = cell.mainImageRectMm.w * pxPerMm;
              const mainH = cell.mainImageRectMm.h * pxPerMm;
              const rowObj = rows.find((r) => r.id === cell.rowId);
              const roiCount = Math.max(1, Math.min(2, rowObj?.rois.length ?? 1));

              // Compute row max error value for GT colorbar ticks
              const rowErrorMaxVal = (() => {
                if (rowObj) {
                  for (const c of columns) {
                    const v = rowObj.cells[c.id]?.errorMaxValue;
                    if (typeof v === 'number' && v > 0) return v;
                  }
                }
                return getErrorMaxValue(settings.errorGain);
              })();
              const maxErrNorm = rowErrorMaxVal / 255;

              const replaceBtnPosCls =
                cell.metricsPosition === 'tr' ? 'top-1.5 left-1.5' : 'top-1.5 right-1.5';

              return (
                <React.Fragment key={cellKey}>
                  {/* Main Image Container (outer is overflow-visible so 4-corner ROI handles never clip at edges) */}
                  <div
                    draggable={Boolean(cell.image)}
                    onClick={() => {
                      onSelectRow(cell.rowId);
                      setSelectedCell({ rowId: cell.rowId, colId: cell.colId });
                      setEditingMetricCell(null);
                    }}
                    onDragStart={(e) => {
                      const target = e.target as HTMLElement;
                      if (
                        !cell.image ||
                        target.closest('[data-roi-box], [data-no-drag]')
                      ) {
                        e.preventDefault();
                        return;
                      }
                      draggingCellRef.current = { rowId: cell.rowId, colId: cell.colId };
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData(
                        CELL_DRAG_MIME,
                        JSON.stringify({ rowId: cell.rowId, colId: cell.colId })
                      );
                    }}
                    onDragEnd={() => {
                      draggingCellRef.current = null;
                      setDragOverState(null);
                    }}
                    onDragOver={(e) => {
                      const dragging = draggingCellRef.current;
                      if (dragging) {
                        if (dragging.rowId === cell.rowId && dragging.colId !== cell.colId) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (
                            dragOverState?.cellKey !== cellKey ||
                            dragOverState.mode !== 'swap'
                          ) {
                            setDragOverState({ cellKey, mode: 'swap' });
                          }
                        }
                        return;
                      }
                      if (e.dataTransfer.types.includes('Files')) {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'copy';
                        if (
                          dragOverState?.cellKey !== cellKey ||
                          dragOverState.mode !== 'file'
                        ) {
                          setDragOverState({ cellKey, mode: 'file' });
                        }
                      }
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setDragOverState((cur) => (cur?.cellKey === cellKey ? null : cur));
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverState(null);

                      // 1. External image file drop (including .tif/.tiff where browser MIME may be empty)
                      const file = e.dataTransfer.files?.[0];
                      if (
                        file &&
                        (file.type.startsWith('image/') || /\.tiff?$/i.test(file.name))
                      ) {
                        draggingCellRef.current = null;
                        onUploadCellImage(cell.rowId, cell.colId, file);
                        return;
                      }

                      // 2. Internal same-row cell swap
                      let src = draggingCellRef.current;
                      if (!src) {
                        const raw = e.dataTransfer.getData(CELL_DRAG_MIME);
                        if (raw) {
                          try {
                            src = JSON.parse(raw) as { rowId: string; colId: string };
                          } catch {
                            src = null;
                          }
                        }
                      }
                      draggingCellRef.current = null;
                      if (src && src.rowId === cell.rowId && src.colId !== cell.colId) {
                        onSwapCells(cell.rowId, src.colId, cell.colId);
                      }
                    }}
                    className={`absolute group ${
                      isSwapOver
                        ? 'ring-2 ring-sky-500 ring-offset-1 z-25'
                        : isOver
                          ? 'ring-2 ring-zinc-900 ring-offset-1 z-25'
                          : isSelectedCell
                            ? 'ring-2 ring-sky-500/80 ring-offset-1 z-20'
                            : 'z-10'
                    }`}
                    style={{ left: mainLeft, top: mainTop, width: mainW, height: mainH }}
                  >
                    {cell.image ? (
                      <>
                        {/* Inner clipped wrapper for the image & hover overlays */}
                        <div className="absolute inset-0 overflow-hidden">
                          <img
                            src={cell.image.dataUrl}
                            alt={cell.image.fileName}
                            draggable={false}
                            className="w-full h-full object-fill select-none block"
                          />

                          {/* Swap drop overlay */}
                          {isSwapOver && (
                            <div className="absolute inset-0 bg-sky-500/20 backdrop-blur-[1px] flex items-center justify-center pointer-events-none z-25">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-600 text-white text-[10px] font-semibold shadow">
                                <ArrowLeftRight className="w-3 h-3" />
                                {t(lang, 'swapDropHint')}
                              </span>
                            </div>
                          )}

                          {/* Hover Replace Button */}
                          <button
                            type="button"
                            data-no-drag="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerCellUpload(cell.rowId, cell.colId);
                            }}
                            aria-label={t(lang, 'replaceHint')}
                            title={t(lang, 'replaceHint')}
                            className={`absolute ${replaceBtnPosCls} z-20 opacity-0 group-hover:opacity-100 transition px-1.5 py-1 rounded-md bg-zinc-950/85 hover:bg-zinc-900 text-white text-[10px] font-medium flex items-center gap-1 cursor-pointer shadow`}
                          >
                            <ImagePlus className="w-3 h-3" />
                          </button>

                          {/* Clickable PSNR / SSIM Badge (at settings.metricsPosition) */}
                          {cell.metricsText && (
                            <button
                              type="button"
                              data-no-drag="true"
                              title={t(lang, 'editMetricHint')}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectRow(cell.rowId);
                                setEditingMetricCell({
                                  rowId: cell.rowId,
                                  colId: cell.colId,
                                  value: cell.image?.customMetricsText ?? cell.metricsText ?? '',
                                  hasCustom: Boolean(cell.image?.customMetricsText),
                                });
                              }}
                              className="absolute z-20 font-bold text-white leading-none cursor-pointer hover:ring-1 hover:ring-white/90 transition text-left"
                              style={{
                                ...getBadgePositionStyle(cell.metricsPosition),
                                backgroundColor: cell.image.customMetricsText
                                  ? 'rgba(15, 23, 42, 0.88)'
                                  : 'rgba(9, 9, 11, 0.78)',
                                fontFamily: fontCss,
                                fontSize: Math.max(9.5, fontSizePx * 0.72),
                                padding: `${Math.max(2, pxPerMm * 0.35)}px ${Math.max(4, pxPerMm * 0.6)}px`,
                                borderRadius: 2,
                              }}
                            >
                              {cell.metricsText}
                            </button>
                          )}
                        </div>

                        {/* Inline Metric Override Popover (unclipped outside inner image wrapper) */}
                        {isEditingThisMetric && editingMetricCell && (
                          <div
                            data-no-drag="true"
                            onClick={(e) => e.stopPropagation()}
                            className="absolute z-40 w-56 p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-xl text-left"
                            style={{
                              top:
                                cell.metricsPosition === 'bl' || cell.metricsPosition === 'br'
                                  ? undefined
                                  : Math.max(20, fontSizePx + 8),
                              bottom:
                                cell.metricsPosition === 'bl' || cell.metricsPosition === 'br'
                                  ? Math.max(20, fontSizePx + 8)
                                  : undefined,
                              left:
                                cell.metricsPosition === 'tr' || cell.metricsPosition === 'br'
                                  ? undefined
                                  : 0,
                              right:
                                cell.metricsPosition === 'tr' || cell.metricsPosition === 'br'
                                  ? 0
                                  : undefined,
                            }}
                          >
                            <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100 mb-1.5">
                              {t(lang, 'metricOverrideTitle')}
                            </div>
                            <input
                              type="text"
                              autoFocus
                              value={editingMetricCell.value}
                              placeholder={t(lang, 'metricOverridePlaceholder')}
                              onChange={(e) =>
                                setEditingMetricCell((cur) =>
                                  cur ? { ...cur, value: e.target.value } : null
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  onUpdateCellCustomMetrics(
                                    cell.rowId,
                                    cell.colId,
                                    editingMetricCell.value
                                  );
                                  setEditingMetricCell(null);
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  setEditingMetricCell(null);
                                }
                              }}
                              className="w-full px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400/50"
                            />
                            <div className="flex items-center justify-between gap-1.5 mt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateCellCustomMetrics(cell.rowId, cell.colId, undefined);
                                  setEditingMetricCell(null);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{t(lang, 'metricRevertAuto')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateCellCustomMetrics(
                                    cell.rowId,
                                    cell.colId,
                                    editingMetricCell.value
                                  );
                                  setEditingMetricCell(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>{t(lang, 'apply')}</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Interactive Synced ROI Boxes with Unclipped 4-Corner Resize Handles */}
                        {cell.insets.map((ins) => {
                          const rx = ins.roi.x * mainW;
                          const ry = ins.roi.y * mainH;
                          const rw = ins.roi.w * mainW;
                          const rh = ins.roi.h * mainH;
                          const isFocused =
                            cell.rowId === activeRow?.id && ins.roi.id === focusedRoi?.id;
                          return (
                            <div
                              key={ins.roi.id}
                              data-roi-box="true"
                              draggable={false}
                              onPointerDown={(e) =>
                                startRoiDrag(
                                  e,
                                  'move',
                                  cell.rowId,
                                  ins.roi,
                                  mainW,
                                  mainH,
                                  cell.cellRectMm.w,
                                  roiCount
                                )
                              }
                              className="absolute z-25 cursor-move group/roi hover:bg-white/10 transition-colors"
                              style={{
                                left: rx,
                                top: ry,
                                width: rw,
                                height: rh,
                                border: `${Math.max(1.5, strokePx)}px solid ${ins.roi.color}`,
                                boxShadow: isFocused
                                  ? '0 0 0 1px rgba(255,255,255,0.85)'
                                  : undefined,
                              }}
                            >
                              {cornerHandles.map((h) => (
                                <div
                                  key={h.corner}
                                  data-roi-box="true"
                                  data-resize-handle={h.corner}
                                  draggable={false}
                                  onPointerDown={(e) =>
                                    startRoiDrag(
                                      e,
                                      h.corner,
                                      cell.rowId,
                                      ins.roi,
                                      mainW,
                                      mainH,
                                      cell.cellRectMm.w,
                                      roiCount
                                    )
                                  }
                                  className={`absolute ${h.posCls} w-3 h-3 rounded-full ${h.cursorCls} border-2 border-white shadow-sm transition ${
                                    isFocused
                                      ? 'opacity-100 scale-100'
                                      : 'opacity-0 group-hover/roi:opacity-100'
                                  }`}
                                  style={{ backgroundColor: ins.roi.color }}
                                />
                              ))}
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRow(cell.rowId);
                          setSelectedCell({ rowId: cell.rowId, colId: cell.colId });
                          triggerCellUpload(cell.rowId, cell.colId);
                        }}
                        className="w-full h-full bg-zinc-50/90 hover:bg-zinc-100 border border-dashed border-zinc-300 hover:border-zinc-400 flex flex-col items-center justify-center gap-1 text-zinc-500 hover:text-zinc-900 transition cursor-pointer p-2 text-center"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-zinc-200/90 text-zinc-700 text-[10px] font-bold flex items-center justify-center">
                            {cell.colIndex + 1}
                          </span>
                          <ImagePlus className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-semibold text-zinc-700 truncate max-w-full">
                          {columns[cell.colIndex]?.label ?? t(lang, 'uploadHint')}
                        </span>
                        <span className="text-[10px] text-zinc-400 leading-tight">
                          {t(lang, 'uploadPasteHint')}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Corner Connector Lines */}
                  {cell.image &&
                    cell.insets.some((ins) => ins.connectorLines.length > 0) && (
                      <svg
                        className="absolute inset-0 pointer-events-none z-15"
                        width={sheetW}
                        height={sheetH}
                      >
                        {cell.insets.map((ins) =>
                          ins.connectorLines.map((line, li) => (
                            <line
                              key={`${ins.roi.id}-l-${li}`}
                              x1={line.x1 * pxPerMm}
                              y1={line.y1 * pxPerMm}
                              x2={line.x2 * pxPerMm}
                              y2={line.y2 * pxPerMm}
                              stroke={ins.roi.color}
                              strokeWidth={Math.max(1, strokePx * 0.7)}
                              strokeDasharray="4 3"
                            />
                          ))
                        )}
                      </svg>
                    )}

                  {/* Zoomed Inset Patches on Paper */}
                  {cell.image &&
                    cell.insets.map((ins) => (
                      <div
                        key={`${cellKey}-inset-${ins.roi.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRow(cell.rowId);
                          onSelectRoi(ins.roi.id);
                        }}
                        className="absolute z-15 overflow-hidden cursor-pointer"
                        style={{
                          left: ins.insetRectMm.x * pxPerMm,
                          top: ins.insetRectMm.y * pxPerMm,
                          width: ins.insetRectMm.w * pxPerMm,
                          height: ins.insetRectMm.h * pxPerMm,
                          border: `${Math.max(1.4, strokePx)}px solid ${ins.roi.color}`,
                          backgroundColor: '#000',
                        }}
                      >
                        <RoiPatchCanvas
                          src={cell.image!.dataUrl}
                          roi={ins.roi}
                          pixelated={settings.pixelated}
                        />
                      </div>
                    ))}

                  {/* Error Residual Heatmap Strip OR Live Scientific Colorbar in GT Column */}
                  {cell.errorMapRectMm && (
                    <div
                      className="absolute overflow-hidden pointer-events-none flex items-center justify-center"
                      style={{
                        left: cell.errorMapRectMm.x * pxPerMm,
                        top: cell.errorMapRectMm.y * pxPerMm,
                        width: cell.errorMapRectMm.w * pxPerMm,
                        height: cell.errorMapRectMm.h * pxPerMm,
                        border: cell.isGroundTruth ? '1px solid #d4d4d8' : '1px solid #a1a1aa',
                        backgroundColor: cell.isGroundTruth ? '#ffffff' : '#f4f4f5',
                      }}
                    >
                      {cell.image?.errorMapDataUrl ? (
                        <img
                          src={cell.image.errorMapDataUrl}
                          alt="Error residual"
                          className="w-full h-full object-fill block"
                        />
                      ) : cell.isGroundTruth ? (
                        <div
                          className="w-full h-full flex flex-col items-center justify-center px-[8%]"
                          style={{ fontFamily: fontCss, color: '#18181b' }}
                        >
                          <div
                            className="font-semibold tracking-tight text-center mb-1.5 leading-none"
                            style={{ fontSize: Math.max(9, fontSizePx * 0.78) }}
                          >
                            |Pred − GT| ({settings.errorGain.toFixed(1)}×)
                          </div>
                          <div
                            className="w-full rounded-[1px] border border-zinc-700/80"
                            style={{
                              height: Math.max(10, Math.min(22, cell.errorMapRectMm.h * pxPerMm * 0.2)),
                              background: colormapGradient,
                            }}
                          />
                          <div
                            className="w-full flex items-center justify-between mt-1 font-mono tabular-nums leading-none text-zinc-700"
                            style={{ fontSize: Math.max(8, fontSizePx * 0.66) }}
                          >
                            <span>0</span>
                            <span>{(maxErrNorm / 2).toFixed(2)}</span>
                            <span>{maxErrNorm.toFixed(2)}</span>
                          </div>
                        </div>
                      ) : (
                        <span
                          className="text-zinc-500 text-center px-1"
                          style={{
                            fontFamily: fontCss,
                            fontSize: Math.max(9.5, fontSizePx * 0.78),
                          }}
                        >
                          —
                        </span>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {/* Column Labels */}
            {layout.columnLabels.map((label) => (
              <div
                key={label.colId}
                className="absolute pointer-events-none whitespace-nowrap text-[#14141a]"
                style={{
                  left: label.centerXMm * pxPerMm,
                  top:
                    (label.baselineYMm - (settings.fontSizePt / MM_TO_PT) * 0.92) * pxPerMm,
                  transform: 'translateX(-50%)',
                  fontFamily: fontCss,
                  fontSize: fontSizePx,
                  lineHeight: 1.1,
                }}
              >
                {label.text}
              </div>
            ))}

            {/* Inline-Editable Row Labels on Left Margin */}
            {layout.rowLabels.map((rLabel) => {
              const isEditingThisRow = editingRowLabelId === rLabel.rowId;
              const rowObj = rows.find((r) => r.id === rLabel.rowId);
              return (
                <React.Fragment key={rLabel.rowId}>
                  <button
                    type="button"
                    title={t(lang, 'renameRowHint')}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRow(rLabel.rowId);
                      setEditingRowLabelId(rLabel.rowId);
                    }}
                    className={`absolute whitespace-nowrap cursor-text hover:underline transition z-20 ${
                      rLabel.rowId === activeRowId
                        ? 'text-zinc-950 font-semibold'
                        : 'text-[#14141a]'
                    }`}
                    style={{
                      left: rLabel.centerXMm * pxPerMm,
                      top: rLabel.centerYMm * pxPerMm,
                      transform: 'translate(-50%, -50%) rotate(-90deg)',
                      fontFamily: fontCss,
                      fontSize: fontSizePx,
                    }}
                  >
                    {rLabel.text || t(lang, 'rowPlaceholder')}
                  </button>

                  {isEditingThisRow && rowObj && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute z-40"
                      style={{
                        left: Math.max(4, rLabel.centerXMm * pxPerMm + 12),
                        top: rLabel.centerYMm * pxPerMm - 14,
                      }}
                    >
                      <input
                        type="text"
                        autoFocus
                        value={rowObj.label}
                        placeholder={t(lang, 'rowPlaceholder')}
                        onChange={(e) => onRenameRow(rowObj.id, e.target.value)}
                        onBlur={() => setEditingRowLabelId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            e.preventDefault();
                            setEditingRowLabelId(null);
                          }
                        }}
                        className="w-32 px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-400 dark:border-zinc-600 shadow-lg text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400/50"
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Live Synchronized Detail Magnifier Dock (Crisp Card Aesthetic) */}
      <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md select-none">
        <div className="h-9 px-4 flex items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              {t(lang, 'detailDockTitle')}
            </span>

            {activeRow && activeRow.rois.length > 0 && (
              <div className="flex items-center gap-1">
                {activeRow.rois.map((r, idx) => (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => onSelectRoi(r.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                      focusedRoi?.id === r.id
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent shadow-2xs'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full ring-1 ring-white/40"
                      style={{ backgroundColor: r.color }}
                    />
                    <span>ROI #{idx + 1}</span>
                  </button>
                ))}
              </div>
            )}

            <span className="hidden xl:inline text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
              {t(lang, 'detailDockSubtitle')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDetailDockOpen((o) => !o)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer whitespace-nowrap"
          >
            <span>{detailDockOpen ? t(lang, 'collapseDock') : t(lang, 'expandDock')}</span>
            {detailDockOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {detailDockOpen && (
          <div className="p-3 bg-zinc-50/70 dark:bg-zinc-950/70">
            {activeRow && focusedRoi ? (
              <div
                className="grid gap-3 max-w-6xl mx-auto"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))`,
                }}
              >
                {columns.map((col, ci) => {
                  const img = activeRow.cells[col.id];
                  const metricStr = img?.customMetricsText?.trim()
                    ? img.customMetricsText.trim()
                    : col.isGroundTruth
                      ? 'GT'
                      : img?.metrics
                        ? `${img.metrics.psnr.toFixed(2)} dB · ${img.metrics.ssim.toFixed(3)}`
                        : '';
                  return (
                    <div
                      key={col.id}
                      className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-2xs overflow-hidden flex flex-col"
                    >
                      <div className="px-2.5 py-1.5 flex items-center justify-between gap-1 border-b border-zinc-100 dark:border-zinc-800">
                        <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                          ({String.fromCharCode(97 + ci)}) {col.label}
                        </span>
                        {metricStr && (
                          <span
                            className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 font-medium ${
                              col.isGroundTruth
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {metricStr}
                          </span>
                        )}
                      </div>
                      <div className="h-32 sm:h-36 w-full bg-zinc-950 relative overflow-hidden">
                        {img ? (
                          <RoiPatchCanvas
                            src={img.dataUrl}
                            roi={focusedRoi}
                            pixelated={settings.pixelated}
                            contain
                            borderColor={focusedRoi.color}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-zinc-400">
                            {t(lang, 'uploadHint')}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-24 flex items-center justify-center text-xs text-zinc-400">
                {t(lang, 'detailDockEmpty')}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};
