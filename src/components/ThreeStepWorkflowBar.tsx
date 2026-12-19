import React from 'react';
import { Check, FileText, Printer, Users } from 'lucide-react';

export interface ThreeStepWorkflowBarProps {
  currentStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2 | 3) => void;
  step1Label?: string;
  step2Label?: string;
  step3Label?: string;
  className?: string;
}

export const ThreeStepWorkflowBar: React.FC<ThreeStepWorkflowBarProps> = ({
  currentStep,
  onStepClick,
  step1Label = 'Pilih Dokumen',
  step2Label = 'Pilih Data',
  step3Label = 'Cetak / Unduh',
  className = '',
}) => {
  const steps: Array<{ num: 1 | 2 | 3; title: string; subtitle: string; icon: React.ReactNode }> = [
    {
      num: 1,
      title: `1. ${step1Label}`,
      subtitle: 'Lihat katalog & contoh asli',
      icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      num: 2,
      title: `2. ${step2Label}`,
      subtitle: 'Pilih siswa/guru atau isi kolom',
      icon: <Users className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      num: 3,
      title: `3. ${step3Label}`,
      subtitle: 'Siap cetak A4/F4 & anti-terpotong',
      icon: <Printer className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <nav
      aria-label="Alur kerja 3 langkah"
      className={`no-print bg-white border border-slate-200 rounded-xl p-2 sm:p-2.5 ${className}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {steps.map((step) => {
          const isCurrent = currentStep === step.num;
          const isDone = currentStep > step.num;
          const interactive = Boolean(onStepClick);

          const classes = isCurrent
            ? 'bg-[#0F294A] text-white border-[#0F294A]'
            : isDone
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100';

          const content = (
            <>
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  isCurrent
                    ? 'bg-amber-400 text-[#0F294A]'
                    : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : step.num}
              </span>
              <span className="min-w-0 text-left">
                <span className="flex items-center gap-1.5 text-xs font-bold leading-tight truncate">
                  {step.icon}
                  <span>{step.title}</span>
                </span>
                <span
                  className={`block text-[10px] leading-tight truncate mt-0.5 ${
                    isCurrent ? 'text-slate-200' : isDone ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {step.subtitle}
                </span>
              </span>
            </>
          );

          if (!interactive) {
            return (
              <div
                key={step.num}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-colors ${classes}`}
              >
                {content}
              </div>
            );
          }

          return (
            <button
              key={step.num}
              type="button"
              onClick={() => onStepClick?.(step.num)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-colors ${classes}`}
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
