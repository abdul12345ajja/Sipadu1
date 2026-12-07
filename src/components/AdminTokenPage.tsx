import React, { useCallback, useEffect, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Upload,
} from 'lucide-react';
import { APP_COPYRIGHT_FULL } from '../utils/schoolGovernance.ts';
import { validateStaticQrisString, verifyQrisCrc16 } from '../utils/qrisDynamic.ts';
import { TIER_INFO } from '../utils/schoolPricing.ts';
import type { PaymentSku } from '../types/schoolAdmin.ts';

interface AdminTokenPageProps {
  onBackToPortal: () => void;
}

interface AdminCpnsTxRow {
  merchantOrderId: string;
  userId: string;
  packageSku: string;
  packageName: string;
  amount: number;
  quotaTotal: number;
  quotaRemaining: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  token: string | null;
  paymentMethod: string;
  createdAt: string;
  paidAt: string | null;
  user: {
    namaLengkap: string;
    email: string;
    whatsapp: string;
  } | null;
}

interface AdminSipaduTokenRow {
  token: string;
  sku: PaymentSku;
  targetEmail: string;
  targetName: string;
  schoolName: string;
  merchantOrderId: string;
  status: 'ACTIVE' | 'USED';
  createdAt: string;
  usedAt: string | null;
}

interface AdminBriTxRow {
  id_transaksi: string;
  moduleType: 'SIPADU' | 'CPNS';
  paket: string;
  harga_dasar: number;
  kode_unik: number;
  total_bayar: number;
  status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'LUNAS' | 'EXPIRED';
  created_at: string;
  paid_at: string | null;
  confirmed_at?: string | null;
  buyer_name?: string | null;
  buyer_whatsapp?: string | null;
  issued_token: string | null;
}

interface AdminQrisConfigStatus {
  configured: boolean;
  source: 'admin_db' | 'env' | 'none';
  merchantLabel: string;
  updatedAt: string | null;
  crcValid: boolean;
  previewTail: string;
}

const SIPADU_ADMIN_SKUS: PaymentSku[] = [
  'TEACHER_YEARLY',
  'BUNDLE_MAPEL_TEACHER',
  'BUNDLE_KEPSEK',
  'SCHOOL_ALL_IN_ONE',
  'TIER_100K',
  'TIER_35K',
  'TIER_15K',
  'TIER_8K',
  'TIER_4K',
  'TIER_3K',
  'TIER_2K',
];

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export const AdminTokenPage: React.FC<AdminTokenPageProps> = ({ onBackToPortal }) => {
  const [authMode, setAuthMode] = useState<'env_secret' | 'claimed_password' | 'needs_setup' | null>(
    null
  );
  // Bearer adminToken held strictly in React state (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Records
  const [cpnsTransactions, setCpnsTransactions] = useState<AdminCpnsTxRow[]>([]);
  const [sipaduTokens, setSipaduTokens] = useState<AdminSipaduTokenRow[]>([]);
  const [qrisTransactions, setQrisTransactions] = useState<AdminBriTxRow[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  // QRIS Statis BRImerchant Setup
  const [qrisStatus, setQrisStatus] = useState<AdminQrisConfigStatus | null>(null);
  const [rawStaticQris, setRawStaticQris] = useState('');
  const [merchantLabel, setMerchantLabel] = useState('');
  const [decodingQrImage, setDecodingQrImage] = useState(false);
  const [savingQrisConfig, setSavingQrisConfig] = useState(false);
  const [qrisNotice, setQrisNotice] = useState<string | null>(null);

  // Generator Form
  const [genType, setGenType] = useState<'cpns' | 'sipadu'>('cpns');
  const [email, setEmail] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [cpnsSku, setCpnsSku] = useState<'CPNS_REGULER' | 'CPNS_HEMAT' | 'CPNS_INTENSIF'>(
    'CPNS_REGULER'
  );
  const [sipaduSku, setSipaduSku] = useState<PaymentSku>('TEACHER_YEARLY');
  const [generating, setGenerating] = useState(false);
  const [approvingTxId, setApprovingTxId] = useState<string | null>(null);
  const [lastIssued, setLastIssued] = useState<{
    tokenType: 'CPNS2026' | 'SIPADU';
    token: string;
    merchantOrderId: string;
    detail: string;
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/admin-token/status', { cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: { mode: 'env_secret' | 'claimed_password' | 'needs_setup' };
        };
        if (!cancelled && res.ok && json.ok && json.data) {
          setAuthMode(json.data.mode);
        }
      } catch {
        if (!cancelled) setAuthMode('claimed_password');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRecords = useCallback(async (tokenToUse: string) => {
    setRecordsLoading(true);
    try {
      const [recRes, qrRes] = await Promise.all([
        fetch('/api/admin-token/records', {
          headers: { Authorization: `Bearer ${tokenToUse}` },
          cache: 'no-store',
        }),
        fetch('/api/admin-token/qris-config', {
          headers: { Authorization: `Bearer ${tokenToUse}` },
          cache: 'no-store',
        }),
      ]);
      const json = (await recRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          cpnsTransactions: AdminCpnsTxRow[];
          sipaduTokens: AdminSipaduTokenRow[];
          qrisTransactions?: AdminBriTxRow[];
        };
      };
      if (!recRes.ok || !json.ok || !json.data) {
        if (recRes.status === 401) {
          setAdminToken(null);
        }
        setErrorText(json.error || 'Gagal memuat daftar transaksi dan token.');
        return;
      }
      setCpnsTransactions(json.data.cpnsTransactions);
      setSipaduTokens(json.data.sipaduTokens);
      setQrisTransactions(json.data.qrisTransactions ?? []);

      const qrJson = (await qrRes.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: AdminQrisConfigStatus;
      };
      if (qrRes.ok && qrJson.ok && qrJson.data) {
        setQrisStatus(qrJson.data);
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menghubungi server admin.');
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    const timer = window.setInterval(() => {
      void loadRecords(adminToken);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [adminToken, loadRecords]);

  const handleDecodeQrImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDecodingQrImage(true);
    setQrisNotice(null);
    setErrorText(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Gagal membaca berkas gambar QRIS.'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Gambar QRIS tidak dapat dimuat.'));
        el.src = dataUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas browser tidak tersedia.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (!decoded?.data) {
        setErrorText(
          'Kode QR pada gambar tidak terbaca. Pastikan gambar QRIS BRImerchant tajam atau tempel langsung string QRIS Statis di kolom teks.'
        );
        return;
      }

      const check = validateStaticQrisString(decoded.data);
      if (!check.valid) {
        setErrorText(check.reason || 'String QRIS hasil decode bukan QRIS Indonesia yang sah.');
        return;
      }
      setRawStaticQris(decoded.data.trim());
      if (check.merchantName && !merchantLabel.trim()) {
        setMerchantLabel(check.merchantName);
      }
      setQrisNotice(
        `String QRIS Statis berhasil diekstrak dari gambar (${check.merchantName || 'BRImerchant'}). Klik Simpan untuk mengaktifkan QRIS Dinamis.`
      );
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal membaca gambar QRIS.');
    } finally {
      setDecodingQrImage(false);
      e.target.value = '';
    }
  };

  const handleSaveQrisConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingQrisConfig(true);
    setErrorText(null);
    setQrisNotice(null);

    try {
      const res = await fetch('/api/admin-token/qris-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          rawStaticQris,
          merchantLabel,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          configured: boolean;
          merchantLabel: string;
          updatedAt: string;
          crcValid: boolean;
          previewTail: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setErrorText(json.error || 'Gagal menyimpan konfigurasi QRIS Statis BRI.');
        return;
      }
      setQrisStatus({
        configured: true,
        source: 'admin_db',
        merchantLabel: json.data.merchantLabel,
        updatedAt: json.data.updatedAt,
        crcValid: json.data.crcValid,
        previewTail: json.data.previewTail,
      });
      setQrisNotice(
        `QRIS Statis BRImerchant (${json.data.merchantLabel}) aktif! Semua checkout kini mengonversi otomatis ke QRIS Dinamis bernominal terkunci.`
      );
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi QRIS.');
    } finally {
      setSavingQrisConfig(false);
    }
  };

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setAuthLoading(true);
    try {
      const endpoint =
        authMode === 'needs_setup' ? '/api/admin-token/setup' : '/api/admin-token/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { adminToken: string };
      };
      if (!res.ok || !json.ok || !json.data?.adminToken) {
        setErrorText(json.error || 'Autentikasi Admin gagal.');
        return;
      }
      setAdminToken(json.data.adminToken);
      setPassword('');
      if (authMode === 'needs_setup') {
        setAuthMode('claimed_password');
      }
      await loadRecords(json.data.adminToken);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menghubungi server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleApproveCpnsOrder = async (merchantOrderId: string) => {
    if (!adminToken) return;
    setErrorText(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/admin-token/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          mode: 'approve_cpns_order',
          merchantOrderId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          tokenType: 'CPNS2026' | 'SIPADU';
          token: string;
          merchantOrderId: string;
          detail: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setErrorText(json.error || 'Gagal menerbitkan token untuk pesanan ini.');
        return;
      }
      setLastIssued(json.data);
      await loadRecords(adminToken);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menerbitkan token.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApproveQrisTx = async (idTransaksi: string) => {
    if (!adminToken) return;
    setErrorText(null);
    setApprovingTxId(idTransaksi);
    try {
      const res = await fetch('/api/admin-token/approve-qris', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id_transaksi: idTransaksi }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          tokenType: 'CPNS2026' | 'SIPADU';
          token: string;
          detail: string;
          transaction: { id_transaksi: string };
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setErrorText(json.error || 'Gagal menyetujui pembayaran & mengaktifkan token.');
        return;
      }
      setLastIssued({
        tokenType: json.data.tokenType,
        token: json.data.token,
        merchantOrderId: json.data.transaction.id_transaksi,
        detail: json.data.detail,
      });
      await loadRecords(adminToken);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menghubungi server admin.');
    } finally {
      setApprovingTxId(null);
    }
  };

  const handleGenerateManualToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setErrorText(null);
    setGenerating(true);

    try {
      const payload =
        genType === 'cpns'
          ? {
              mode: 'direct_cpns',
              email,
              namaLengkap,
              whatsapp,
              cpnsSku,
            }
          : {
              mode: 'direct_sipadu',
              email,
              namaLengkap,
              schoolName,
              sipaduSku,
            };

      const res = await fetch('/api/admin-token/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          tokenType: 'CPNS2026' | 'SIPADU';
          token: string;
          merchantOrderId: string;
          detail: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setErrorText(json.error || 'Gagal menerbitkan token baru.');
        return;
      }
      setLastIssued(json.data);
      await loadRecords(adminToken);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal menerbitkan token.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (token: string) => {
    navigator.clipboard?.writeText(token).catch(() => {});
    setCopiedToken(token);
    window.setTimeout(() => setCopiedToken(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-[#0B192C] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali ke Portal SIPADU</span>
            </button>
            <button
              type="button"
              onClick={onBackToPortal}
              className="hidden sm:inline-block text-sm font-extrabold tracking-tight text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
            >
              SIPADU
            </button>
            <span className="text-xs sm:text-sm font-bold text-slate-200 truncate">
              Konsol Penerbitan Token Admin
            </span>
          </div>

          {adminToken && (
            <button
              type="button"
              onClick={() => {
                setAdminToken(null);
                setCpnsTransactions([]);
                setSipaduTokens([]);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-white/10 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Konsol</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6">
        {errorText && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        {!adminToken ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-[0_12px_36px_-14px_rgba(11,25,44,0.12)] space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0B192C] text-[#D4AF37] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-[#0B192C]">
                  {authMode === 'needs_setup'
                    ? 'Atur Kata Sandi Admin Awal'
                    : 'Login Konsol Token Admin'}
                </h1>
                <p className="text-xs text-slate-600">
                  {authMode === 'needs_setup'
                    ? 'Tetapkan kata sandi master (minimal 8 karakter) untuk mengamankan /admin-token.'
                    : authMode === 'env_secret'
                      ? 'Masukkan kredensial AUTH_SESSION_SECRET server Anda.'
                      : 'Masukkan kata sandi Admin terdaftar untuk menerbitkan token resmi.'}
                </p>
              </div>
            </div>

            <form onSubmit={(e) => void handleAdminAuth(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi Admin
                </label>
                <input
                  type="password"
                  required
                  minLength={authMode === 'needs_setup' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0B192C]"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl disabled:opacity-60"
              >
                {authLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <span>
                    {authMode === 'needs_setup'
                      ? 'Simpan Kata Sandi & Masuk Konsol'
                      : 'Masuk Konsol Token Admin'}
                  </span>
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {lastIssued && (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#059669] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Token {lastIssued.tokenType} Berhasil Diterbitkan</span>
                  </p>
                  <p className="text-2xl font-mono font-extrabold text-[#0B192C] tracking-wider">
                    {lastIssued.token}
                  </p>
                  <p className="text-xs text-emerald-950">{lastIssued.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(lastIssued.token)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl"
                >
                  {copiedToken === lastIssued.token ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Token</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Antrean Utama: Transaksi MENUNGGU KONFIRMASI di Bagian Paling Atas */}
            {(() => {
              const waitingQueue = qrisTransactions.filter(
                (qtx) => qtx.status === 'MENUNGGU_KONFIRMASI'
              );
              return (
                <section className="bg-white border-2 border-emerald-400 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                          {waitingQueue.length} MENUNGGU KONFIRMASI
                        </span>
                        <h2 className="text-lg font-extrabold text-[#0B192C]">
                          Antrean Konfirmasi Pembayaran QRIS BRImerchant
                        </h2>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Klik tombol hijau besar <strong>TERIMA &amp; AKTIFKAN TOKEN</strong> setelah
                        memastikan dana masuk di mutasi BRImerchant sesuai nominal unik pembeli.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={recordsLoading}
                      onClick={() => adminToken && void loadRecords(adminToken)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-xl"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${recordsLoading ? 'animate-spin' : ''}`} />
                      <span>Muat Ulang Antrean</span>
                    </button>
                  </div>

                  {waitingQueue.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-6 text-center text-xs text-slate-500">
                      Belum ada pembeli yang menekan tombol &ldquo;Saya Sudah Transfer&rdquo; saat
                      ini. Daftar otomatis diperbarui setiap 10 detik.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {waitingQueue.map((qtx) => (
                        <div
                          key={qtx.id_transaksi}
                          className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-amber-200 text-amber-950">
                                MENUNGGU KONFIRMASI
                              </span>
                              <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-[#0B192C] text-white">
                                {qtx.moduleType}
                              </span>
                              <span className="font-mono text-slate-600">{qtx.id_transaksi}</span>
                            </div>
                            <p className="text-sm font-extrabold text-[#0B192C]">
                              {qtx.buyer_name || 'Pembeli'} ·{' '}
                              <span className="font-mono text-[#059669]">
                                {qtx.buyer_whatsapp || 'WA tidak diisi'}
                              </span>
                            </p>
                            <p className="text-slate-700">
                              Paket: <strong>{qtx.paket}</strong> · Dasar:{' '}
                              <span className="font-mono">{formatRupiah(qtx.harga_dasar)}</span> +
                              Kode Unik <span className="font-mono">+{qtx.kode_unik}</span> ={' '}
                              <strong className="font-mono text-base text-[#059669]">
                                {formatRupiah(qtx.total_bayar)}
                              </strong>
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={approvingTxId === qtx.id_transaksi}
                            onClick={() => void handleApproveQrisTx(qtx.id_transaksi)}
                            className="shrink-0 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl shadow-sm transition-colors disabled:opacity-60"
                          >
                            {approvingTxId === qtx.id_transaksi ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Mengaktifkan Token...</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-5 h-5" />
                                <span>TERIMA &amp; AKTIFKAN TOKEN</span>
                              </>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Generator Form */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#0B192C]">
                    Terbitkan Token Manual (Jalur Transfer Bank / Dukungan Admin)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Token CPNS terikat permanen ke email peserta; token SIPADU berlaku sekali pakai
                    dan langsung hangus setelah diaktifkan.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGenType('cpns')}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border ${
                      genType === 'cpns'
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Token CPNS2026
                  </button>
                  <button
                    type="button"
                    onClick={() => setGenType('sipadu')}
                    className={`px-3.5 py-2 text-xs font-bold rounded-xl border ${
                      genType === 'sipadu'
                        ? 'bg-[#059669] text-white border-[#059669]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Token SIPADU (Sekali Pakai)
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => void handleGenerateManualToken(e)}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Penerima
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="peserta@email.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required={genType === 'cpns'}
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                {genType === 'cpns' ? (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nomor WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="08xxxxxxxxxx (wajib jika akun baru)"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Paket CPNS
                      </label>
                      <select
                        value={cpnsSku}
                        onChange={(e) =>
                          setCpnsSku(
                            e.target.value as 'CPNS_REGULER' | 'CPNS_HEMAT' | 'CPNS_INTENSIF'
                          )
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="CPNS_REGULER">Reguler (1x · Rp 15.000)</option>
                        <option value="CPNS_HEMAT">Hemat (2x · Rp 25.000)</option>
                        <option value="CPNS_INTENSIF">Intensif (3x · Rp 35.000)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nama Sekolah / Madrasah
                      </label>
                      <input
                        type="text"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="SDN / SMPN / MTs ..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Paket Lisensi SIPADU
                      </label>
                      <select
                        value={sipaduSku}
                        onChange={(e) => setSipaduSku(e.target.value as PaymentSku)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {SIPADU_ADMIN_SKUS.map((sku) => (
                          <option key={sku} value={sku}>
                            {TIER_INFO[sku].title} ({TIER_INFO[sku].shortPrice})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="md:col-span-2 lg:col-span-4 flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={generating}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-xl disabled:opacity-60"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>
                      {generating
                        ? 'Menerbitkan...'
                        : genType === 'cpns'
                          ? 'Terbitkan Token CPNS2026'
                          : 'Terbitkan Token SIPADU (Sekali Pakai)'}
                    </span>
                  </button>
                </div>
              </form>
            </section>

            {/* CPNS Orders Table */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-extrabold text-[#0B192C]">
                  Daftar Transaksi CPNS 2026 ({cpnsTransactions.length})
                </h2>
                <button
                  type="button"
                  disabled={recordsLoading}
                  onClick={() => adminToken && void loadRecords(adminToken)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${recordsLoading ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>
              </div>

              {cpnsTransactions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">Belum ada pesanan CPNS tercatat.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">Order ID</th>
                        <th className="py-2 pr-3">Peserta</th>
                        <th className="py-2 pr-3">Paket</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Token &amp; Kuota</th>
                        <th className="py-2 text-right">Aksi Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cpnsTransactions.map((tx) => (
                        <tr key={tx.merchantOrderId}>
                          <td className="py-2.5 pr-3 font-mono font-semibold text-[#0B192C]">
                            {tx.merchantOrderId}
                          </td>
                          <td className="py-2.5 pr-3">
                            <p className="font-bold text-slate-900">
                              {tx.user?.namaLengkap || tx.userId}
                            </p>
                            <p className="text-slate-600">{tx.user?.email}</p>
                            <p className="font-mono text-slate-500">{tx.user?.whatsapp}</p>
                          </td>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold">{tx.packageName}</p>
                            <p className="font-mono text-slate-600 tabular-nums">
                              {formatRupiah(tx.amount)} ({tx.paymentMethod})
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`font-mono font-bold ${
                                tx.status === 'PAID'
                                  ? 'text-[#059669]'
                                  : tx.status === 'FAILED'
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {tx.token ? (
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#0B192C]">{tx.token}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(tx.token!)}
                                  className="text-slate-500 hover:text-[#0B192C]"
                                  aria-label="Salin token"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[11px] text-slate-500 tabular-nums">
                                  ({tx.quotaRemaining}/{tx.quotaTotal})
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400">Belum terbit</span>
                            )}
                          </td>
                          <td className="py-2.5 text-right">
                            {tx.status !== 'PAID' && (
                              <button
                                type="button"
                                disabled={generating}
                                onClick={() => void handleApproveCpnsOrder(tx.merchantOrderId)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Terbitkan Token</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* SIPADU Single-Use Tokens Table */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-extrabold text-[#0B192C]">
                Token Lisensi SIPADU Sekali Pakai ({sipaduTokens.length})
              </h2>
              {sipaduTokens.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada token SIPADU manual yang diterbitkan.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">Token</th>
                        <th className="py-2 pr-3">Penerima &amp; Sekolah</th>
                        <th className="py-2 pr-3">Lisensi</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sipaduTokens.map((tok) => (
                        <tr key={tok.token}>
                          <td className="py-2.5 pr-3 font-mono font-bold text-[#0B192C]">
                            <span className="inline-flex items-center gap-2">
                              <span>{tok.token}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(tok.token)}
                                className="text-slate-500 hover:text-[#0B192C]"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold">{tok.targetName}</p>
                            <p className="text-slate-600">
                              {tok.targetEmail} · {tok.schoolName}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3">{TIER_INFO[tok.sku]?.title || tok.sku}</td>
                          <td className="py-2.5 pr-3 font-mono font-bold">
                            <span
                              className={
                                tok.status === 'ACTIVE' ? 'text-[#059669]' : 'text-slate-500'
                              }
                            >
                              {tok.status === 'ACTIVE' ? 'AKTIF (SIAP PAKAI)' : 'SUDAH DIPAKAI'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Pengaturan QRIS Statis BRImerchant (Dynamic EMVCo Converter) */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#0B192C]">
                    <QrCode className="w-5 h-5 text-[#059669]" />
                    <h2 className="text-base font-extrabold">
                      Pengaturan QRIS Statis BRImerchant (Konverter QRIS Dinamis Otomatis)
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600">
                    Unggah gambar QRIS Statis BRImerchant (ekstrak otomatis via jsQR) atau tempel
                    string mentah <strong className="font-mono">000201010211...</strong> agar
                    pembeli memindai QRIS Dinamis bernominal terkunci tanpa mengetik angka.
                  </p>
                </div>

                {qrisStatus && (
                  <div
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                      qrisStatus.configured
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    {qrisStatus.configured ? (
                      <span>
                        Aktif: <strong>{qrisStatus.merchantLabel}</strong> ({qrisStatus.source})
                      </span>
                    ) : (
                      <span>Belum Diatur</span>
                    )}
                  </div>
                )}
              </div>

              {qrisNotice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
                  {qrisNotice}
                </div>
              )}

              <form onSubmit={(e) => void handleSaveQrisConfig(e)} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-5 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4 space-y-2.5">
                    <p className="font-bold text-[#0B192C] inline-flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-[#1D4ED8]" />
                      <span>Opsi 1: Unggah Gambar QRIS BRImerchant</span>
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      Pilih tangkapan layar/foto QRIS Statis BRImerchant (.png / .jpg). Sistem
                      otomatis membaca isi string EMVCo di browser.
                    </p>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg font-bold text-[#0B192C] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{decodingQrImage ? 'Membaca QR...' : 'Pilih Gambar QRIS'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={decodingQrImage}
                        onChange={(e) => void handleDecodeQrImage(e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Opsi 2 / Hasil Ekstrak: String Mentah QRIS Statis (000201010211...)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={rawStaticQris}
                        onChange={(e) => setRawStaticQris(e.target.value)}
                        placeholder="00020101021126...5802ID59...6304XXXX"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-[11px] bg-white focus:outline-none focus:border-[#0B192C]"
                      />
                      {rawStaticQris.trim() && (
                        <p className="mt-1 text-[11px] font-mono text-slate-600">
                          Validasi Format:{' '}
                          {validateStaticQrisString(rawStaticQris).valid
                            ? 'Format EMVCo Valid'
                            : validateStaticQrisString(rawStaticQris).reason}{' '}
                          · CRC16:{' '}
                          {verifyQrisCrc16(rawStaticQris) ? 'Cocok' : 'Akan dihitung ulang saat dinamis'}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[200px]">
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nama Merchant Tampilan (Opsional)
                        </label>
                        <input
                          type="text"
                          value={merchantLabel}
                          onChange={(e) => setMerchantLabel(e.target.value)}
                          placeholder="Contoh: SIPADU EDUKASI"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingQrisConfig}
                        className="min-h-[38px] inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl disabled:opacity-60"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{savingQrisConfig ? 'Menyimpan...' : 'Simpan QRIS Statis BRI'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Live Dynamic QRIS BRI Transactions */}
              {qrisTransactions.length > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <h3 className="text-xs font-extrabold text-[#0B192C]">
                    Riwayat Tagihan QRIS Dinamis BRImerchant ({qrisTransactions.length})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3">ID Transaksi</th>
                          <th className="py-2 pr-3">Pembeli &amp; WA</th>
                          <th className="py-2 pr-3">Modul &amp; Paket</th>
                          <th className="py-2 pr-3">Dasar + Unik = Total</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 pr-3">Token / Akses</th>
                          <th className="py-2 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {qrisTransactions.map((qtx) => (
                          <tr key={qtx.id_transaksi}>
                            <td className="py-2 pr-3 font-mono font-semibold text-[#0B192C]">
                              {qtx.id_transaksi}
                            </td>
                            <td className="py-2 pr-3">
                              <p className="font-semibold text-slate-900">
                                {qtx.buyer_name || '—'}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">
                                {qtx.buyer_whatsapp || '—'}
                              </p>
                            </td>
                            <td className="py-2 pr-3">
                              <span className="font-bold">{qtx.moduleType}</span> · {qtx.paket}
                            </td>
                            <td className="py-2 pr-3 font-mono tabular-nums">
                              {formatRupiah(qtx.harga_dasar)} + {qtx.kode_unik} ={' '}
                              <strong className="text-[#0B192C]">
                                {formatRupiah(qtx.total_bayar)}
                              </strong>
                            </td>
                            <td className="py-2 pr-3 font-mono font-bold">
                              <span
                                className={
                                  qtx.status === 'LUNAS'
                                    ? 'text-[#059669]'
                                    : qtx.status === 'MENUNGGU_KONFIRMASI'
                                      ? 'text-amber-700'
                                      : qtx.status === 'EXPIRED'
                                        ? 'text-slate-400'
                                        : 'text-slate-600'
                                }
                              >
                                {qtx.status === 'MENUNGGU_KONFIRMASI'
                                  ? 'MENUNGGU KONFIRMASI'
                                  : qtx.status}
                              </span>
                            </td>
                            <td className="py-2 pr-3 font-mono text-[11px] break-all">
                              {qtx.issued_token ? (
                                <span className="inline-flex items-center gap-1.5 font-bold text-[#0B192C]">
                                  <span>{qtx.issued_token}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(qtx.issued_token!)}
                                    className="text-slate-500 hover:text-[#0B192C]"
                                    aria-label="Salin token"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </span>
                              ) : qtx.status === 'MENUNGGU_KONFIRMASI' ? (
                                'Siap dikonfirmasi Admin'
                              ) : (
                                'Menunggu transfer...'
                              )}
                            </td>
                            <td className="py-2 text-right">
                              {(qtx.status === 'PENDING' ||
                                qtx.status === 'MENUNGGU_KONFIRMASI') && (
                                <button
                                  type="button"
                                  disabled={approvingTxId === qtx.id_transaksi}
                                  onClick={() => void handleApproveQrisTx(qtx.id_transaksi)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg disabled:opacity-60"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>TERIMA &amp; AKTIFKAN TOKEN</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
        <span>{APP_COPYRIGHT_FULL}</span>
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
          <span>Konsol Administrasi Token SIPADU &amp; CAT CPNS</span>
        </span>
      </footer>
    </div>
  );
};
