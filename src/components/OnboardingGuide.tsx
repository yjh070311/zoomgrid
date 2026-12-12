import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crosshair,
  FileText,
  Images,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Lang } from '../types';
import { t } from '../i18n';

interface OnboardingGuideProps {
  lang: Lang;
  onClose: () => void;
  onStartBlank: () => void;
}

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({
  lang,
  onClose,
  onStartBlank,
}) => {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: Images,
      title: t(lang, 'guideStep1Title'),
      desc: t(lang, 'guideStep1Desc'),
      preview: (
        <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
          {['Input', 'Baseline', 'Ours', 'GT'].map((name, i) => (
            <div
              key={name}
              className="rounded-lg bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 flex flex-col items-center gap-1.5 shadow-2xs"
            >
              <div
                className={`w-full h-10 rounded-md ${
                  i === 3
                    ? 'bg-emerald-500/15 border border-emerald-500/35'
                    : i === 2
                      ? 'bg-zinc-900/10 dark:bg-zinc-100/15 border border-zinc-400/40'
                      : 'bg-zinc-100 dark:bg-zinc-800'
                }`}
              />
              <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-300">{name}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: Crosshair,
      title: t(lang, 'guideStep2Title'),
      desc: t(lang, 'guideStep2Desc'),
      preview: (
        <div className="space-y-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 rounded-md bg-zinc-200/80 dark:bg-zinc-800 relative overflow-hidden">
                <div className="absolute left-2.5 top-2 w-6 h-5 border-2 border-red-500 rounded-[2px] bg-red-500/10" />
                <div className="absolute right-2 top-1.5 w-5 h-5 border-2 border-emerald-500 rounded-[2px]" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-8 rounded-md border-2 border-red-500 bg-white dark:bg-zinc-900 flex items-center justify-center text-[10px] font-mono text-zinc-700 dark:text-zinc-200"
              >
                {i === 2 ? '39.9 dB' : i === 3 ? 'GT' : 'Synced'}
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      icon: FileText,
      title: t(lang, 'guideStep3Title'),
      desc: t(lang, 'guideStep3Desc'),
      preview: (
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              CVPR / IEEE / Nature
            </div>
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              175.0 mm · Times New Roman · Vector PDF
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-1 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-[10px] font-semibold">
              .PDF
            </span>
            <span className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono border border-zinc-200 dark:border-zinc-700">
              .SVG
            </span>
            <span className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono border border-zinc-200 dark:border-zinc-700">
              LaTeX
            </span>
          </div>
        </div>
      ),
    },
  ];

  const cur = steps[step];
  const Icon = cur.icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {t(lang, 'guideWelcomeTitle')}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
                <ShieldCheck className="w-3 h-3" />
                {t(lang, 'localBadge')}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {t(lang, 'guideWelcomeSub')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStep(idx)}
                className={`h-1 flex-1 rounded-full transition cursor-pointer ${
                  idx <= step
                    ? 'bg-zinc-900 dark:bg-zinc-100'
                    : 'bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
              <Icon className="w-4.5 h-4.5 text-zinc-900 dark:text-zinc-100" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {cur.title}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{cur.desc}</p>
            </div>
          </div>

          {cur.preview}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex items-center justify-between">
          <button
            onClick={onClose}
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
          >
            {t(lang, 'guideSkip')}
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t(lang, 'guidePrev')}
              </button>
            )}

            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 cursor-pointer"
              >
                {t(lang, 'guideNext')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button
                  onClick={onStartBlank}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  {t(lang, 'guideStartBlank')}
                </button>
                <button
                  onClick={onClose}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t(lang, 'guideStart')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
