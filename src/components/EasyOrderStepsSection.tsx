import React from 'react';
import { ArrowRight, CheckCircle2, CreditCard, PackageCheck } from 'lucide-react';

interface EasyOrderStepsSectionProps {
  id?: string;
  compact?: boolean;
  onOrderClick?: () => void;
  className?: string;
}

const ORDER_STEPS = [
  {
    number: '1',
    title: 'Pilih Paket',
    description:
      'Klik paket yang dibutuhkan (Perangkat Ajar, Surat/SIAP BOS, atau Paket Lengkap All-in-One).',
    icon: PackageCheck,
  },
  {
    number: '2',
    title: 'Isi Data & Bayar',
    description:
      'Masukkan nama sekolah dan email aktif, lalu bayar aman via QRIS / Virtual Account (Duitku) atau transfer resmi.',
    icon: CreditCard,
  },
  {
    number: '3',
    title: 'Langsung Pakai',
    description:
      'Akun aktif otomatis dan seluruh template siap cetak langsung bisa digunakan.',
    icon: CheckCircle2,
  },
];

export const EasyOrderStepsSection: React.FC<EasyOrderStepsSectionProps> = ({
  id = 'cara-pesan',
  compact = false,
  onOrderClick,
  className = '',
}) => {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-24 space-y-6 ${className}`}
    >
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[#B48A1E]">
          Alur Pemesanan Transparan
        </p>
        <h2
          id={`${id}-heading`}
          className={`${
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
          } font-extrabold tracking-tight text-[#0B192C]`}
        >
          Cara Pesan Mudah (Cukup 3 Langkah)
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Dirancang agar Kepala Sekolah, Guru, maupun Operator dapat memesan dan mengaktifkan
          layanan dalam hitungan detik tanpa kebingungan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {ORDER_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article
              key={step.number}
              className="rounded-2xl border border-amber-200/80 bg-[#FDFBF6] p-6 flex flex-col gap-3 shadow-xs hover:border-[#D4AF37] transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-xl bg-[#0B192C] text-[#D4AF37] font-extrabold text-xl flex items-center justify-center tabular-nums">
                  {step.number}
                </span>
                <Icon className="w-5 h-5 text-[#B48A1E] shrink-0" />
              </div>
              <div className="space-y-1.5 pt-1">
                <h3 className="text-base font-bold text-[#0B192C]">
                  Langkah {step.number} &mdash; {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {onOrderClick && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onOrderClick}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-xl transition-colors shadow-xs"
          >
            <span>PESAN SEKARANG</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </section>
  );
};
