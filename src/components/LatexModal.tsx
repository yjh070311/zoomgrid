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
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t(lang, 'latexModalTitle')}
            </h3>
            <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              {t(lang, 'dimensions')}: {widthMm.toFixed(1)} × {heightMm.toFixed(1)} mm · Vector PDF Ready
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-100 border border-zinc-800 text-xs font-mono overflow-x-auto leading-relaxed">
            {snippet}
          </pre>
        </div>

        <div className="px-5 py-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2 bg-zinc-50/70 dark:bg-zinc-950/60">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {t(lang, 'close')}
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t(lang, 'copied') : t(lang, 'copyLatex')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
