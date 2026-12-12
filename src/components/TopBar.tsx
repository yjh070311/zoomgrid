import React, { useRef } from 'react';
import {
  Code2,
  Download,
  FileCode2,
  FileImage,
  FileText,
  FolderOpen,
  Grid2x2,
  HelpCircle,
  Languages,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Lang } from '../types';
import { t } from '../i18n';

interface TopBarProps {
  lang: Lang;
  onToggleLang: () => void;
  onOpenGuide: () => void;
  onLoadDemo: (which: 'cv' | 'depth') => void;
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
  onToggleLang,
  onOpenGuide,
  onLoadDemo,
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

  return (
    <header className="h-12 shrink-0 border-b border-slate-800 bg-slate-900/95 px-3 flex items-center justify-between gap-2 select-none overflow-x-auto">
      {/* Left: Brand + Privacy Pill */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7.5 h-7.5 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Grid2x2 className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white whitespace-nowrap">
            {t(lang, 'appName')}
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-medium whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{t(lang, 'localBadge')}</span>
        </div>
      </div>

      {/* Center: Guide + Demos + JSON */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onOpenGuide}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border border-indigo-500/35 transition cursor-pointer whitespace-nowrap"
        >
          <HelpCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span>{t(lang, 'guideBtn')}</span>
        </button>

        <button
          onClick={() => onLoadDemo('cv')}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{t(lang, 'demoCV')}</span>
        </button>

        <button
          onClick={() => onLoadDemo('depth')}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>{t(lang, 'demoDepth')}</span>
        </button>

        <div className="w-px h-4 bg-slate-800 mx-0.5" />

        <button
          onClick={onSaveJson}
          className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          title={t(lang, 'saveJson')}
        >
          <Save className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => jsonInputRef.current?.click()}
          className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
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
          className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
          title={t(lang, 'clearAll')}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: Lang + Exports */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onToggleLang}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 transition cursor-pointer whitespace-nowrap"
        >
          <Languages className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'zh' ? 'EN' : '中文'}</span>
        </button>

        <button
          onClick={onOpenLatex}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer whitespace-nowrap"
        >
          <Code2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{t(lang, 'latexCode')}</span>
        </button>

        <button
          onClick={onExportSvg}
          disabled={Boolean(exportingFormat)}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
        >
          <FileCode2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>{exportingFormat === 'svg' ? '...' : t(lang, 'exportSvg')}</span>
        </button>

        <button
          onClick={onExportPng}
          disabled={Boolean(exportingFormat)}
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
        >
          <FileImage className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{exportingFormat === 'png' ? '...' : t(lang, 'exportPng')}</span>
        </button>

        <button
          onClick={onExportPdf}
          disabled={Boolean(exportingFormat)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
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
