import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  KeyRound,
  Landmark,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatIdrCurrency } from '../../shared/sipaduPackages.ts';
import { SiteFooter, type FooterTargetPath } from './SiteFooter.tsx';

interface InvoiceOrderPayload {
  orderCode: string;
  packageId: string;
  packageName: string;
  durationLabel: string;
  unitNormalPrice: number;
  unitActivePrice: number;
  promoApplied: boolean;
  promoLabel: string | null;
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
  paymentMethodCode: string;
  paymentMethodLabel: string;
  paymentProviderGroup: 'MANUAL_TRANSFER' | 'DUITKU_GATEWAY';
  destinationAccountNumber: string;
  destinationAccountName: string;
  destinationBankLabel: string;
  paymentUrl?: string | null;
  duitkuReference?: string | null;
  duitkuEnv?: 'sandbox' | 'production' | null;
  issuedAccessToken?: string | null;
  activatedTokens?: {
    cpnsToken?: string | null;
    skbToken?: string | null;
    sipaduToken?: string | null;
  } | null;
  billing: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
  };
  status: 'PENDING' | 'PAID' | 'EXPIRED';
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
}

interface InvoicePageViewProps {
  orderCode: string;
  initialInvoiceToken?: string | null;
  onBackToCatalog: () => void;
  onGoHome: () => void;
  onNavigatePath: (path: FooterTargetPath, hash?: string) => void;
}

function formatRemainingCountdown(expiresAtIso: string, nowMs: number): string {
  const diff = Date.parse(expiresAtIso) - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) return '00:00:00';
  const totalSec = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export const InvoicePageView: React.FC<InvoicePageViewProps> = ({
  orderCode,
  initialInvoiceToken,
  onBackToCatalog,
  onGoHome,
  onNavigatePath,
}) => {
  const [invoiceToken, setInvoiceToken] = useState<string>(() => {
    if (initialInvoiceToken) return initialInvoiceToken;
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(`sipadu_inv_tok_${orderCode}`) || '';
    }
    return '';
  });

  const [order, setOrder] = useState<InvoiceOrderPayload | null>(null);
  const [instructions, setInstructions] = useState<string[]>([]);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'acc' | 'amount' | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(`sipadu_inv_notice_${orderCode}`) || null;
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setFallbackNotice(window.sessionStorage.getItem(`sipadu_inv_notice_${orderCode}`) || null);
    }
  }, [orderCode]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const fetchInvoice = useCallback(
    async (isManualCheck: boolean) => {
      if (isManualCheck) setChecking(true);
      else setLoading(true);
      setErrorMsg(null);
      try {
        const storedTok =
          invoiceToken ||
          (typeof window !== 'undefined'
            ? window.sessionStorage.getItem(`sipadu_inv_tok_${orderCode}`) || ''
            : '');

        const res = isManualCheck
          ? await fetch('/api/store/check-status', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ orderCode, invoiceToken: storedTok }),
            })
          : await fetch(
              `/api/store/invoice/${encodeURIComponent(orderCode)}${
                storedTok ? `?invoiceToken=${encodeURIComponent(storedTok)}` : ''
              }`,
              { method: 'GET', cache: 'no-store' }
            );

        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: {
            order: InvoiceOrderPayload;
            invoiceToken?: string;
            instructions?: string[];
            qrImageUrl?: string | null;
            statusMessage?: string;
            checkedAt?: string;
          };
        };

        if (!res.ok || !json.ok || !json.data?.order) {
          throw new Error(json.error || `Invoice ${orderCode} tidak ditemukan.`);
        }

        setOrder(json.data.order);
        setInstructions(json.data.instructions || []);
        setQrImageUrl(json.data.qrImageUrl || null);
        setStatusMessage(json.data.statusMessage || '');
        setCheckedAt(json.data.checkedAt || new Date().toISOString());
        if (json.data.invoiceToken) {
          setInvoiceToken(json.data.invoiceToken);
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(
              `sipadu_inv_tok_${json.data.order.orderCode}`,
              json.data.invoiceToken
            );
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data invoice.');
      } finally {
        setLoading(false);
        setChecking(false);
      }
    },
    [orderCode, invoiceToken]
  );

  useEffect(() => {
    void fetchInvoice(false);
  }, [orderCode]);

  const handleCopy = async (text: string, key: 'code' | 'acc' | 'amount') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard permission denials
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Katalog Paket</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="text-base font-extrabold tracking-tight text-[#0B192C] whitespace-nowrap shrink-0"
            >
              SIPADU Invoice
            </button>
          </div>
          <span className="text-xs font-mono font-bold text-[#0B192C] truncate">
            {orderCode}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-sm text-slate-600">
            <Loader2 className="w-6 h-6 animate-spin text-[#0B192C]" />
            <span>Memuat detail invoice {orderCode}...</span>
          </div>
        ) : errorMsg || !order ? (
          <div className="rounded-2xl bg-white border border-red-200 p-8 space-y-4 text-center">
            <XCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h1 className="text-lg font-bold text-[#0B192C]">Invoice Tidak Dapat Dimuat</h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {errorMsg || 'Data invoice tidak tersedia.'}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] rounded-lg"
              >
                Kembali ke Katalog Paket
              </button>
              <button
                type="button"
                onClick={() => onNavigatePath('/contact')}
                className="px-4 py-2 text-xs font-semibold text-[#0B192C] border border-slate-300 rounded-lg"
              >
                Hubungi Support
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Status Header Banner */}
            <section
              className={`rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                order.status === 'PAID'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : order.status === 'EXPIRED'
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-[#0B192C] border-[#D4AF37]/40 text-white'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                  {order.status === 'PAID' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#D4AF37]" />
                  )}
                  <span>
                    Status Transaksi:{' '}
                    {order.status === 'PAID'
                      ? 'LUNAS / TERVERIFIKASI'
                      : order.status === 'EXPIRED'
                        ? 'KEDALUWARSA'
                        : 'MENUNGGU PEMBAYARAN'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  Kode Pesanan: {order.orderCode}
                </h1>
                <p
                  className={`text-xs ${
                    order.status === 'PENDING' ? 'text-slate-300' : 'text-current/80'
                  }`}
                >
                  {statusMessage}
                </p>
              </div>

              {order.status === 'PENDING' && (
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-left sm:text-right shrink-0">
                  <span className="block text-[11px] text-[#D4AF37] font-semibold">
                    Batas Waktu Pembayaran (24 Jam)
                  </span>
                  <span className="block text-2xl font-mono font-extrabold text-white tabular-nums">
                    {formatRemainingCountdown(order.expiresAt, nowMs)}
                  </span>
                </div>
              )}
            </section>

            {order.status === 'PENDING' && fallbackNotice && !order.paymentUrl && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <strong className="font-bold">Mode Transfer Manual Aktif: </strong>
                <span>{fallbackNotice}</span>
              </div>
            )}

            {/* Main Invoice Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Destination Account / VA / QRIS Card */}
              <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-[#0B192C] flex items-center gap-2">
                    {order.paymentMethodCode === 'DUITKU_QRIS' ? (
                      <QrCode className="w-4 h-4 text-[#059669]" />
                    ) : (
                      <Landmark className="w-4 h-4 text-[#1D4ED8]" />
                    )}
                    <span>Tujuan Pembayaran Resmi</span>
                  </h2>
                  <span className="text-xs font-semibold text-[#1D4ED8]">
                    {order.paymentMethodLabel}
                  </span>
                </div>

                {/* Amount Box */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs font-medium text-slate-500">
                      Total Tagihan yang Harus Dibayar
                    </span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-[#0B192C] tabular-nums">
                      {formatIdrCurrency(order.totalAmount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(String(order.totalAmount), 'amount')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B192C] hover:bg-slate-100 shrink-0"
                  >
                    {copiedKey === 'amount' ? (
                      <Check className="w-3.5 h-3.5 text-[#059669]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'amount' ? 'Disalin' : 'Salin Nominal'}</span>
                  </button>
                </div>

                {/* Account Number / VA / QR Image */}
                {order.paymentMethodCode === 'DUITKU_QRIS' && qrImageUrl ? (
                  <div className="rounded-xl border border-slate-200 p-5 flex flex-col items-center text-center gap-3">
                    <img
                      src={qrImageUrl}
                      alt={`Kode QRIS Pembayaran ${order.orderCode}`}
                      className="w-56 h-56 border border-slate-200 rounded-lg bg-white p-2"
                    />
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-[#0B192C]">{order.destinationAccountName}</p>
                      <p className="text-slate-500 font-mono">Ref: {order.orderCode}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-slate-500">Bank / Kanal Tujuan</span>
                        <span className="text-sm font-bold text-[#0B192C]">
                          {order.destinationBankLabel}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-slate-500">Atas Nama</span>
                        <span className="font-semibold text-[#0B192C]">
                          {order.destinationAccountName}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <span className="block text-slate-500">
                          {order.paymentProviderGroup === 'DUITKU_GATEWAY'
                            ? 'Nomor Virtual Account / Tagihan'
                            : 'Nomor Rekening Tujuan'}
                        </span>
                        <span className="text-lg sm:text-xl font-mono font-extrabold text-[#0B192C] tracking-wide">
                          {order.destinationAccountNumber}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(order.destinationAccountNumber, 'acc')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-[#0B192C] hover:bg-slate-100 shrink-0"
                      >
                        {copiedKey === 'acc' ? (
                          <Check className="w-3.5 h-3.5 text-[#059669]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === 'acc' ? 'Disalin' : 'Salin Nomor'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Hosted Duitku Payment Link (when Duitku returned paymentUrl) */}
                {order.status === 'PENDING' &&
                  order.paymentUrl &&
                  /^https:\/\//i.test(order.paymentUrl) && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[#0B192C]">
                          Pembayaran Terhubung ke Gateway Duitku
                        </p>
                        <p className="text-slate-600">
                          Klik tombol di samping untuk menyelesaikan pembayaran langsung melalui
                          halaman aman Duitku.
                        </p>
                      </div>
                      <a
                        href={order.paymentUrl}
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0B192C] hover:bg-[#162D4D] text-white font-bold whitespace-nowrap shrink-0"
                      >
                        <span>Buka Halaman Pembayaran Duitku</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                {/* Activated Access Tokens Panel (shown automatically once PAID) */}
                {order.status === 'PAID' &&
                  (order.issuedAccessToken ||
                    order.activatedTokens?.cpnsToken ||
                    order.activatedTokens?.skbToken ||
                    order.activatedTokens?.sipaduToken) && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-2.5 text-xs">
                      <div className="flex items-center gap-2 font-bold text-emerald-950">
                        <KeyRound className="w-4 h-4 text-[#059669] shrink-0" />
                        <span>Akses Layanan Aktif &amp; Kode Token Peserta</span>
                      </div>
                      <p className="text-emerald-900">
                        Pembayaran telah dikonfirmasi lunas. Gunakan kode token berikut pada menu
                        Validasi Token / Ruang Ujian SKD / Ruang SKB / Workspace SIPADU:
                      </p>
                      <div className="space-y-1.5 font-mono">
                        {order.activatedTokens?.cpnsToken && (
                          <div className="bg-white border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                            <span className="text-slate-600">Token CAT SKD CPNS:</span>
                            <span className="font-bold text-[#0B192C] select-all">
                              {order.activatedTokens.cpnsToken}
                            </span>
                          </div>
                        )}
                        {order.activatedTokens?.skbToken && (
                          <div className="bg-white border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                            <span className="text-slate-600">Token CAT SKB HOTS:</span>
                            <span className="font-bold text-[#0B192C] select-all">
                              {order.activatedTokens.skbToken}
                            </span>
                          </div>
                        )}
                        {order.activatedTokens?.sipaduToken && (
                          <div className="bg-white border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                            <span className="text-slate-600">Token Perangkat Ajar:</span>
                            <span className="font-bold text-[#0B192C] select-all">
                              {order.activatedTokens.sipaduToken}
                            </span>
                          </div>
                        )}
                        {!order.activatedTokens && order.issuedAccessToken && (
                          <div className="bg-white border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                            <span className="text-slate-600">Token Akses:</span>
                            <span className="font-bold text-[#0B192C] select-all">
                              {order.issuedAccessToken}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                {/* Payment Steps */}
                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B192C]">
                    Langkah Pembayaran
                  </h3>
                  <ol className="space-y-2 text-xs text-slate-700 list-decimal pl-4">
                    {instructions.map((step) => (
                      <li key={step} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Action Button: Check Transaction Status */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void fetchInvoice(true)}
                    disabled={checking}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-60"
                  >
                    {checking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memeriksa Status...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>Cek Status Transaksi</span>
                      </>
                    )}
                  </button>

                  {checkedAt && (
                    <span className="text-[11px] text-slate-500">
                      Pengecekan terakhir:{' '}
                      {new Date(checkedAt).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}{' '}
                      WIB
                    </span>
                  )}
                </div>
              </section>

              {/* Right Column: Order & Billing Breakdown */}
              <aside className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-bold text-[#0B192C] flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#0B192C]" />
                      <span>Rincian Paket &amp; Tagihan</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => void handleCopy(order.orderCode, 'code')}
                      className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {copiedKey === 'code' ? 'Kode Disalin' : 'Salin Kode'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold text-[#0B192C] text-sm">{order.packageName}</p>
                    <p className="text-slate-500">{order.durationLabel}</p>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                    <div className="flex justify-between text-slate-600">
                      <span>Harga Normal</span>
                      <span className="tabular-nums">
                        {formatIdrCurrency(order.unitNormalPrice)}
                      </span>
                    </div>
                    {order.promoApplied && (
                      <div className="flex justify-between text-[#059669]">
                        <span>Harga Promo Akhir Tahun 2026</span>
                        <span className="font-semibold tabular-nums">
                          {formatIdrCurrency(order.unitActivePrice)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatIdrCurrency(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Biaya Layanan</span>
                      <span className="tabular-nums">{formatIdrCurrency(order.serviceFee)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#0B192C] pt-2 border-t border-slate-200 text-sm">
                      <span>Total Bayar</span>
                      <span className="tabular-nums">{formatIdrCurrency(order.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5 text-xs">
                  <h3 className="text-sm font-bold text-[#0B192C]">Data Pemesan (Billing)</h3>
                  <div className="space-y-1 text-slate-700">
                    <p className="font-semibold text-[#0B192C]">
                      {order.billing.firstName} {order.billing.lastName}
                    </p>
                    <p>{order.billing.email}</p>
                    <p>{order.billing.phone}</p>
                    <p className="text-slate-600 leading-relaxed pt-1">
                      {order.billing.address}, {order.billing.city}, {order.billing.province}{' '}
                      {order.billing.postalCode}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                    <span>Bukti tagihan resmi SIPADU Digital Pendidikan (sipadu.my.id)</span>
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      <SiteFooter onNavigatePath={onNavigatePath} />
    </div>
  );
};
