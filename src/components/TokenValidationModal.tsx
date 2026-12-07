import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { VerifiedPaymentReceipt } from '../types/schoolAdmin.ts';
import { APP_COPYRIGHT_FULL } from '../utils/schoolGovernance.ts';
import { formatRupiah, TIER_INFO } from '../utils/schoolPricing.ts';
import { loadDocReceiptsMap, loadSchoolSubscriptions } from '../utils/schoolStorage.ts';

interface TokenValidationModalProps {
  open: boolean;
  onClose: () => void;
}

interface ValidationResultState {
  valid: boolean;
  status: string;
  statusCode?: string;
  message: string;
  merchantOrderId?: string;
  amount?: number;
  sku?: string;
  paidAt?: string;
  subscriptionExpiresAt?: string;
}

export const TokenValidationModal: React.FC<TokenValidationModalProps> = ({ open, onClose }) => {
  const [merchantOrderId, setMerchantOrderId] = useState('');
  const [receiptToken, setReceiptToken] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ValidationResultState | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<VerifiedPaymentReceipt[]>([]);

  useEffect(() => {
    if (!open) return;
    const subs = loadSchoolSubscriptions();
    const docs = Object.values(loadDocReceiptsMap());
    const merged = [...subs, ...docs];
    const unique = merged.filter(
      (item, index, arr) =>
        arr.findIndex((other) => other.merchantOrderId === item.merchantOrderId) === index
    );
    setSavedReceipts(unique);
    setResult(null);
  }, [open]);

  if (!open) return null;

  const handleValidate = async (orderIdArg?: string, tokenArg?: string) => {
    const orderId = (orderIdArg ?? merchantOrderId).trim();
    const token = (tokenArg ?? receiptToken).trim();

    if (!orderId && !token) {
      setResult({
        valid: false,
        status: 'VALIDATION_ERROR',
        message:
          'Masukkan Kode Token (CPNS2026-XXXXXX / SIPADU-XXXXXX) atau Nomor Pesanan (Merchant Order ID).',
      });
      return;
    }

    setChecking(true);
    setResult(null);

    try {
      const upperToken = token.toUpperCase();
      const upperOrder = orderId.toUpperCase();
      const tokenCandidate =
        upperToken.startsWith('CPNS2026-') || /^SIPADU-[A-Z0-9]{6}$/.test(upperToken)
          ? upperToken
          : upperOrder.startsWith('CPNS2026-') || /^SIPADU-[A-Z0-9]{6}$/.test(upperOrder)
            ? upperOrder
            : '';

      if (tokenCandidate) {
        const res = await fetch(
          `/api/token-check?token=${encodeURIComponent(tokenCandidate)}`,
          { method: 'GET', cache: 'no-store' }
        );
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: {
            found?: boolean;
            tokenType?: 'CPNS2026' | 'SIPADU';
            token?: string;
            merchantOrderId?: string;
            status?: string;
            packageName?: string;
            amount?: number;
            quotaRemaining?: number;
            quotaTotal?: number;
            message?: string;
          };
        };

        if (!res.ok || !json.ok || !json.data?.found) {
          setResult({
            valid: false,
            status: 'NOT_FOUND',
            message: json.data?.message || json.error || 'Token tidak ditemukan pada sistem.',
          });
          return;
        }

        const d = json.data;
        const isValid =
          d.tokenType === 'CPNS2026'
            ? d.status === 'PAID' && (d.quotaRemaining ?? 0) > 0
            : d.status === 'ACTIVE';

        setResult({
          valid: isValid,
          status: d.status || 'UNKNOWN',
          merchantOrderId: d.merchantOrderId,
          amount: d.amount,
          sku: d.packageName,
          message:
            d.tokenType === 'CPNS2026'
              ? isValid
                ? `Token ${d.token} SAH & AKTIF untuk ${d.packageName}. Sisa kuota percobaan: ${d.quotaRemaining}/${d.quotaTotal}.`
                : `Token ${d.token} ditemukan (${d.status}), sisa kuota: ${d.quotaRemaining ?? 0}.`
              : isValid
                ? `Token SIPADU ${d.token} AKTIF dan siap diaktifkan.`
                : `Token SIPADU ${d.token} berstatus ${d.status}.`,
        });
        return;
      }

      const qs = new URLSearchParams({ merchantOrderId: orderId });
      if (token) qs.set('receiptToken', token);

      const res = await fetch(`/api/check-payment-status?${qs.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          merchantOrderId?: string;
          status?: string;
          statusCode?: string;
          amount?: number;
          sku?: string;
          paidAt?: string;
          subscriptionExpiresAt?: string;
          statusMessage?: string;
        };
      };

      if (!res.ok || !json.ok || !json.data) {
        setResult({
          valid: false,
          status: 'NOT_FOUND',
          message:
            json.error ||
            'Nomor pesanan atau token tidak ditemukan pada catatan transaksi server SIPADU.',
        });
        return;
      }

      const isPaid = json.data.status === 'PAID' && json.data.statusCode === '00';
      setResult({
        valid: isPaid,
        status: json.data.status || 'UNKNOWN',
        statusCode: json.data.statusCode,
        merchantOrderId: json.data.merchantOrderId || orderId,
        amount: json.data.amount,
        sku: json.data.sku,
        paidAt: json.data.paidAt,
        subscriptionExpiresAt: json.data.subscriptionExpiresAt,
        message: isPaid
          ? 'Token & status transaksi terverifikasi SAH (LUNAS) oleh server SIPADU.'
          : json.data.statusMessage ||
            `Status transaksi saat ini: ${json.data.status || 'PENDING'}.`,
      });
    } catch (err) {
      setResult({
        valid: false,
        status: 'NETWORK_ERROR',
        message:
          err instanceof Error
            ? err.message
            : 'Gagal menghubungi server validasi token. Coba beberapa saat lagi.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="token-validation-title"
      className="no-print fixed inset-0 z-[92] flex items-center justify-center bg-[#0B192C]/80 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Modal Header with "← Kembali" */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-3.5 bg-[#0B192C] text-white flex items-center justify-between gap-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <h2
                id="token-validation-title"
                className="text-sm sm:text-base font-bold truncate flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>Validasi Token &amp; Status Transaksi SIPADU</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela validasi token"
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm flex-1">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Periksa keabsahan Token Akses (<code className="font-mono">CPNS2026-XXXXXX</code> /{' '}
            <code className="font-mono">SIPADU-XXXXXX</code>) atau Nomor Pesanan QRIS secara
            real-time langsung ke server SIPADU.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleValidate();
            }}
            className="space-y-3.5"
          >
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#0B192C]">
                Nomor Pesanan (Merchant Order ID) atau Kode Token *
              </span>
              <input
                type="text"
                value={merchantOrderId}
                onChange={(e) => setMerchantOrderId(e.target.value)}
                placeholder="Contoh: CPNS2026-AB12CD atau SIPADU-174..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#0B192C]">
                Token Tanda Terima / Receipt Token (Opsional)
              </span>
              <textarea
                rows={2}
                value={receiptToken}
                onChange={(e) => setReceiptToken(e.target.value)}
                placeholder="Tempel token tanda terima atau token CPNS2026/SIPADU jika ada"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg font-mono text-[11px] focus:outline-none focus:border-[#0B192C]"
              />
            </label>

            <button
              type="submit"
              disabled={checking}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-60"
            >
              {checking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Token ke Server...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Validasi Token Sekarang</span>
                </>
              )}
            </button>
          </form>

          {result && (
            <div
              role="status"
              className={`rounded-xl border p-4 space-y-2 text-xs ${
                result.valid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {result.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                )}
                <span>{result.valid ? 'Token Valid & Terverifikasi' : 'Hasil Pemeriksaan'}</span>
              </div>
              <p className="leading-relaxed">{result.message}</p>
              {result.merchantOrderId && (
                <div className="pt-2 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-[11px]">
                  <span>Order: {result.merchantOrderId}</span>
                  <span>Status: {result.status}</span>
                  {typeof result.amount === 'number' && result.amount > 0 && (
                    <span>Nominal: {formatRupiah(result.amount)}</span>
                  )}
                  {result.sku && result.sku in TIER_INFO && (
                    <span>
                      Paket: {TIER_INFO[result.sku as keyof typeof TIER_INFO].badgeLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {savedReceipts.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <p className="text-xs font-bold text-[#0B192C] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                <span>Riwayat Token Aktif di Perangkat Ini</span>
              </p>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {savedReceipts.map((rec) => (
                  <button
                    key={rec.merchantOrderId}
                    type="button"
                    onClick={() => {
                      setMerchantOrderId(rec.merchantOrderId);
                      setReceiptToken(rec.receiptToken);
                      void handleValidate(rec.merchantOrderId, rec.receiptToken);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:border-[#0B192C] flex items-center justify-between gap-2 text-xs transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-[#0B192C] truncate">
                        {rec.merchantOrderId}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {TIER_INFO[rec.sku]?.title || rec.sku} · {formatRupiah(rec.amount)}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#059669] whitespace-nowrap shrink-0">
                      Cek Token →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-600">{APP_COPYRIGHT_FULL}</span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
        </div>
      </div>
    </div>
  );
};
