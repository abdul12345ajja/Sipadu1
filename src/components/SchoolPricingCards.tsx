import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import {
  APP_PRICING_PLANS,
  formatPriceIdr,
  SERVICE_FEE_IDR,
  type AppPricingPlan,
} from '../config/pricing.ts';

interface SchoolPricingCardsProps {
  /** Called when the user clicks "PILIH & BAYAR PAKET INI" on any card. */
  onSelectPlan: (plan: AppPricingPlan) => void;
  /** Optional subtitle/context line displayed above the cards. */
  compactHeader?: boolean;
}

const PricingCard: React.FC<{
  plan: AppPricingPlan;
  onSelectPlan: (plan: AppPricingPlan) => void;
  wide?: boolean;
}> = ({ plan, onSelectPlan, wide = false }) => {
  const isFeatured = Boolean(plan.featured);

  return (
    <article
      className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-shadow ${
        isFeatured
          ? 'bg-[#0B192C] text-white border-2 border-[#D4AF37] shadow-[0_22px_50px_-20px_rgba(11,25,44,0.45)]'
          : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300 shadow-xs'
      } ${wide ? 'h-full' : ''}`}
    >
      <div className="space-y-5">
        {/* Category + Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-current/10">
          <span
            className={`text-[11px] font-bold uppercase tracking-wide ${
              isFeatured ? 'text-[#D4AF37]' : 'text-[#1D4ED8]'
            }`}
          >
            {plan.category}
          </span>
          {plan.badge && (
            <span
              className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${
                isFeatured
                  ? 'bg-[#D4AF37] text-[#0B192C]'
                  : 'bg-emerald-50 text-[#059669] border border-emerald-200'
              }`}
            >
              {plan.badge}
            </span>
          )}
        </div>

        {/* Name & Audience */}
        <div className="space-y-1.5">
          <h3
            className={`text-lg sm:text-xl font-extrabold leading-snug ${
              isFeatured ? 'text-white' : 'text-[#0B192C]'
            }`}
          >
            {plan.name}
          </h3>
          <p
            className={`text-xs leading-relaxed ${
              isFeatured ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {plan.audience}
          </p>
        </div>

        {/* Final Price & Active Duration */}
        <div
          className={`rounded-xl border p-4 space-y-1 ${
            isFeatured
              ? 'bg-white/5 border-white/15'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={`text-2xl sm:text-3xl font-extrabold font-mono tabular-nums ${
                isFeatured ? 'text-[#D4AF37]' : 'text-[#0B192C]'
              }`}
            >
              {formatPriceIdr(plan.finalPrice)}
            </span>
          </div>
          <p
            className={`text-xs font-semibold ${
              isFeatured ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            Masa aktif: {plan.durationLabel}
          </p>
          <div
            className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] ${
              isFeatured ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {plan.monthlyEquivalent && <span>{plan.monthlyEquivalent}</span>}
            <span className="font-semibold text-[#059669]">
              Biaya Layanan {formatPriceIdr(SERVICE_FEE_IDR)}
            </span>
          </div>
        </div>

        {/* File Formats Delivered */}
        <div className="space-y-2">
          <p
            className={`text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5 ${
              isFeatured ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            <FileCheck2
              className={`w-3.5 h-3.5 shrink-0 ${
                isFeatured ? 'text-[#D4AF37]' : 'text-[#059669]'
              }`}
            />
            <span>Format File yang Diterima Setelah Bayar:</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {plan.fileFormats.map((fmt) => (
              <span
                key={fmt}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                  isFeatured
                    ? 'bg-white/10 text-amber-200 border-white/15'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                }`}
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>

        {/* Specific Document / Feature Checklist */}
        <div className="space-y-2.5">
          <p
            className={`text-[11px] font-bold uppercase tracking-wide ${
              isFeatured ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Daftar Dokumen &amp; Fitur Didapat:
          </p>
          <ul
            className={`space-y-2 text-xs leading-relaxed ${
              isFeatured ? 'text-slate-100' : 'text-slate-700'
            }`}
          >
            {plan.includedItems.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isFeatured ? 'text-[#D4AF37]' : 'text-[#059669]'
                  }`}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Single Clear Primary CTA */}
      <div className="space-y-2 pt-2 border-t border-current/10">
        <button
          type="button"
          onClick={() => onSelectPlan(plan)}
          className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold tracking-wide transition-colors shadow-xs ${
            isFeatured
              ? 'bg-[#D4AF37] hover:bg-amber-300 text-[#0B192C]'
              : 'bg-[#0B192C] hover:bg-[#162D4D] text-white'
          }`}
        >
          <span>{plan.ctaLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
        <p
          className={`text-[11px] text-center leading-relaxed ${
            isFeatured ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {plan.actionNote}
        </p>
      </div>
    </article>
  );
};

export const SchoolPricingCards: React.FC<SchoolPricingCardsProps> = ({
  onSelectPlan,
  compactHeader = false,
}) => {
  const topPlans = APP_PRICING_PLANS.slice(0, 3);
  const bottomPlans = APP_PRICING_PLANS.slice(3, 5);

  return (
    <div className="space-y-6">
      {!compactHeader && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-2.5">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
          <span>
            <strong className="text-[#0B192C]">Harga Final &amp; Transparan:</strong> Tarif sama di
            seluruh halaman website, tanpa biaya tersembunyi (Biaya Layanan{' '}
            <strong className="text-[#059669]">Rp 0</strong>). Seluruh dokumen dibuka penuh tanpa
            watermark setelah pembayaran terverifikasi.
          </span>
        </div>
      )}

      {/* Row 1: Paket Guru, Paket Operator, Paket SIAP BOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {topPlans.map((plan) => (
          <PricingCard key={plan.id} plan={plan} onSelectPlan={onSelectPlan} />
        ))}
      </div>

      {/* Row 2: Paket Administrasi Kepala Sekolah & Paket Lengkap / Sekolah All-in-One */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {bottomPlans.map((plan) => (
          <PricingCard key={plan.id} plan={plan} onSelectPlan={onSelectPlan} wide />
        ))}
      </div>
    </div>
  );
};
