import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
}

/** shadcn/ui & Radix-inspired tactile toggle switch */
export const Switch: React.FC<SwitchProps> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 ${
      checked
        ? 'bg-zinc-900 dark:bg-zinc-100'
        : 'bg-zinc-200 dark:bg-zinc-700'
    }`}
  >
    <span
      className={`pointer-events-none block h-4 w-4 rounded-full shadow-sm transition-transform ${
        checked
          ? 'translate-x-4 bg-white dark:bg-zinc-900'
          : 'translate-x-0.5 bg-white dark:bg-zinc-300'
      }`}
    />
  </button>
);

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (value: T) => void;
  size?: 'xs' | 'sm';
}

/** shadcn/ui & Apple-inspired elevated segmented control */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  size = 'sm',
}: SegmentedControlProps<T>) {
  return (
    <div className="inline-flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-800/90 p-0.5 border border-zinc-200/80 dark:border-zinc-700/70">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-md font-medium transition-all cursor-pointer whitespace-nowrap ${
              size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            } ${
              active
                ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs ring-1 ring-black/5 dark:ring-white/10'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface ToastProps {
  message: string | null;
}

/** Sonner-inspired minimal bottom-right floating toast */
export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 text-xs font-medium shadow-xl ring-1 ring-black/10 dark:ring-white/20 animate-fade-in">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600 shrink-0" />
      <span>{message}</span>
    </div>
  );
};
