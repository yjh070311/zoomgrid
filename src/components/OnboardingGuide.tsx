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
}

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({ lang, onClose }) => {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: Images,
      accent: 'from-cyan-500 to-blue-500',
      badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      title: t(lang, 'guideStep1Title'),
      desc: t(lang, 'guideStep1Desc'),
      preview: (
        <div className="grid grid-cols-4 gap-2 p-3 rounded-lg bg-slate-950 border border-slate-800">
          {['Input', 'Baseline', 'Ours', 'GT'].map((name, i) => (
            <div
              key={name}
              className="rounded-md bg-slate-900 border border-dashed border-slate-700 p-2.5 flex flex-col items-center gap-1.5"
            >
              <div
                className={`w-full h-10 rounded ${
                  i === 3
                    ? 'bg-emerald-500/20 border border-emerald-500/40'
                    : i === 2
                      ? 'bg-indigo-500/25 border border-indigo-500/40'
                      : 'bg-slate-800'
                }`}
              />
              <span className="text-[10px] font-mono text-slate-300">{name}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: Crosshair,
      accent: 'from-rose-500 to-amber-500',
      badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      title: t(lang, 'guideStep2Title'),
      desc: t(lang, 'guideStep2Desc'),
      preview: (
        <div className="space-y-2 p-3 rounded-lg bg-slate-950 border border-slate-800">
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-11 rounded bg-slate-800 relative overflow-hidden">
                <div className="absolute left-3 top-2 w-6 h-5 border-2 border-rose-500 rounded-[2px] bg-rose-500/10" />
                <div className="absolute right-2 top-1.5 w-5 h-5 border-2 border-emerald-400 rounded-[2px]" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2 pt-1 border-t border-slate-800/80">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-8 rounded border-2 border-rose-500 bg-slate-900 flex items-center justify-center text-[9px] font-mono text-rose-300"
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
      accent: 'from-indigo-500 to-emerald-500',
      badgeBg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
      title: t(lang, 'guideStep3Title'),
      desc: t(lang, 'guideStep3Desc'),
      preview: (
        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-white">CVPR / IEEE / Nature</div>
            <div className="text-[10px] font-mono text-slate-400">
              175.0 mm · Times New Roman · Vector PDF
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-1 rounded bg-indigo-600 text-white text-[10px] font-semibold">
              .PDF
            </span>
            <span className="px-2 py-1 rounded bg-slate-800 text-sky-300 text-[10px] font-mono border border-slate-700">
              .SVG
            </span>
            <span className="px-2 py-1 rounded bg-slate-800 text-emerald-300 text-[10px] font-mono border border-slate-700">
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
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-white">{t(lang, 'guideWelcomeTitle')}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3 h-3" />
                {t(lang, 'localBadge')}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{t(lang, 'guideWelcomeSub')}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Body */}
        <div className="p-5 space-y-4">
          {/* Step indicators */}
          <div className="flex items-center gap-2">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStep(idx)}
                className={`h-1.5 flex-1 rounded-full transition cursor-pointer ${
                  idx <= step ? 'bg-indigo-500' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cur.accent} flex items-center justify-center shrink-0 shadow-lg`}
            >
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">{cur.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{cur.desc}</p>
            </div>
          </div>

          {cur.preview}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            {t(lang, 'guideSkip')}
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t(lang, 'guidePrev')}
              </button>
            )}

            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                {t(lang, 'guideNext')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {t(lang, 'guideStart')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
