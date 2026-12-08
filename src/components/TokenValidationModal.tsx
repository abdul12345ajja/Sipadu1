import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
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
  remainingSeconds?: number;
  revoked?: boolean;
  checkedToken?: string;
}

function loadLocalPendingOrderCandidates(): Array<Record<string, unknown>> {
  const list: Array<Record<string, unknown>> = [];
  for (const key of ['sipadu_pending_orders_v1', 'cpns_pending_orders_v1']) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === 'object') {
            list.push(item as Record<string, unknown>);
          }
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return list;
}

export const TokenValidationModal: React.FC<TokenValidationModalProps> = ({ open, onClose }) => {
  const [merchantOrderId, setMerchantOrderId] = useState('');
  const [receiptToken, setReceiptToken] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ValidationResultState | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<VerifiedPaymentReceipt[]>([]);
  const zeroRecheckRef = useRef(false);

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
    zeroRecheckRef.current = false;
  }, [open]);

  const handleValidate = useCallback(
    async (orderIdArg?: string, tokenArg?: string) => {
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
      try {
        const upperToken = token.toUpperCase();
        const upperOrder = orderId.toUpperCase();
        const tokenCandidate =
          upperToken.startsWith('CPNS2026-') || /^SIPADU-[A-Z0-9-]+$/.test(upperToken)
            ? upperToken
            : upperOrder.startsWith('CPNS2026-') || /^SIPADU-[A-Z0-9-]+$/.test(upperOrder)
              ? upperOrder
              : '';

        if (tokenCandidate) {
          const orderIdHint =
            orderId && orderId.toUpperCase() !== tokenCandidate ? orderId : undefined;
          const candidates = loadLocalPendingOrderCandidates();
          const res = await fetch('/api/verify-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
            body: JSON.stringify({
              token: tokenCandidate,
              orderId: orderIdHint,
              candidates,
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            data?: {
              found?: boolean;
              valid?: boolean;
              active?: boolean;
              status?: string;
              remainingSeconds?: number;
              revoked?: boolean;
              autoApproved?: boolean;
              tokenType?: 'CPNS2026' | 'SIPADU';
              token?: string;
              merchantOrderId?: string;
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
          if (d.status === 'REVOKED' || d.revoked) {
            setResult({
              valid: false,
              status: 'REVOKED',
              revoked: true,
              merchantOrderId: d.merchantOrderId,
              amount: d.amount,
              sku: d.packageName,
              checkedToken: tokenCandidate,
              message:
                d.message ||
                'Token ini telah DIBATALKAN oleh Admin karena dana tidak masuk ke BRImerchant.',
            });
            return;
          }

          if (d.status === 'MENUNGGU_AKTIVASI') {
            zeroRecheckRef.current = false;
            setResult({
              valid: false,
              status: 'MENUNGGU_AKTIVASI',
              remainingSeconds: d.remainingSeconds ?? 30,
              merchantOrderId: d.merchantOrderId,
              amount: d.amount,
              sku: d.packageName,
              checkedToken: tokenCandidate,
              message: `Sistem sedang memverifikasi pembayaran QRIS secara otomatis... Token aktif dalam ${d.remainingSeconds ?? 30} detik.`,
            });
            return;
          }

          const isValid =
            Boolean(d.active || d.valid) &&
            (d.tokenType === 'CPNS2026' ? (d.quotaRemaining ?? 1) > 0 : true);

          setResult({
            valid: isValid,
            status: d.status || 'UNKNOWN',
            merchantOrderId: d.merchantOrderId,
            amount: d.amount,
            sku: d.packageName,
            checkedToken: tokenCandidate,
            message:
              d.tokenType === 'CPNS2026'
                ? isValid
                  ? `Token ${d.token} SAH & AKTIF untuk ${d.packageName || 'Try Out CAT CPNS'}. Sisa kuota percobaan: ${d.quotaRemaining}/${d.quotaTotal}.`
                  : `Token ${d.token} berstatus ${d.status} (sisa kuota: ${d.quotaRemaining ?? 0}).`
                : isValid
                  ? `Token SIPADU ${d.token} AKTIF (berlaku selamanya tanpa batas kadaluarsa) dan siap digunakan.`
                  : d.message || `Token SIPADU ${d.token} berstatus ${d.status}.`,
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
    },
    [merchantOrderId, receiptToken]
  );

  // Live 1-second countdown when checking a token inside the 30s auto-approve window
  useEffect(() => {
    if (!open || result?.status !== 'MENUNGGU_AKTIVASI') return;
    const timer = window.setInterval(() => {
      setResult((prev) => {
        if (!prev || prev.status !== 'MENUNGGU_AKTIVASI') return prev;
        const nextRem = Math.max(0, (prev.remainingSeconds ?? 1) - 1);
        if (nextRem <= 0 && !zeroRecheckRef.current) {
          zeroRecheckRef.current = true;
          void handleValidate(prev.merchantOrderId, prev.checkedToken);
        }
        return {
          ...prev,
          remainingSeconds: nextRem,
          message:
            nextRem > 0
              ? `Sistem sedang memverifikasi pembayaran QRIS secara otomatis... Token aktif dalam ${nextRem} detik.`
              : 'Mengaktifkan token secara otomatis...',
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, result?.status, handleValidate]);

  if (!open) return null;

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
            Periksa keabsahan Token Aktif (<code className="font-mono">CPNS2026-XXXXXXXX</code> /{' '}
            <code className="font-mono">SIPADU-XXXXXXXX</code>) atau Order ID transaksi QRIS langsung
            ke server SIPADU. Token berlaku tanpa batas waktu kadaluarsa.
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
                Order ID (BRI-...) atau Kode Token *
              </span>
              <input
                type="text"
                value={merchantOrderId}
                onChange={(e) => setMerchantOrderId(e.target.value)}
                placeholder="Contoh: BRI-174... atau SIPADU-XXXXXXXX"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-[#0B192C]"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#0B192C]">
                Kode Token Aktif / Receipt Token (Opsional jika memeriksa Order ID)
              </span>
              <textarea
                rows={2}
                value={receiptToken}
                onChange={(e) => setReceiptToken(e.target.value)}
                placeholder="Tempel kode token CPNS2026-XXXXXXXX / SIPADU-XXXXXXXX (isi Order ID di atas jika mengecek dari perangkat berbeda)"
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
                  : result.status === 'REVOKED'
                    ? 'border-red-200 bg-red-50 text-red-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {result.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                ) : result.status === 'MENUNGGU_AKTIVASI' ? (
                  <Loader2 className="w-4 h-4 text-amber-700 animate-spin shrink-0" />
                ) : (
                  <ShieldAlert
                    className={`w-4 h-4 shrink-0 ${
                      result.status === 'REVOKED' ? 'text-red-700' : 'text-amber-700'
                    }`}
                  />
                )}
                <span>
                  {result.valid
                    ? 'Token Valid & Terverifikasi'
                    : result.status === 'MENUNGGU_AKTIVASI'
                      ? 'Verifikasi Pembayaran Otomatis'
                      : result.status === 'REVOKED'
                        ? 'Token Dibatalkan Admin'
                        : 'Hasil Pemeriksaan'}
                </span>
              </div>
              <p className="leading-relaxed">{result.message}</p>
              {result.status === 'MENUNGGU_AKTIVASI' && typeof result.remainingSeconds === 'number' && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-amber-200 font-mono font-bold text-amber-900">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Aktif dalam {result.remainingSeconds} detik</span>
                </div>
              )}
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
