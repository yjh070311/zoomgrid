import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Lock,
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
import { SegmentedControl, Switch } from './ui/Primitives';

interface RightInspectorProps {
  lang: Lang;
  columns: MethodColumn[];
  rows: SampleRow[];
  activeRow: SampleRow | undefined;
  activeRoiId: string | null;
  settings: FigureSettings;
  hasGtColumn: boolean;
  onSelectRow: (rowId: string) => void;
  onRenameRow: (rowId: string, label: string) => void;
  onDeleteRow: (rowId: string) => void;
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
  rows,
  activeRow,
  activeRoiId,
  settings,
  hasGtColumn,
  onSelectRow,
  onRenameRow,
  onDeleteRow,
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

  const selectCls =
    'w-full px-2.5 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400/40';
  const sectionLabelCls =
    'text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';

  return (
    <aside className="w-72 shrink-0 border-l border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-950 flex flex-col overflow-hidden select-none">
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 1. Journal Preset */}
        <section className="space-y-2">
          <label className={`${sectionLabelCls} block`}>{t(lang, 'journalPreset')}</label>
          <select
            value={settings.presetId}
            onChange={(e) => handlePresetChange(e.target.value as JournalPresetId)}
            className={selectCls}
          >
            {JOURNAL_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {lang === 'zh' ? p.nameZh : p.nameEn}
              </option>
            ))}
          </select>

          {settings.presetId === 'custom' && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-zinc-600 dark:text-zinc-300">
                {t(lang, 'customWidth')}
              </span>
              <input
                type="number"
                min={40}
                max={300}
                step={1}
                value={settings.customWidthMm}
                onChange={(e) =>
                  onUpdateSettings({ customWidthMm: Number(e.target.value) || 175 })
                }
                className="w-20 px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-right font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
          )}
        </section>

        {/* 2. Inset Layout + Pixelated Mode */}
        <section className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
          <label className={`${sectionLabelCls} block`}>{t(lang, 'insetLayout')}</label>
          <div className="w-full flex">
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

          {settings.insetLayout === 'corner_inset' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t(lang, 'cornerPos')}
                </span>
                <SegmentedControl<CornerPosition>
                  value={settings.cornerPosition}
                  onChange={(v) => onUpdateSettings({ cornerPosition: v })}
                  size="xs"
                  options={[
                    { value: 'tl', label: 'TL' },
                    { value: 'tr', label: 'TR' },
                    { value: 'bl', label: 'BL' },
                    { value: 'br', label: 'BR' },
                  ]}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                <span>{t(lang, 'showConnectors')}</span>
                <Switch
                  checked={settings.showConnectors}
                  onChange={(v) => onUpdateSettings({ showConnectors: v })}
                  ariaLabel={t(lang, 'showConnectors')}
                />
              </div>
            </div>
          )}

          {/* Crisp Pixel Switch Card */}
          <div className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800">
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{t(lang, 'pixelatedMode')}</span>
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                {t(lang, 'pixelatedDesc')}
              </div>
            </div>
            <Switch
              checked={settings.pixelated}
              onChange={(v) => onUpdateSettings({ pixelated: v })}
              ariaLabel={t(lang, 'pixelatedMode')}
            />
          </div>

          {/* Lock ROI Aspect Ratio */}
          <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-zinc-50/70 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/80">
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100 flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-zinc-500 dark:text-zinc-400 shrink-0" />
                <span>{t(lang, 'lockRoiAspect')}</span>
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                {t(lang, 'lockRoiAspectDesc')}
              </div>
            </div>
            <Switch
              checked={settings.lockRoiAspect}
              onChange={(v) => onUpdateSettings({ lockRoiAspect: v })}
              ariaLabel={t(lang, 'lockRoiAspect')}
            />
          </div>
        </section>

        {/* 3. Synced ROI Boxes */}
        {activeRow && (
          <section className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center justify-between">
              <span className={`${sectionLabelCls} flex items-center gap-1.5`}>
                <Crosshair className="w-3.5 h-3.5 text-zinc-500" />
                {t(lang, 'roiTitle')}
              </span>
              <button
                onClick={() => onAddRoi(activeRow.id)}
                disabled={activeRow.rois.length >= 2}
                title={activeRow.rois.length >= 2 ? t(lang, 'maxRoiHint') : t(lang, 'addRoi')}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 disabled:opacity-35 cursor-pointer"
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
                    className={`p-2.5 rounded-xl border transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-zinc-50 dark:bg-zinc-900 border-zinc-400 dark:border-zinc-600 shadow-2xs'
                        : 'bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full ring-1 ring-black/15"
                          style={{ backgroundColor: roi.color }}
                        />
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          ROI #{idx + 1}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRoi(activeRow.id, roi.id);
                        }}
                        className="p-0.5 text-zinc-400 hover:text-rose-500 cursor-pointer"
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
                              ? 'ring-2 ring-zinc-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-zinc-900 scale-105'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {activeRow.rois.length > 0 && (
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 leading-snug">
                {t(lang, 'roiKeyboardHint')}
              </p>
            )}
          </section>
        )}

        {/* 4. Auto Metrics & Error Heatmap */}
        <section className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
          <span className={`${sectionLabelCls} flex items-center gap-1.5`}>
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {t(lang, 'metricsTitle')}
          </span>

          {!hasGtColumn && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
              {t(lang, 'noGtNotice')}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-200">
            <span>{t(lang, 'showMetrics')}</span>
            <Switch
              checked={settings.showMetricsBadge}
              onChange={(v) => onUpdateSettings({ showMetricsBadge: v })}
              ariaLabel={t(lang, 'showMetrics')}
            />
          </div>

          {settings.showMetricsBadge && (
            <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'psnrChannel')}
                </span>
                <SegmentedControl<'rgb' | 'y'>
                  value={settings.psnrChannel}
                  onChange={(v) => onUpdateSettings({ psnrChannel: v })}
                  size="xs"
                  options={[
                    { value: 'rgb', label: t(lang, 'channelRgb') },
                    { value: 'y', label: t(lang, 'channelY') },
                  ]}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'metricsPos')}
                </span>
                <SegmentedControl<CornerPosition>
                  value={settings.metricsPosition}
                  onChange={(v) => onUpdateSettings({ metricsPosition: v })}
                  size="xs"
                  options={[
                    { value: 'tl', label: 'TL' },
                    { value: 'tr', label: 'TR' },
                    { value: 'bl', label: 'BL' },
                    { value: 'br', label: 'BR' },
                  ]}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-200">
            <span>{t(lang, 'showErrorMap')}</span>
            <Switch
              checked={settings.showErrorHeatmap}
              onChange={(v) => onUpdateSettings({ showErrorHeatmap: v })}
              ariaLabel={t(lang, 'showErrorMap')}
            />
          </div>

          {settings.showErrorHeatmap && (
            <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'colormap')}
                </span>
                <select
                  value={settings.colormap}
                  onChange={(e) =>
                    onUpdateSettings({ colormap: e.target.value as ColormapName })
                  }
                  className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <option value="turbo">Turbo</option>
                  <option value="viridis">Viridis</option>
                  <option value="inferno">Inferno</option>
                </select>
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300 mb-1.5">
                  <span>{t(lang, 'errorGain')}</span>
                  <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                    {settings.errorGain.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={settings.errorGain}
                  onChange={(e) => onUpdateSettings({ errorGain: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          )}
        </section>

        {/* Collapsible Accordion A: Advanced Typography & Spacing */}
        <section className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
          <button
            onClick={() => setAdvancedOpen((o) => !o)}
            className="w-full flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
              {t(lang, 'advancedTitle')}
            </span>
            {advancedOpen ? (
              <ChevronDown className="w-4 h-4 text-zinc-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            )}
          </button>

          {advancedOpen && (
            <div className="mt-3 space-y-3.5 pl-0.5">
              <div>
                <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300 mb-1.5">
                  <span>{t(lang, 'insetScale')}</span>
                  <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                    {Math.round(settings.insetRatio * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={22}
                  max={55}
                  value={Math.round(settings.insetRatio * 100)}
                  onChange={(e) => onUpdateSettings({ insetRatio: Number(e.target.value) / 100 })}
                  className="w-full studio-slider"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300 mb-1.5">
                  <span>{t(lang, 'strokeWidth')}</span>
                  <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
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
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: t(lang, 'colGap'), val: settings.colGapMm, key: 'colGapMm' as const, step: 0.5 },
                  { label: t(lang, 'rowGap'), val: settings.rowGapMm, key: 'rowGapMm' as const, step: 0.5 },
                  { label: t(lang, 'insetGap'), val: settings.insetGapMm, key: 'insetGapMm' as const, step: 0.2 },
                ].map((f) => (
                  <label key={f.key} className="flex flex-col gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                    <span>{f.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      step={f.step}
                      value={f.val}
                      onChange={(e) =>
                        onUpdateSettings({ [f.key]: Number(e.target.value) || 0 })
                      }
                      className="px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">
                  {t(lang, 'fontFamily')}
                </span>
                <select
                  value={settings.fontFamily}
                  onChange={(e) =>
                    onUpdateSettings({ fontFamily: e.target.value as 'times' | 'helvetica' })
                  }
                  className={selectCls}
                >
                  <option value="times">{t(lang, 'fontTimes')}</option>
                  <option value="helvetica">{t(lang, 'fontHelvetica')}</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-300 mb-1.5">
                  <span>{t(lang, 'fontSize')}</span>
                  <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                    {settings.fontSizePt.toFixed(1)} pt
                  </span>
                </div>
                <input
                  type="range"
                  min={6.5}
                  max={13}
                  step={0.5}
                  value={settings.fontSizePt}
                  onChange={(e) => onUpdateSettings({ fontSizePt: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'labelPos')}
                </span>
                <SegmentedControl<'top' | 'bottom'>
                  value={settings.labelPosition}
                  onChange={(v) => onUpdateSettings({ labelPosition: v })}
                  size="xs"
                  options={[
                    { value: 'top', label: t(lang, 'posTop') },
                    { value: 'bottom', label: t(lang, 'posBottom') },
                  ]}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'prefixStyle')}
                </span>
                <select
                  value={settings.labelPrefixStyle}
                  onChange={(e) =>
                    onUpdateSettings({
                      labelPrefixStyle: e.target.value as FigureSettings['labelPrefixStyle'],
                    })
                  }
                  className="px-2 py-1 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <option value="abc_paren">{t(lang, 'prefixParen')}</option>
                  <option value="abc_dot">{t(lang, 'prefixDot')}</option>
                  <option value="none">{t(lang, 'prefixNone')}</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                <span>{t(lang, 'showRowLabels')}</span>
                <Switch
                  checked={settings.showRowLabels}
                  onChange={(v) => onUpdateSettings({ showRowLabels: v })}
                  ariaLabel={t(lang, 'showRowLabels')}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {t(lang, 'exportDpi')}
                </span>
                <SegmentedControl<'300' | '600'>
                  value={String(settings.exportDpi) as '300' | '600'}
                  onChange={(v) => onUpdateSettings({ exportDpi: Number(v) as 300 | 600 })}
                  size="xs"
                  options={[
                    { value: '300', label: '300 DPI' },
                    { value: '600', label: '600 DPI' },
                  ]}
                />
              </div>
            </div>
          )}
        </section>

        {/* Collapsible Accordion B: Manage Columns */}
        <section className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
          <button
            onClick={() => setMatrixOpen((o) => !o)}
            className="w-full flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white py-1 cursor-pointer"
          >
            <span>{t(lang, 'matrixManageTitle')}</span>
            {matrixOpen ? (
              <ChevronDown className="w-4 h-4 text-zinc-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-zinc-400" />
            )}
          </button>

          {matrixOpen && (
            <div className="mt-2 space-y-3">
              <div className="space-y-1.5">
                {columns.map((col, idx) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 text-xs"
                  >
                    <span className="truncate text-zinc-700 dark:text-zinc-200">
                      ({String.fromCharCode(97 + idx)}) {col.label}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveColumn(col.id, -1)}
                        disabled={idx === 0}
                        aria-label={t(lang, 'moveLeft')}
                        title={t(lang, 'moveLeft')}
                        className="p-0.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveColumn(col.id, 1)}
                        disabled={idx === columns.length - 1}
                        aria-label={t(lang, 'moveRight')}
                        title={t(lang, 'moveRight')}
                        className="p-0.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteColumn(col.id)}
                        disabled={columns.length <= 1}
                        aria-label={t(lang, 'deleteCol')}
                        title={t(lang, 'deleteCol')}
                        className="p-0.5 text-zinc-400 hover:text-rose-500 disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                {rows.map((row, idx) => (
                  <div
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg border text-xs cursor-pointer ${
                      row.id === activeRow?.id
                        ? 'bg-zinc-100/90 dark:bg-zinc-800/80 border-zinc-300 dark:border-zinc-700'
                        : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200/70 dark:border-zinc-800'
                    }`}
                  >
                    <input
                      type="text"
                      value={row.label}
                      placeholder={t(lang, 'rowPlaceholder')}
                      aria-label={`${t(lang, 'rowPlaceholder')} ${idx + 1}`}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onRenameRow(row.id, e.target.value)}
                      className="min-w-0 flex-1 bg-transparent text-xs text-zinc-800 dark:text-zinc-100 focus:outline-none focus:bg-white dark:focus:bg-zinc-950 rounded px-1 py-0.5"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRow(row.id);
                      }}
                      disabled={rows.length <= 1}
                      aria-label={t(lang, 'deleteRow')}
                      title={t(lang, 'deleteRow')}
                      className="p-0.5 text-zinc-400 hover:text-rose-500 disabled:opacity-25 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/50 text-[10px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
        {t(lang, 'rebuttalTip')}
      </div>
    </aside>
  );
};
