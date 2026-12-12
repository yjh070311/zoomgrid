import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  ImagePlus,
  Images,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Ruler,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  JOURNAL_PRESETS,
  type FigureSettings,
  type InsetLayout,
  type Lang,
  type MethodColumn,
  type RoiBox,
  type SampleRow,
} from '../types';
import { t } from '../i18n';
import { MM_TO_PT, computeFigureLayout } from '../utils/layoutEngine';
import { SegmentedControl } from './ui/Primitives';

interface RoiPatchCanvasProps {
  src: string;
  roi: RoiBox;
  pixelated: boolean;
  className?: string;
}

/** Crisp inline cropped canvas honoring Nearest-Neighbor vs Smooth interpolation at 60fps */
export const RoiPatchCanvas: React.FC<RoiPatchCanvasProps> = ({
  src,
  roi,
  pixelated,
  className = 'w-full h-full block',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const drawPatch = () => {
    const canvas = canvasRef.current;
    const loaded = imgRef.current;
    if (!canvas || !loaded) return;
    const w = loaded.naturalWidth || loaded.width;
    const h = loaded.naturalHeight || loaded.height;
    const sx = Math.max(0, Math.min(w - 1, roi.x * w));
    const sy = Math.max(0, Math.min(h - 1, roi.y * h));
    const sw = Math.max(2, Math.min(w - sx, roi.w * w));
    const sh = Math.max(2, Math.min(h - sy, roi.h * h));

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
    ctx.drawImage(loaded, sx, sy, sw, sh, 0, 0, cw, ch);
  };

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      drawPatch();
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    drawPatch();
  }, [roi.x, roi.y, roi.w, roi.h, pixelated]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => drawPatch());
    ro.observe(el);
    return () => ro.disconnect();
  }, [roi.x, roi.y, roi.w, roi.h, pixelated]);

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
  onDeleteRow: (rowId: string) => void;
  onAddRoi: (rowId: string) => void;
  onUpdateRoi: (rowId: string, roiId: string, patch: Partial<RoiBox>) => void;
  onUploadCellImage: (rowId: string, colId: string, file: File) => void;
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
  onDeleteRow,
  onAddRoi,
  onUpdateRoi,
  onUploadCellImage,
  onBatchUploadRow,
  onUpdateSettings,
}) => {
  const [zoom, setZoom] = useState<number | null>(null);
  const [viewportSize, setViewportSize] = useState({ w: 960, h: 480 });
  const [detailDockOpen, setDetailDockOpen] = useState(true);
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<{ rowId: string; colId: string } | null>(null);

  const activeRow = rows.find((r) => r.id === activeRowId) ?? rows[0];
  const focusedRoi =
    activeRow?.rois.find((r) => r.id === activeRoiId) ?? activeRow?.rois[0] ?? null;

  const layout = useMemo(
    () => computeFigureLayout(columns, rows, settings),
    [columns, rows, settings]
  );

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

  // Smart Fit: fills up to ~92% of available drafting canvas width & height
  const basePxPerMm = 5.2;
  const fitZoom = useMemo(() => {
    const availW = Math.max(360, viewportSize.w - 48);
    const availH = Math.max(220, viewportSize.h - 104);
    const fitW = availW / (layout.totalWidthMm * basePxPerMm);
    const fitH = availH / (layout.totalHeightMm * basePxPerMm);
    const best = Math.min(fitW, fitH);
    return Math.max(0.45, Math.min(1.65, Number(best.toFixed(2))));
  }, [viewportSize, layout.totalWidthMm, layout.totalHeightMm]);

  const effectiveZoom = zoom ?? fitZoom;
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

  const handleWheelZoom = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.max(0.4, Math.min(2.4, +((z ?? fitZoom) + delta).toFixed(2))));
  };

  const startRoiDrag = (
    e: React.PointerEvent,
    mode: 'move' | 'resize',
    rowId: string,
    roi: RoiBox,
    mainWpx: number,
    mainHpx: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectRow(rowId);
    onSelectRoi(roi.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const init = { x: roi.x, y: roi.y, w: roi.w, h: roi.h };

    const handleMove = (ev: PointerEvent) => {
      const dxNorm = (ev.clientX - startX) / mainWpx;
      const dyNorm = (ev.clientY - startY) / mainHpx;

      if (mode === 'move') {
        const nx = Math.max(0, Math.min(1 - init.w, init.x + dxNorm));
        const ny = Math.max(0, Math.min(1 - init.h, init.y + dyNorm));
        onUpdateRoi(rowId, roi.id, { x: nx, y: ny });
      } else {
        const nw = Math.max(0.06, Math.min(1 - init.x, init.w + dxNorm));
        const nh = Math.max(0.06, Math.min(1 - init.y, init.h + dyNorm));
        onUpdateRoi(rowId, roi.id, { w: nw, h: nh });
      }
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const triggerCellUpload = (rowId: string, colId: string) => {
    uploadTargetRef.current = { rowId, colId };
    fileInputRef.current?.click();
  };

  const pillBtn =
    'flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer whitespace-nowrap disabled:opacity-35';

  return (
    <main className="flex-1 flex flex-col min-w-0 overflow-hidden studio-canvas-bg relative">
      {/* Hidden file pickers */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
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
        accept="image/*"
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
            onClick={() => batchInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 transition cursor-pointer whitespace-nowrap"
          >
            <Images className="w-3.5 h-3.5 shrink-0" />
            <span>{t(lang, 'batchUploadRow')}</span>
          </button>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          <button onClick={onAddColumn} className={pillBtn}>
            <span>{t(lang, 'addCol')}</span>
          </button>
          <button onClick={onAddRow} className={pillBtn}>
            <span>{t(lang, 'addRow')}</span>
          </button>
          <button
            onClick={() => activeRow && onAddRoi(activeRow.id)}
            disabled={!activeRow || activeRow.rois.length >= 2}
            title={activeRow && activeRow.rois.length >= 2 ? t(lang, 'maxRoiHint') : t(lang, 'addRoi')}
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
        <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 rounded-xl bg-white/92 dark:bg-zinc-900/92 backdrop-blur-md shadow-sm ring-1 ring-zinc-200/90 dark:ring-zinc-800 select-none">
          <span className="hidden md:flex items-center gap-1 text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 pr-1.5 border-r border-zinc-200 dark:border-zinc-800">
            <Ruler className="w-3 h-3 text-zinc-400" />
            {layout.totalWidthMm.toFixed(1)}×{layout.totalHeightMm.toFixed(1)}mm
            {preset && (
              <span className="text-zinc-400 dark:text-zinc-500">
                · {preset.id.split('_')[0].toUpperCase()}
              </span>
            )}
          </span>

          <button
            onClick={() => setZoom(null)}
            title={t(lang, 'fitView')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer transition ${
              zoom === null
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">{t(lang, 'fitView')}</span>
          </button>

          <button
            onClick={() => setZoom((z) => Math.max(0.4, +((z ?? fitZoom) - 0.15).toFixed(2)))}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-[11px] text-zinc-700 dark:text-zinc-200 w-9 text-center">
            {Math.round(effectiveZoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(2.4, +((z ?? fitZoom) + 0.15).toFixed(2)))}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          <button
            onClick={onToggleInspector}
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

      {/* Main Global Paper Artboard Viewport */}
      <div
        ref={viewportRef}
        onWheel={handleWheelZoom}
        className="flex-1 overflow-auto pt-16 pb-5 px-6 flex items-center"
      >
        <div className="mx-auto flex flex-col items-center gap-2.5 shrink-0">
          {/* Multi-Row Switcher (only if > 1 row) */}
          {rows.length > 1 && (
            <div className="flex items-center gap-1.5 mb-1">
              {rows.map((r, i) => (
                <div
                  key={r.id}
                  onClick={() => onSelectRow(r.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] cursor-pointer transition border ${
                    r.id === activeRow?.id
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent font-medium shadow-xs'
                      : 'bg-white/80 dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950'
                  }`}
                >
                  <span>{r.label || `Sample ${i + 1}`}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRow(r.id);
                    }}
                    className="hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              <button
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
                    onChange={(e) => onRenameColumn(col.id, e.target.value)}
                    className="min-w-0 max-w-[125px] bg-white/85 dark:bg-zinc-900/85 hover:bg-white dark:hover:bg-zinc-800 focus:bg-white dark:focus:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-800 focus:border-zinc-400 rounded-md px-2 py-0.5 text-[11px] font-medium text-center text-zinc-800 dark:text-zinc-200 focus:outline-none truncate shadow-2xs"
                  />
                  <button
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
              const isOver = dragOverCell === cellKey;
              const mainLeft = cell.mainImageRectMm.x * pxPerMm;
              const mainTop = cell.mainImageRectMm.y * pxPerMm;
              const mainW = cell.mainImageRectMm.w * pxPerMm;
              const mainH = cell.mainImageRectMm.h * pxPerMm;

              return (
                <React.Fragment key={cellKey}>
                  {/* Main Image */}
                  <div
                    onClick={() => onSelectRow(cell.rowId)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverCell(cellKey);
                    }}
                    onDragLeave={() => setDragOverCell((cur) => (cur === cellKey ? null : cur))}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverCell(null);
                      const file = e.dataTransfer.files?.[0];
                      if (file && file.type.startsWith('image/')) {
                        onUploadCellImage(cell.rowId, cell.colId, file);
                      }
                    }}
                    className={`absolute group overflow-hidden ${
                      isOver ? 'ring-2 ring-zinc-900 ring-offset-1' : ''
                    }`}
                    style={{ left: mainLeft, top: mainTop, width: mainW, height: mainH }}
                  >
                    {cell.image ? (
                      <>
                        <img
                          src={cell.image.dataUrl}
                          alt={cell.image.fileName}
                          draggable={false}
                          className="w-full h-full object-fill select-none block"
                        />

                        {/* Hover Replace Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerCellUpload(cell.rowId, cell.colId);
                          }}
                          title={t(lang, 'replaceHint')}
                          className="absolute top-1.5 right-1.5 z-20 opacity-0 group-hover:opacity-100 transition px-1.5 py-1 rounded-md bg-zinc-950/85 hover:bg-zinc-900 text-white text-[10px] font-medium flex items-center gap-1 cursor-pointer shadow"
                        >
                          <ImagePlus className="w-3 h-3" />
                        </button>

                        {/* PSNR / SSIM Badge */}
                        {cell.metricsText && (
                          <div
                            className="absolute z-10 pointer-events-none font-bold text-white leading-none"
                            style={{
                              left: Math.max(2, 0.7 * pxPerMm),
                              top: Math.max(2, 0.7 * pxPerMm),
                              backgroundColor: 'rgba(9, 9, 11, 0.78)',
                              fontFamily: fontCss,
                              fontSize: Math.max(9.5, fontSizePx * 0.72),
                              padding: `${Math.max(2, pxPerMm * 0.35)}px ${Math.max(4, pxPerMm * 0.6)}px`,
                              borderRadius: 2,
                            }}
                          >
                            {cell.metricsText}
                          </div>
                        )}

                        {/* Interactive Synced ROI Boxes */}
                        {cell.insets.map((ins) => {
                          const rx = ins.roi.x * mainW;
                          const ry = ins.roi.y * mainH;
                          const rw = ins.roi.w * mainW;
                          const rh = ins.roi.h * mainH;
                          const isFocused = ins.roi.id === focusedRoi?.id;
                          return (
                            <div
                              key={ins.roi.id}
                              onPointerDown={(e) =>
                                startRoiDrag(e, 'move', cell.rowId, ins.roi, mainW, mainH)
                              }
                              className="absolute z-20 cursor-move hover:bg-white/10 transition-colors"
                              style={{
                                left: rx,
                                top: ry,
                                width: rw,
                                height: rh,
                                border: `${Math.max(1.5, strokePx)}px solid ${ins.roi.color}`,
                                boxShadow: isFocused ? '0 0 0 1px rgba(255,255,255,0.65)' : undefined,
                              }}
                            >
                              <div
                                onPointerDown={(e) =>
                                  startRoiDrag(e, 'resize', cell.rowId, ins.roi, mainW, mainH)
                                }
                                className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-full cursor-nwse-resize border-2 border-white shadow opacity-0 group-hover:opacity-100 transition"
                                style={{ backgroundColor: ins.roi.color }}
                              />
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <button
                        onClick={() => triggerCellUpload(cell.rowId, cell.colId)}
                        className="w-full h-full bg-zinc-50 hover:bg-zinc-100 border border-dashed border-zinc-300 flex flex-col items-center justify-center gap-1.5 text-zinc-500 hover:text-zinc-900 transition cursor-pointer p-2 text-center"
                      >
                        <ImagePlus className="w-5 h-5" />
                        <span className="text-[11px] font-medium">{t(lang, 'uploadHint')}</span>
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
                        className="absolute z-20 overflow-hidden cursor-pointer"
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

                  {/* Error Residual Heatmap Strip */}
                  {cell.errorMapRectMm && (
                    <div
                      className="absolute overflow-hidden pointer-events-none flex items-center justify-center"
                      style={{
                        left: cell.errorMapRectMm.x * pxPerMm,
                        top: cell.errorMapRectMm.y * pxPerMm,
                        width: cell.errorMapRectMm.w * pxPerMm,
                        height: cell.errorMapRectMm.h * pxPerMm,
                        border: '1px solid #a1a1aa',
                        backgroundColor: '#f4f4f5',
                      }}
                    >
                      {cell.image?.errorMapDataUrl ? (
                        <img
                          src={cell.image.errorMapDataUrl}
                          alt="Error residual"
                          className="w-full h-full object-fill block"
                        />
                      ) : (
                        <span
                          className="text-zinc-600 text-center px-1"
                          style={{ fontFamily: fontCss, fontSize: Math.max(9.5, fontSizePx * 0.78) }}
                        >
                          {cell.isGroundTruth
                            ? `|Pred - GT| (${settings.errorGain.toFixed(1)}×)`
                            : '—'}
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
                  top: (label.baselineYMm - (settings.fontSizePt / MM_TO_PT) * 0.92) * pxPerMm,
                  transform: 'translateX(-50%)',
                  fontFamily: fontCss,
                  fontSize: fontSizePx,
                  lineHeight: 1.1,
                }}
              >
                {label.text}
              </div>
            ))}

            {/* Row Labels */}
            {layout.rowLabels.map((rLabel) => (
              <div
                key={rLabel.rowId}
                className={`absolute pointer-events-none whitespace-nowrap ${
                  rLabel.rowId === activeRowId ? 'text-zinc-950 font-semibold' : 'text-[#14141a]'
                }`}
                style={{
                  left: rLabel.centerXMm * pxPerMm,
                  top: rLabel.centerYMm * pxPerMm,
                  transform: 'translate(-50%, -50%) rotate(-90deg)',
                  fontFamily: fontCss,
                  fontSize: fontSizePx,
                }}
              >
                {rLabel.text}
              </div>
            ))}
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
                  const metricStr = col.isGroundTruth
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
                      <div
                        className="h-32 sm:h-36 w-full bg-zinc-950 relative overflow-hidden"
                        style={{ boxShadow: `inset 0 0 0 2px ${focusedRoi.color}` }}
                      >
                        {img ? (
                          <RoiPatchCanvas
                            src={img.dataUrl}
                            roi={focusedRoi}
                            pixelated={settings.pixelated}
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
