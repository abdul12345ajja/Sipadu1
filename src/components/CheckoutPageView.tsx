import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import {
  formatIdrCurrency,
  getCatalogPackageById,
  PROMO_BADGE_TEXT,
  resolvePackagePricing,
  SIPADU_DIGITAL_PACKAGES,
  STORE_PAYMENT_METHODS,
  type SipaduCatalogPackageId,
  type StorePaymentMethodCode,
} from '../../shared/sipaduPackages.ts';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';

interface CheckoutPageViewProps {
  initialPackageId?: SipaduCatalogPackageId | null;
  onBackToCatalog: () => void;
  onGoHome: () => void;
  onOrderCreated: (orderCode: string, invoiceToken: string) => void;
  onNavigatePath: (path: FooterTargetPath, hash?: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

interface BillingFormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
}

const INITIAL_BILLING: BillingFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
};

export const CheckoutPageView: React.FC<CheckoutPageViewProps> = ({
  initialPackageId,
  onBackToCatalog,
  onGoHome,
  onOrderCreated,
  onNavigatePath,
  onOpenAuth,
}) => {
  const [selectedPackageId, setSelectedPackageId] = useState<SipaduCatalogPackageId>(() => {
    const matched = getCatalogPackageById(initialPackageId);
    return matched ? matched.id : 'PAKET_BUNDLING_LENGKAP';
  });

  const [paymentMethodCode, setPaymentMethodCode] =
    useState<StorePaymentMethodCode>('DUITKU_QRIS');
  const [billing, setBilling] = useState<BillingFormState>(INITIAL_BILLING);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePackage = useMemo(
    () => getCatalogPackageById(selectedPackageId) ?? SIPADU_DIGITAL_PACKAGES[2],
    [selectedPackageId]
  );

  const pricing = useMemo(() => resolvePackagePricing(activePackage), [activePackage]);

  const duitkuMethods = useMemo(
    () => STORE_PAYMENT_METHODS.filter((m) => m.group === 'DUITKU_GATEWAY'),
    []
  );
  const manualMethods = useMemo(
    () => STORE_PAYMENT_METHODS.filter((m) => m.group === 'MANUAL_TRANSFER'),
    []
  );

  const updateField = (key: keyof BillingFormState, value: string) => {
    setBilling((prev) => ({
      ...prev,
      [key]: key === 'postalCode' ? value.replace(/\D+/g, '').slice(0, 5) : value,
    }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!agreedTerms) {
      setErrorMsg('Harap menyetujui Syarat & Ketentuan serta Kebijakan Privasi SIPADU.');
      return;
    }

    if (billing.firstName.trim().length < 2 || billing.lastName.trim().length < 1) {
      setErrorMsg('Nama Depan dan Nama Belakang pemesan wajib diisi lengkap.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(billing.email.trim())) {
      setErrorMsg('Alamat Email aktif tidak valid.');
      return;
    }
    const phoneDigits = billing.phone.replace(/[^\d]/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 16) {
      setErrorMsg('Nomor WhatsApp / Telepon aktif wajib diisi (9–15 digit angka).');
      return;
    }
    if (billing.address.trim().length < 8) {
      setErrorMsg('Alamat Lengkap pemesan wajib diisi (minimal 8 karakter).');
      return;
    }
    if (billing.city.trim().length < 2 || billing.province.trim().length < 2) {
      setErrorMsg('Kota/Kabupaten dan Provinsi wajib diisi.');
      return;
    }
    if (!/^\d{5}$/.test(billing.postalCode.trim())) {
      setErrorMsg('Kode Pos wajib terdiri dari tepat 5 digit angka.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/duitku/create-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: activePackage.id,
          paymentMethodCode,
          billing,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          mode?: 'DUITKU_LIVE' | 'MANUAL_FALLBACK';
          fallbackReason?: string;
          order?: { orderCode: string };
          invoiceToken?: string;
          paymentUrl?: string | null;
          vaNumber?: string | null;
          qrString?: string | null;
        };
      };
      if (!res.ok || !json.ok || !json.data?.order?.orderCode || !json.data.invoiceToken) {
        throw new Error(json.error || 'Gagal membuat pesanan transaksi.');
      }

      const orderCode = json.data.order.orderCode;
      const invoiceToken = json.data.invoiceToken;

      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(`sipadu_inv_tok_${orderCode}`, invoiceToken);
        window.sessionStorage.setItem('sipadu_last_invoice_code', orderCode);
        if (json.data.fallbackReason) {
          window.sessionStorage.setItem(
            `sipadu_inv_notice_${orderCode}`,
            json.data.fallbackReason
          );
        }
      }

      const rawPaymentUrl = json.data.paymentUrl || null;
      const hasInlineVaOrQr = Boolean(json.data.vaNumber || json.data.qrString);

      if (
        json.data.mode === 'DUITKU_LIVE' &&
        rawPaymentUrl &&
        !hasInlineVaOrQr &&
        /^https:\/\//i.test(rawPaymentUrl)
      ) {
        window.location.assign(rawPaymentUrl);
        return;
      }

      onOrderCreated(orderCode, invoiceToken);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kendala saat membuat invoice pesanan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali ke Katalog</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="text-base font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0"
            >
              SIPADU Checkout
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#059669]">
              <Lock className="w-3.5 h-3.5" />
              <span>Transaksi Aman di sipadu.my.id</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg whitespace-nowrap"
            >
              Masuk / Daftar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
        <form onSubmit={(e) => void handleSubmitOrder(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Package Switch, Billing Details, Payment Methods */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Confirm Package */}
            <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h1 className="text-lg font-bold text-[#0B192C]">
                  1. Paket Layanan yang Dipesan
                </h1>
                {pricing.promoActive && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#059669]">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Promo Akhir Tahun Aktif</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {SIPADU_DIGITAL_PACKAGES.map((item) => {
                  const p = resolvePackagePricing(item);
                  const selected = item.id === activePackage.id;
                  return (
                    <label
                      key={item.id}
                      className={`cursor-pointer rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'border-[#0B192C] bg-[#0B192C]/[0.03]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="selectedPackage"
                          checked={selected}
                          onChange={() => setSelectedPackageId(item.id)}
                          className="mt-1 accent-[#0B192C]"
                        />
                        <div className="space-y-0.5">
                          <span className="block text-sm font-bold text-[#0B192C]">
                            {item.name}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {item.durationLabel}
                          </span>
                        </div>
                      </div>

                      <div className="text-left sm:text-right pl-6 sm:pl-0 shrink-0">
                        {p.promoActive && (
                          <span className="block text-[11px] text-slate-400 line-through tabular-nums">
                            {formatIdrCurrency(p.normalPrice)}
                          </span>
                        )}
                        <span className="block text-sm font-extrabold text-[#0B192C] tabular-nums">
                          {formatIdrCurrency(p.activePrice)}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Mandatory Billing Details */}
            <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3 space-y-0.5">
                <h2 className="text-lg font-bold text-[#0B192C]">
                  2. Informasi Data Pemesan &amp; Alamat Penagihan (Billing Details)
                </h2>
                <p className="text-xs text-slate-500">
                  Digunakan untuk penerbitan invoice resmi, pengiriman akses paket, dan verifikasi
                  transaksi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">Nama Depan *</span>
                  <input
                    type="text"
                    required
                    value={billing.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    placeholder="Contoh: Ahmad"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">Nama Belakang *</span>
                  <input
                    type="text"
                    required
                    value={billing.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                    placeholder="Contoh: Pratama"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">Email Aktif *</span>
                  <input
                    type="email"
                    required
                    value={billing.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">
                    Nomor WhatsApp / Telepon *
                  </span>
                  <input
                    type="tel"
                    required
                    value={billing.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="font-semibold text-slate-800">Alamat Lengkap *</span>
                  <input
                    type="text"
                    required
                    value={billing.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="Nama jalan, nomor rumah/gedung, RT/RW, kelurahan/kecamatan"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="font-semibold text-slate-800">Kota / Kabupaten *</span>
                  <input
                    type="text"
                    required
                    value={billing.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Contoh: Kab. Serdang Bedagai"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Provinsi *</span>
                    <input
                      type="text"
                      required
                      value={billing.province}
                      onChange={(e) => updateField('province', e.target.value)}
                      placeholder="Sumatera Utara"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-semibold text-slate-800">Kode Pos *</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      required
                      value={billing.postalCode}
                      onChange={(e) => updateField('postalCode', e.target.value)}
                      placeholder="20986"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* Step 3: Payment Method Selection */}
            <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="border-b border-slate-100 pb-3 space-y-0.5">
                <h2 className="text-lg font-bold text-[#0B192C]">
                  3. Pilih Metode Pembayaran Resmi
                </h2>
                <p className="text-xs text-slate-500">
                  Invoice dibuat langsung di dalam portal sipadu.my.id tanpa mengarahkan Anda ke
                  domain luar.
                </p>
              </div>

              {/* Group A: Duitku */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#059669] flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 shrink-0" />
                  <span>Kanal Pembayaran Gateway Duitku (VA / QRIS / E-Wallet)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {duitkuMethods.map((m) => {
                    const active = paymentMethodCode === m.code;
                    return (
                      <label
                        key={m.code}
                        className={`cursor-pointer rounded-xl border p-3.5 flex items-start gap-2.5 text-xs transition-colors ${
                          active
                            ? 'border-[#059669] bg-emerald-50/50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={active}
                          onChange={() => setPaymentMethodCode(m.code)}
                          className="mt-0.5 accent-[#059669]"
                        />
                        <div className="space-y-0.5">
                          <span className="block font-bold text-[#0B192C]">{m.label}</span>
                          <span className="block text-[11px] text-slate-500">{m.settlementTime}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Group B: Manual Bank Transfer */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-[#1D4ED8] flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 shrink-0" />
                  <span>Transfer Bank Manual (BCA / BRI / BNI / Mandiri)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {manualMethods.map((m) => {
                    const active = paymentMethodCode === m.code;
                    return (
                      <label
                        key={m.code}
                        className={`cursor-pointer rounded-xl border p-3.5 flex items-start gap-2.5 text-xs transition-colors ${
                          active
                            ? 'border-[#1D4ED8] bg-blue-50/50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={active}
                          onChange={() => setPaymentMethodCode(m.code)}
                          className="mt-0.5 accent-[#1D4ED8]"
                        />
                        <div className="space-y-0.5">
                          <span className="block font-bold text-[#0B192C]">{m.label}</span>
                          <span className="block text-[11px] text-slate-500">{m.settlementTime}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs">
              <div className="border-b border-slate-200 pb-3">
                <h2 className="text-base font-bold text-[#0B192C]">Ringkasan Pesanan (Order Summary)</h2>
                <p className="text-xs text-slate-500">
                  Pengelola Merchant: SIPADU Digital Pendidikan
                </p>
              </div>

              {pricing.promoActive && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950 font-medium">
                  {PROMO_BADGE_TEXT}
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#0B192C]">{activePackage.name}</p>
                    <p className="text-slate-500">{activePackage.durationLabel}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {pricing.promoActive && (
                      <span className="block text-[11px] text-slate-400 line-through tabular-nums">
                        {formatIdrCurrency(pricing.normalPrice)}
                      </span>
                    )}
                    <span className="font-bold text-[#0B192C] tabular-nums">
                      {formatIdrCurrency(pricing.activePrice)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Harga Paket Aktif</span>
                    <span className="font-semibold tabular-nums">
                      {formatIdrCurrency(pricing.activePrice)}
                    </span>
                  </div>
                  {pricing.promoActive && (
                    <div className="flex items-center justify-between text-[#059669]">
                      <span>Diskon Promo Akhir Tahun ({pricing.discountPercent}%)</span>
                      <span className="font-semibold tabular-nums">
                        -{formatIdrCurrency(pricing.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-semibold tabular-nums">
                      {formatIdrCurrency(pricing.activePrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Biaya Layanan</span>
                    <span className="font-semibold text-[#059669] tabular-nums">
                      {formatIdrCurrency(pricing.serviceFee)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-[#0B192C]">Total Pembayaran (IDR)</span>
                  <span className="text-2xl font-extrabold text-[#0B192C] tabular-nums">
                    {formatIdrCurrency(pricing.totalPrice)}
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 pt-1">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 accent-[#0B192C]"
                />
                <span>
                  Saya telah membaca dan menyetujui{' '}
                  <button
                    type="button"
                    onClick={() => onNavigatePath('/terms')}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Syarat &amp; Ketentuan
                  </button>{' '}
                  serta{' '}
                  <button
                    type="button"
                    onClick={() => onNavigatePath('/privacy-policy')}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Kebijakan Privasi
                  </button>{' '}
                  SIPADU Digital Pendidikan.
                </span>
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B192C] hover:bg-[#162D4D] text-white text-sm font-bold transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses Tagihan Duitku...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>Bayar Sekarang</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>
                  Setelah tombol Bayar Sekarang ditekan, sistem menerbitkan Virtual Account / QRIS /
                  tautan Duitku (atau rekening manual jika mode fallback aktif).
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2 font-bold text-[#0B192C]">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Jaminan Transparansi Layanan</span>
              </div>
              <p>
                Peserta yang mengalami kendala transfer atau membutuhkan konfirmasi aktivasi dapat
                menghubungi tim dukungan di <strong className="text-[#0B192C]">support@sipadu.my.id</strong>.
              </p>
            </div>
          </aside>
        </form>
      </main>

      <SiteFooter onNavigatePath={onNavigatePath} />
    </div>
  );
};
