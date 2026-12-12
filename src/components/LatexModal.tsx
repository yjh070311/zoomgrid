import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { Lang } from '../types';
import { t } from '../i18n';

interface LatexModalProps {
  lang: Lang;
  snippet: string;
  widthMm: number;
  heightMm: number;
  onClose: () => void;
}

export const LatexModal: React.FC<LatexModalProps> = ({
  lang,
  snippet,
  widthMm,
  heightMm,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-white">{t(lang, 'latexModalTitle')}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t(lang, 'dimensions')}: {widthMm.toFixed(1)} × {heightMm.toFixed(1)} mm (Vector PDF Ready)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <pre className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
            {snippet}
          </pre>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2 bg-slate-900/60">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            {t(lang, 'close')}
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t(lang, 'copied') : t(lang, 'copyLatex')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
