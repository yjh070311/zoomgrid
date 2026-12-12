import React, { useRef } from 'react';
import {
  Code2,
  Download,
  FileCode2,
  FileImage,
  FilePlus2,
  FileText,
  FolderOpen,
  Grid2x2,
  HelpCircle,
  Languages,
  Moon,
  Redo2,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { Lang } from '../types';
import { t } from '../i18n';

interface TopBarProps {
  lang: Lang;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleLang: () => void;
  onOpenGuide: () => void;
  onLoadDemo: (which: 'cv' | 'microscopy') => void;
  onLoadBlankTemplate: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  onSaveJson: () => void;
  onLoadJson: (file: File) => void;
  onExportPdf: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onOpenLatex: () => void;
  exportingFormat: string | null;
}

export const TopBar: React.FC<TopBarProps> = ({
  lang,
  darkMode,
  onToggleDarkMode,
  onToggleLang,
  onOpenGuide,
  onLoadDemo,
  onLoadBlankTemplate,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearAll,
  onSaveJson,
  onLoadJson,
  onExportPdf,
  onExportSvg,
  onExportPng,
  onOpenLatex,
  exportingFormat,
}) => {
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const ghostBtn =
    'flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition cursor-pointer whitespace-nowrap';
  const outlineBtn =
    'flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 shadow-2xs transition cursor-pointer whitespace-nowrap disabled:opacity-50';

  return (
    <header className="h-12 shrink-0 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md px-3.5 flex items-center justify-between gap-2 select-none overflow-x-auto">
      {/* Left: Minimal Brand + Subtle Local Privacy Pill */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center shadow-xs">
            <Grid2x2 className="w-4 h-4 text-white dark:text-zinc-950" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
            {t(lang, 'appName')}
          </span>
        </div>

        <div className="hidden 2xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'localBadge')}</span>
        </div>
      </div>

      {/* Center: Guide + Benchmarks + Project JSON */}
      <div className="flex items-center gap-1 shrink-0">
        <button onClick={onOpenGuide} className={ghostBtn}>
          <HelpCircle className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          <span>{t(lang, 'guideBtn')}</span>
        </button>

        <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

        <button onClick={onLoadBlankTemplate} className={outlineBtn} title={t(lang, 'blankTemplate')}>
          <FilePlus2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{t(lang, 'blankTemplate')}</span>
        </button>

        <button onClick={() => onLoadDemo('cv')} className={ghostBtn}>
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>{t(lang, 'demoCV')}</span>
        </button>

        <button onClick={() => onLoadDemo('microscopy')} className={ghostBtn}>
          <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>{t(lang, 'demoDepth')}</span>
        </button>

        <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label={t(lang, 'undo')}
          title={t(lang, 'undo')}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label={t(lang, 'redo')}
          title={t(lang, 'redo')}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

        <button onClick={onSaveJson} className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer" title={t(lang, 'saveJson')}>
          <Save className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => jsonInputRef.current?.click()}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          title={t(lang, 'loadJson')}
        >
          <FolderOpen className="w-3.5 h-3.5" />
        </button>
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onLoadJson(f);
            e.target.value = '';
          }}
        />
        <button
          onClick={onClearAll}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          title={t(lang, 'clearAll')}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: Theme + Lang + Monochrome Pro Export Group */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button onClick={onToggleLang} className={outlineBtn}>
          <Languages className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          <span>{lang === 'zh' ? 'EN' : '中文'}</span>
        </button>

        <button onClick={onOpenLatex} className={outlineBtn}>
          <Code2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          <span>{t(lang, 'latexCode')}</span>
        </button>

        <button onClick={onExportSvg} disabled={Boolean(exportingFormat)} className={outlineBtn}>
          <FileCode2 className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          <span>{exportingFormat === 'svg' ? '...' : t(lang, 'exportSvg')}</span>
        </button>

        <button onClick={onExportPng} disabled={Boolean(exportingFormat)} className={outlineBtn}>
          <FileImage className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          <span>{exportingFormat === 'png' ? '...' : t(lang, 'exportPng')}</span>
        </button>

        <button
          onClick={onExportPdf}
          disabled={Boolean(exportingFormat)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 shadow-xs disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
        >
          {exportingFormat === 'pdf' ? (
            <Download className="w-3.5 h-3.5 animate-bounce shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{exportingFormat === 'pdf' ? t(lang, 'exporting') : t(lang, 'exportPdf')}</span>
        </button>
      </div>
    </header>
  );
};
