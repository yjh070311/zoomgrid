import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  JOURNAL_PRESETS,
  ROI_PALETTE,
  type ColormapName,
  type CornerPosition,
  type FigureSettings,
  type InsetLayout,
  type JournalPresetId,
  type Lang,
  type MethodColumn,
  type RoiBox,
  type SampleRow,
} from '../types';
import { t } from '../i18n';

interface RightInspectorProps {
  lang: Lang;
  columns: MethodColumn[];
  activeRow: SampleRow | undefined;
  activeRoiId: string | null;
  settings: FigureSettings;
  hasGtColumn: boolean;
  onSelectRoi: (roiId: string) => void;
  onAddRoi: (rowId: string) => void;
  onUpdateRoi: (rowId: string, roiId: string, patch: Partial<RoiBox>) => void;
  onDeleteRoi: (rowId: string, roiId: string) => void;
  onMoveColumn: (colId: string, dir: -1 | 1) => void;
  onDeleteColumn: (colId: string) => void;
  onUpdateSettings: (patch: Partial<FigureSettings>) => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  lang,
  columns,
  activeRow,
  activeRoiId,
  settings,
  hasGtColumn,
  onSelectRoi,
  onAddRoi,
  onUpdateRoi,
  onDeleteRoi,
  onMoveColumn,
  onDeleteColumn,
  onUpdateSettings,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);

  const handlePresetChange = (presetId: JournalPresetId) => {
    const preset = JOURNAL_PRESETS.find((p) => p.id === presetId);
    if (preset && preset.id !== 'custom') {
      onUpdateSettings({
        presetId,
        fontFamily: preset.defaultFont,
        fontSizePt: preset.defaultFontSizePt,
      });
    } else {
      onUpdateSettings({ presetId });
    }
  };

  return (
    <aside className="w-72 shrink-0 border-l border-slate-800 bg-slate-900/90 flex flex-col overflow-hidden select-none">
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* 1. Journal Preset */}
        <section className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            {t(lang, 'journalPreset')}
          </label>
          <select
            value={settings.presetId}
            onChange={(e) => handlePresetChange(e.target.value as JournalPresetId)}
            className="w-full px-2.5 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            {JOURNAL_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {lang === 'zh' ? p.nameZh : p.nameEn}
              </option>
            ))}
          </select>

          {settings.presetId === 'custom' && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-300">{t(lang, 'customWidth')}</span>
              <input
                type="number"
                min={40}
                max={300}
                step={1}
                value={settings.customWidthMm}
                onChange={(e) =>
                  onUpdateSettings({ customWidthMm: Number(e.target.value) || 175 })
                }
                className="w-20 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-right font-mono text-white"
              />
            </div>
          )}
        </section>

        {/* 2. Inset Layout + Pixelated Mode */}
        <section className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            {t(lang, 'insetLayout')}
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'bottom_split', label: t(lang, 'layoutBottom') },
                { id: 'right_stack', label: t(lang, 'layoutRight') },
                { id: 'corner_inset', label: t(lang, 'layoutCorner') },
              ] as Array<{ id: InsetLayout; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => onUpdateSettings({ insetLayout: item.id })}
                className={`py-1.5 px-1 rounded-md border text-[11px] font-medium transition cursor-pointer text-center ${
                  settings.insetLayout === item.id
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                    : 'bg-slate-800/70 border-slate-700/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {settings.insetLayout === 'corner_inset' && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-400">{t(lang, 'cornerPos')}</span>
              <div className="grid grid-cols-4 gap-1">
                {(['tl', 'tr', 'bl', 'br'] as CornerPosition[]).map((pos) => (
                  <button
                    key={pos}
                    onClick={() => onUpdateSettings({ cornerPosition: pos })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase cursor-pointer ${
                      settings.cornerPosition === pos
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Crisp Pixel Toggle */}
          <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/70 cursor-pointer">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{t(lang, 'pixelatedMode')}</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">{t(lang, 'pixelatedDesc')}</div>
            </div>
            <input
              type="checkbox"
              checked={settings.pixelated}
              onChange={(e) => onUpdateSettings({ pixelated: e.target.checked })}
              className="accent-indigo-500 w-4 h-4 shrink-0"
            />
          </label>
        </section>

        {/* 3. Synced ROI Boxes */}
        {activeRow && (
          <section className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-rose-400" />
                {t(lang, 'roiTitle')}
              </span>
              <button
                onClick={() => onAddRoi(activeRow.id)}
                disabled={activeRow.rois.length >= 2}
                title={activeRow.rois.length >= 2 ? t(lang, 'maxRoiHint') : t(lang, 'addRoi')}
                className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 disabled:opacity-35 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>ROI</span>
              </button>
            </div>

            <div className="space-y-2">
              {activeRow.rois.map((roi, idx) => {
                const isSelected = roi.id === activeRoiId;
                return (
                  <div
                    key={roi.id}
                    onClick={() => onSelectRoi(roi.id)}
                    className={`p-2 rounded-lg border transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-slate-800 border-indigo-500/60'
                        : 'bg-slate-800/50 border-slate-700/60 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm border border-white/30"
                          style={{ backgroundColor: roi.color }}
                        />
                        <span className="text-xs font-semibold text-slate-200">
                          ROI #{idx + 1}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRoi(activeRow.id, roi.id);
                        }}
                        className="p-0.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {ROI_PALETTE.map((hex) => (
                        <button
                          key={hex}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateRoi(activeRow.id, roi.id, { color: hex });
                          }}
                          className={`w-4 h-4 rounded-full transition cursor-pointer ${
                            roi.color === hex
                              ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-800 scale-110'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Auto Metrics & Error Heatmap */}
        <section className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            {t(lang, 'metricsTitle')}
          </span>

          {!hasGtColumn && (
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
              {t(lang, 'noGtNotice')}
            </div>
          )}

          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>{t(lang, 'showMetrics')}</span>
            <input
              type="checkbox"
              checked={settings.showMetricsBadge}
              onChange={(e) => onUpdateSettings({ showMetricsBadge: e.target.checked })}
              className="accent-indigo-500 w-3.5 h-3.5"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>{t(lang, 'showErrorMap')}</span>
            <input
              type="checkbox"
              checked={settings.showErrorHeatmap}
              onChange={(e) => onUpdateSettings({ showErrorHeatmap: e.target.checked })}
              className="accent-indigo-500 w-3.5 h-3.5"
            />
          </label>

          {settings.showErrorHeatmap && (
            <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300">{t(lang, 'colormap')}</span>
                <select
                  value={settings.colormap}
                  onChange={(e) =>
                    onUpdateSettings({ colormap: e.target.value as ColormapName })
                  }
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="turbo">Turbo</option>
                  <option value="viridis">Viridis</option>
                  <option value="inferno">Inferno</option>
                </select>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>{t(lang, 'errorGain')}</span>
                  <span className="font-mono text-emerald-300">{settings.errorGain.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={settings.errorGain}
                  onChange={(e) => onUpdateSettings({ errorGain: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          )}
        </section>

        {/* Collapsible Accordion A: Advanced Typography & Spacing */}
        <section className="pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setAdvancedOpen((o) => !o)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              {t(lang, 'advancedTitle')}
            </span>
            {advancedOpen ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {advancedOpen && (
            <div className="mt-2.5 space-y-3 pl-1">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>{t(lang, 'insetScale')}</span>
                  <span className="font-mono text-indigo-300">
                    {Math.round(settings.insetRatio * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={22}
                  max={55}
                  value={Math.round(settings.insetRatio * 100)}
                  onChange={(e) => onUpdateSettings({ insetRatio: Number(e.target.value) / 100 })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>{t(lang, 'strokeWidth')}</span>
                  <span className="font-mono text-indigo-300">
                    {settings.boxLineWidthPt.toFixed(1)} pt
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={3.5}
                  step={0.1}
                  value={settings.boxLineWidthPt}
                  onChange={(e) => onUpdateSettings({ boxLineWidthPt: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                  <span>{t(lang, 'colGap')}</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={settings.colGapMm}
                    onChange={(e) => onUpdateSettings({ colGapMm: Number(e.target.value) || 0 })}
                    className="px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-white"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                  <span>{t(lang, 'rowGap')}</span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    step={0.5}
                    value={settings.rowGapMm}
                    onChange={(e) => onUpdateSettings({ rowGapMm: Number(e.target.value) || 0 })}
                    className="px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-white"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
                  <span>{t(lang, 'insetGap')}</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    step={0.2}
                    value={settings.insetGapMm}
                    onChange={(e) => onUpdateSettings({ insetGapMm: Number(e.target.value) || 0 })}
                    className="px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-white"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-400 block">{t(lang, 'fontFamily')}</span>
                <select
                  value={settings.fontFamily}
                  onChange={(e) =>
                    onUpdateSettings({ fontFamily: e.target.value as 'times' | 'helvetica' })
                  }
                  className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-xs text-white"
                >
                  <option value="times">{t(lang, 'fontTimes')}</option>
                  <option value="helvetica">{t(lang, 'fontHelvetica')}</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>{t(lang, 'fontSize')}</span>
                  <span className="font-mono text-indigo-300">{settings.fontSizePt.toFixed(1)} pt</span>
                </div>
                <input
                  type="range"
                  min={6.5}
                  max={13}
                  step={0.5}
                  value={settings.fontSizePt}
                  onChange={(e) => onUpdateSettings({ fontSizePt: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300">{t(lang, 'labelPos')}</span>
                <div className="flex rounded overflow-hidden border border-slate-700">
                  {(['top', 'bottom'] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => onUpdateSettings({ labelPosition: pos })}
                      className={`px-2 py-0.5 text-[11px] cursor-pointer ${
                        settings.labelPosition === pos
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos === 'top' ? t(lang, 'posTop') : t(lang, 'posBottom')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300">{t(lang, 'prefixStyle')}</span>
                <select
                  value={settings.labelPrefixStyle}
                  onChange={(e) =>
                    onUpdateSettings({
                      labelPrefixStyle: e.target.value as FigureSettings['labelPrefixStyle'],
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-xs text-white"
                >
                  <option value="abc_paren">{t(lang, 'prefixParen')}</option>
                  <option value="abc_dot">{t(lang, 'prefixDot')}</option>
                  <option value="none">{t(lang, 'prefixNone')}</option>
                </select>
              </div>

              <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer">
                <span>{t(lang, 'showRowLabels')}</span>
                <input
                  type="checkbox"
                  checked={settings.showRowLabels}
                  onChange={(e) => onUpdateSettings({ showRowLabels: e.target.checked })}
                  className="accent-indigo-500 w-3.5 h-3.5"
                />
              </label>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300">{t(lang, 'exportDpi')}</span>
                <div className="flex rounded overflow-hidden border border-slate-700">
                  {([300, 600] as const).map((dpi) => (
                    <button
                      key={dpi}
                      onClick={() => onUpdateSettings({ exportDpi: dpi })}
                      className={`px-2.5 py-0.5 text-[11px] font-mono cursor-pointer ${
                        settings.exportDpi === dpi
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {dpi} DPI
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Collapsible Accordion B: Reorder / Delete Columns */}
        <section className="pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setMatrixOpen((o) => !o)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white py-1 cursor-pointer"
          >
            <span>{t(lang, 'matrixManageTitle')}</span>
            {matrixOpen ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {matrixOpen && (
            <div className="mt-2 space-y-1.5">
              {columns.map((col, idx) => (
                <div
                  key={col.id}
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-slate-800/60 border border-slate-700/60 text-xs"
                >
                  <span className="truncate text-slate-200">
                    ({String.fromCharCode(97 + idx)}) {col.label}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => onMoveColumn(col.id, -1)}
                      disabled={idx === 0}
                      title={t(lang, 'moveLeft')}
                      className="p-0.5 text-slate-400 hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onMoveColumn(col.id, 1)}
                      disabled={idx === columns.length - 1}
                      title={t(lang, 'moveRight')}
                      className="p-0.5 text-slate-400 hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDeleteColumn(col.id)}
                      disabled={columns.length <= 1}
                      title={t(lang, 'deleteCol')}
                      className="p-0.5 text-slate-400 hover:text-rose-400 disabled:opacity-25 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="p-2.5 border-t border-slate-800 bg-slate-950/60 text-[10px] text-slate-400 leading-relaxed">
        {t(lang, 'rebuttalTip')}
      </div>
    </aside>
  );
};
