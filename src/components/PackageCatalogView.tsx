import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileCheck2,
  Landmark,
  QrCode,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import {
  formatIdrCurrency,
  PROMO_BADGE_TEXT,
  resolvePackagePricing,
  SIPADU_DIGITAL_PACKAGES,
  STORE_PAYMENT_METHODS,
  type SipaduCatalogPackage,
  type SipaduCatalogPackageId,
} from '../../shared/sipaduPackages.ts';
import {
  buildPlanActivationWhatsAppUrl,
  formatPriceIdr,
  SERVICE_FEE_IDR,
  type AppPricingPlan,
} from '../config/pricing.ts';
import { SchoolPricingCards } from './SchoolPricingCards.tsx';
import { CostEfficiencySection } from './CostEfficiencySection.tsx';
import { EasyOrderStepsSection } from './EasyOrderStepsSection.tsx';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton.tsx';
import { SipaduFaqSection } from './SipaduFaqSection.tsx';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';
import { SipaduGuaranteeSection } from './SipaduGuaranteeSection.tsx';

interface PackageCatalogViewProps {
  isAuthenticated: boolean;
  onGoHome: () => void;
  onSelectOrderPackage: (packageId: SipaduCatalogPackageId) => void;
  onSelectSchoolPlan?: (plan: AppPricingPlan) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onNavigatePath: (path: FooterTargetPath, hash?: string) => void;
  onOpenTokenValidation: () => void;
}

export const PackageCatalogView: React.FC<PackageCatalogViewProps> = ({
  isAuthenticated,
  onGoHome,
  onSelectOrderPackage,
  onSelectSchoolPlan,
  onOpenAuth,
  onNavigatePath,
  onOpenTokenValidation,
}) => {
  const [packages, setPackages] = useState<readonly SipaduCatalogPackage[]>(
    SIPADU_DIGITAL_PACKAGES
  );
  const [detailPkg, setDetailPkg] = useState<SipaduCatalogPackage | null>(null);
  const [activationPlan, setActivationPlan] = useState<AppPricingPlan | null>(null);
  const [serverPromoActive, setServerPromoActive] = useState<boolean | null>(null);

  const handleChooseSchoolPlan = (plan: AppPricingPlan) => {
    if (plan.paymentAction.kind === 'qris_modal' && onSelectSchoolPlan) {
      onSelectSchoolPlan(plan);
      return;
    }
    setActivationPlan(plan);
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/store/packages', { method: 'GET', cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: {
            promoActive?: boolean;
            packages?: SipaduCatalogPackage[];
          };
        };
        if (!cancelled && res.ok && json.ok && json.data) {
          if (typeof json.data.promoActive === 'boolean') {
            setServerPromoActive(json.data.promoActive);
          }
          if (Array.isArray(json.data.packages) && json.data.packages.length > 0) {
            setPackages(json.data.packages);
          }
        }
      } catch {
        // Fallback smoothly to shared package configuration
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const promoVisible =
    serverPromoActive !== null
      ? serverPromoActive
      : resolvePackagePricing(packages[0]).promoActive;

  const manualMethods = STORE_PAYMENT_METHODS.filter((m) => m.group === 'MANUAL_TRANSFER');
  const duitkuMethods = STORE_PAYMENT_METHODS.filter((m) => m.group === 'DUITKU_GATEWAY');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="text-base sm:text-lg font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0"
            >
              SIPADU
            </button>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-medium text-slate-600 truncate">
              Katalog Paket Resmi &amp; Checkout Layanan Digital
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-600">
            <a href="#daftar-paket" className="text-[#0B192C] hover:underline whitespace-nowrap">
              Daftar Paket
            </a>
            <a href="#cara-pesan" className="hover:text-[#0B192C] hover:underline whitespace-nowrap">
              Cara Pesan
            </a>
            <a
              href="#cara-pembayaran"
              className="hover:text-[#0B192C] hover:underline whitespace-nowrap"
            >
              Cara Pembayaran
            </a>
            <a href="#faq" className="hover:text-[#0B192C] hover:underline whitespace-nowrap">
              FAQ
            </a>
            <button
              type="button"
              onClick={() => onNavigatePath('/contact')}
              className="hover:text-[#0B192C] hover:underline whitespace-nowrap"
            >
              Hubungi Kami
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex px-3 py-2 text-xs font-semibold text-[#0B192C] hover:underline whitespace-nowrap"
            >
              {isAuthenticated ? 'Workspace' : 'Masuk'}
            </button>
            <a
              href="#daftar-paket"
              className="px-4 py-2 text-xs font-extrabold text-[#0B192C] bg-[#D4AF37] hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              PESAN SEKARANG
            </a>
          </div>
        </div>

        {/* Mobile Quick Links */}
        <div className="md:hidden border-t border-slate-100 bg-slate-50/90 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs">
          <a href="#daftar-paket" className="font-semibold text-[#0B192C] hover:underline whitespace-nowrap shrink-0">
            Daftar Paket
          </a>
          <a href="#cara-pembayaran" className="font-semibold text-slate-600 hover:underline whitespace-nowrap shrink-0">
            Pembayaran
          </a>
          <a href="#faq" className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0">
            FAQ
          </a>
          <button
            type="button"
            onClick={() => onNavigatePath('/contact')}
            className="font-semibold text-slate-600 hover:underline whitespace-nowrap shrink-0"
          >
            Hubungi Kami
          </button>
        </div>
      </header>

      {/* Auto-Expiring End-of-Year 2026 Promo Strip */}
      {promoVisible && (
        <div className="bg-[#0B192C] text-white border-b border-[#D4AF37]/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
              <Tag className="w-4 h-4 shrink-0" />
              <span>{PROMO_BADGE_TEXT}</span>
            </div>
            <p className="text-slate-200">
              Potongan tarif 50% berlaku otomatis pada seluruh paket hingga 31 Desember 2026 pukul
              23.59 WIB.
            </p>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-14">
        {/* Page Heading */}
        <section className="max-w-3xl space-y-3">
          <p className="text-xs font-bold tracking-wider uppercase text-[#059669]">
            Katalog Resmi SIPADU Digital Pendidikan
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0B192C] leading-tight text-balance">
            Pilih Paket Simulasi CAT CPNS &amp; Perangkat Administrasi Sekolah
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Seluruh transaksi diproses langsung melalui sistem tagihan resmi{' '}
            <strong className="text-[#0B192C]">sipadu.my.id</strong> dalam mata uang Rupiah (IDR)
            tanpa pengalihan ke situs eksternal dan tanpa biaya layanan tersembunyi (Biaya Layanan
            Rp 0).
          </p>
        </section>

        {/* 3-Step Easy Order Guide */}
        <EasyOrderStepsSection id="cara-pesan" compact />

        {/* 5 Transparent School Administration Packages Grid */}
        <section id="daftar-paket" className="scroll-mt-24 space-y-6">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Paket Administrasi Sekolah, Guru, Operator &amp; SIAP BOS
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C]">
              5 Pilihan Paket Transparan &amp; Final (Biaya Layanan Rp 0)
            </h2>
            <p className="text-sm text-slate-600">
              Setiap kartu memuat harga final, masa aktif, daftar dokumen yang didapat, serta format
              file yang diterima setelah pembayaran terverifikasi.
            </p>
          </div>
          <SchoolPricingCards onSelectPlan={handleChooseSchoolPlan} />
        </section>

        {/* Secondary Section: 3 CPNS CAT Simulator Packages */}
        <section id="paket-cpns" className="scroll-mt-24 space-y-6 pt-6 border-t border-slate-200">
          <div className="space-y-1 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Layanan Tambahan · Simulasi CAT CPNS
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B192C]">
              Paket Simulasi CAT CPNS (SKD &amp; SKB)
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {packages.map((pkg) => {
            const pricing = resolvePackagePricing(pkg);
            const isHighlighted = Boolean(pkg.featured);

            return (
              <article
                key={pkg.id}
                className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-shadow ${
                  isHighlighted
                    ? 'bg-[#0B192C] text-white border-[#D4AF37] shadow-[0_22px_50px_-20px_rgba(11,25,44,0.45)]'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-current/10">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wide ${
                        isHighlighted ? 'text-[#D4AF37]' : 'text-[#1D4ED8]'
                      }`}
                    >
                      {pkg.category}
                    </span>
                    {isHighlighted && (
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wide uppercase bg-[#D4AF37] text-[#0B192C] whitespace-nowrap">
                        PALING LARIS &amp; HEMAT
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h2
                      className={`text-xl font-bold leading-snug ${
                        isHighlighted ? 'text-white' : 'text-[#0B192C]'
                      }`}
                    >
                      {pkg.name}
                    </h2>
                    <p
                      className={`text-xs font-medium flex items-center gap-1.5 ${
                        isHighlighted ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{pkg.durationLabel}</span>
                    </p>
                  </div>

                  {/* Pricing Block (Auto-switches on 1 Jan 2027) */}
                  <div
                    className={`rounded-xl p-4 border ${
                      isHighlighted
                        ? 'bg-white/5 border-white/15'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    {pricing.promoActive && (
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-[11px] font-semibold ${
                            isHighlighted ? 'text-[#D4AF37]' : 'text-[#059669]'
                          }`}
                        >
                          Promo Akhir Tahun 2026
                        </span>
                        <span
                          className={`text-xs line-through tabular-nums ${
                            isHighlighted ? 'text-slate-400' : 'text-slate-400'
                          }`}
                        >
                          {formatIdrCurrency(pricing.normalPrice)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight ${
                          isHighlighted ? 'text-white' : 'text-[#0B192C]'
                        }`}
                      >
                        {formatIdrCurrency(pricing.activePrice)}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isHighlighted ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {pricing.promoActive
                          ? `Hemat ${pricing.discountPercent}%`
                          : 'Harga Normal Resmi'}
                      </span>
                    </div>
                    <p
                      className={`mt-2 pt-2 border-t text-[11px] italic ${
                        isHighlighted
                          ? 'border-white/10 text-amber-100/90'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      Sekali klik langsung diarahkan ke halaman pembayaran aman.
                    </p>
                  </div>

                  <p
                    className={`text-xs leading-relaxed ${
                      isHighlighted ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {pkg.shortSummary}
                  </p>

                  <ul className="space-y-2 pt-1 text-xs">
                    {pkg.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isHighlighted ? 'text-[#D4AF37]' : 'text-[#059669]'
                          }`}
                        />
                        <span className={isHighlighted ? 'text-slate-200' : 'text-slate-700'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailPkg(pkg)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer ${
                        isHighlighted ? 'text-[#D4AF37]' : 'text-[#1D4ED8]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>Lihat rincian lengkap isi paket</span>
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-current/10">
                  <button
                    type="button"
                    onClick={() => onSelectOrderPackage(pkg.id)}
                    className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold tracking-wide transition-colors cursor-pointer ${
                      isHighlighted
                        ? 'bg-[#D4AF37] hover:bg-amber-300 text-[#0B192C]'
                        : 'bg-[#059669] hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <span>PILIH &amp; BAYAR PAKET INI</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </article>
            );
          })}
          </div>
        </section>

        {/* Cara Pembayaran & Metode Tersedia */}
        <section
          id="cara-pembayaran"
          className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-[#059669]">
                Panduan Transaksi Resmi
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B192C]">
                Cara Pembayaran &amp; Kanal Resmi Tersedia
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Pilih kanal pembayaran melalui Gateway Duitku (Virtual Account, QRIS, E-Wallet)
                maupun Transfer Bank Manual langsung ke rekening pengelola SIPADU Digital
                Pendidikan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectOrderPackage('PAKET_BUNDLING_LENGKAP')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Lanjut ke Halaman Checkout</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C]">
                <QrCode className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Kanal Gateway Duitku (Otomatis &amp; Instan)</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {duitkuMethods.map((m) => (
                  <li key={m.code} className="flex items-start justify-between gap-2 py-1 border-b border-slate-200/70 last:border-b-0">
                    <div>
                      <p className="font-semibold text-[#0B192C]">{m.label}</p>
                      <p className="text-slate-500">{m.description}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#059669] whitespace-nowrap">
                      {m.settlementTime}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B192C]">
                <Landmark className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>Transfer Bank Manual (Rekening Nasional)</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {manualMethods.map((m) => (
                  <li key={m.code} className="flex items-start justify-between gap-2 py-1 border-b border-slate-200/70 last:border-b-0">
                    <div>
                      <p className="font-semibold text-[#0B192C]">{m.label}</p>
                      <p className="text-slate-500">{m.description}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#1D4ED8] whitespace-nowrap">
                      {m.settlementTime}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 text-xs">
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-[#0B192C]">1. Pilih Paket</p>
              <p className="text-slate-600">Klik tombol Pesan Sekarang pada paket yang sesuai.</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-[#0B192C]">2. Isi Alamat &amp; Billing</p>
              <p className="text-slate-600">Lengkapi nama, email aktif, WhatsApp, dan alamat lengkap.</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-[#0B192C]">3. Selesaikan Invoice</p>
              <p className="text-slate-600">Bayar via VA / QRIS / Transfer sesuai kode invoice 24 jam.</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5 space-y-1">
              <p className="font-bold text-[#0B192C]">4. Cek Status &amp; Aktif</p>
              <p className="text-slate-600">Tekan Cek Status Transaksi di invoice atau masuk akun.</p>
            </div>
          </div>
        </section>

        {/* Keunggulan & Jaminan Resmi SIPADU */}
        <SipaduGuaranteeSection compact />

        {/* Simulasi Efisiensi Biaya Sekolah */}
        <CostEfficiencySection id="simulasi-efisiensi" className="max-w-5xl mx-auto w-full" />

        {/* Tanya Jawab (FAQ) Resmi SIPADU */}
        <SipaduFaqSection id="faq" compact className="max-w-4xl mx-auto w-full" />

        {/* Merchant Assurance Strip */}
        <section className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-start sm:items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0" />
            <span>
              Dikelola resmi oleh <strong className="text-[#0B192C]">SIPADU Digital Pendidikan</strong>
              {' · '}Harga yang tertera bersifat final dalam mata uang Rupiah (Biaya Layanan Rp 0).
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigatePath('/terms')}
            className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 text-left sm:text-right"
          >
            Baca Kebijakan Pengembalian Dana →
          </button>
        </section>
      </main>

      {/* Product Detail Modal */}
      {detailPkg && (
        <div
          className="fixed inset-0 z-50 bg-[#0B192C]/70 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-detail-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
            <div className="bg-[#0B192C] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#D4AF37]">
                  {detailPkg.category} · {detailPkg.targetAudience}
                </p>
                <h2 id="pkg-detail-title" className="text-lg sm:text-xl font-bold leading-snug">
                  {detailPkg.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailPkg(null)}
                aria-label="Tutup detail paket"
                className="p-1.5 text-slate-300 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs sm:text-sm">
              {(() => {
                const p = resolvePackagePricing(detailPkg);
                return (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {p.promoActive ? PROMO_BADGE_TEXT : 'Tarif Resmi Layanan'}
                      </p>
                      <div className="flex items-baseline gap-2.5 mt-0.5">
                        <span className="text-2xl font-extrabold text-[#0B192C] tabular-nums">
                          {formatIdrCurrency(p.activePrice)}
                        </span>
                        {p.promoActive && (
                          <span className="text-xs text-slate-400 line-through tabular-nums">
                            {formatIdrCurrency(p.normalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#059669]">Masa Aktif Layanan</p>
                      <p className="text-xs font-bold text-[#0B192C]">{detailPkg.durationLabel}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B192C] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Deskripsi Lengkap Produk</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {detailPkg.fullDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B192C]">
                    Fitur &amp; Cakupan Materi
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {detailPkg.features.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B192C] flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Yang Didapatkan Pembeli</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {detailPkg.deliverables.map((deliv) => (
                      <li key={deliv} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                        <span>{deliv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDetailPkg(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = detailPkg.id;
                  setDetailPkg(null);
                  onSelectOrderPackage(chosen);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg"
              >
                <span>Pesan Sekarang / Beli Paket</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* School Plan Activation Info Modal (Operator / SIAP BOS / Fallback) */}
      {activationPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="activation-plan-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B192C]/75 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-[#0B192C] text-white px-6 py-4 flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  Konfirmasi Paket Resmi SIPADU
                </p>
                <h2 id="activation-plan-title" className="text-base sm:text-lg font-extrabold truncate">
                  {activationPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivationPlan(null)}
                aria-label="Tutup konfirmasi paket"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-700">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-emerald-800">Total Harga Final</p>
                  <p className="text-xs text-slate-600">{activationPlan.durationLabel}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold font-mono text-[#0B192C]">
                    {formatPriceIdr(activationPlan.finalPrice)}
                  </p>
                  <p className="text-[11px] font-semibold text-[#059669]">
                    Biaya Layanan {formatPriceIdr(SERVICE_FEE_IDR)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#0B192C]">Format file diterima setelah bayar:</p>
                <p className="text-xs text-slate-600">{activationPlan.fileFormats.join(' · ')}</p>
              </div>

              <p className="text-xs leading-relaxed text-slate-600">
                Lanjutkan konfirmasi aktivasi {activationPlan.name} melalui WhatsApp resmi admin
                SIPADU untuk menerima invoice &amp; panduan aktivasi instan sekolah Anda.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <a
                  href={buildPlanActivationWhatsAppUrl(activationPlan)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
                >
                  <span>Lanjutkan Aktivasi Resmi</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => setActivationPlan(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <FloatingWhatsAppButton message="Halo Admin SIPADU, saya butuh bantuan memilih atau membayar paket di sipadu.my.id/paket." />

      <SiteFooter
        onNavigatePath={onNavigatePath}
        onOpenTokenValidation={onOpenTokenValidation}
      />
    </div>
  );
};
