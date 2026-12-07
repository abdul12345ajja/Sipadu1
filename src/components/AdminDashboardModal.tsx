import React, { useCallback, useEffect, useState } from 'react';
import { saveAs } from 'file-saver';
import {
  Activity,
  Ban,
  BarChart3,
  CheckCircle2,
  Download,
  Link2,
  Loader2,
  LogOut,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getAdminDashboardDataLocal,
  setGaMeasurementIdLocal,
  setUserBanStatusLocal,
  setWebhookUrlLocal,
} from '../services/localMonitoringStore.ts';
import type {
  AnalyticsSummary,
  FeedbackReport,
  MonitoredUserRecord,
  SecurityViolationLog,
} from '../types/monitoring.ts';
import { generateUsersCsv, isValidGaMeasurementId, isValidWebhookUrl } from '../utils/security.ts';

interface AdminDashboardModalProps {
  open: boolean;
  token: string | null;
  currentDeviceId: string;
  onDeviceStatusSynced: (status: 'Aman' | 'Diblokir', banReason?: string) => void;
  onGaMeasurementIdUpdated?: (id: string) => void;
  onClose: () => void;
  onLogout: () => void;
}

const FEATURE_LABELS: Record<string, string> = {
  generate_all: 'Generate Semua Perangkat Ajar',
  download_pdf_single: 'Download PDF Terkunci (Per Tab)',
  download_pdf_full: 'Download Full Paket (9 Dokumen PDF)',
  print_document: 'Cetak Dokumen (A4)',
  download_template_siswa: 'Download Template Daftar Siswa (.csv)',
  upload_siswa_csv: 'Unggah Daftar Siswa (.csv)',
  add_student_manual: 'Tambah Siswa Manual',
  load_sample: 'Muat Contoh Kurikulum',
  open_feedback: 'Buka Form Masukan / Lapor Bug',
};

const FUNNEL_STEPS = [
  { key: 'open_app', label: '1. Membuka Aplikasi' },
  { key: 'fill_form', label: '2. Mengisi Formulir' },
  { key: 'click_generate', label: '3. Klik Generate' },
  { key: 'generate_success', label: '4. Berhasil Generate' },
  { key: 'export_or_print', label: '5. Download PDF / Cetak' },
];

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  token,
  currentDeviceId,
  onDeviceStatusSynced,
  onGaMeasurementIdUpdated,
  onClose,
  onLogout,
}) => {
  const [users, setUsers] = useState<MonitoredUserRecord[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityViolationLog[]>([]);
  const [feedbackLogs, setFeedbackLogs] = useState<FeedbackReport[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalPageViews: 0,
    featureCounts: {},
    funnelCounts: {},
    exitCounts: {},
    gaMeasurementId: '',
  });
  const [webhookUrl, setWebhookUrl] = useState('');
  const [gaMeasurementId, setGaMeasurementId] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [savingGa, setSavingGa] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = getAdminDashboardDataLocal();
      setUsers(data.users);
      setSecurityLogs(data.securityLogs);
      setFeedbackLogs(data.feedbackLogs ?? []);
      if (data.analytics) {
        setAnalytics(data.analytics);
        setGaMeasurementId(data.analytics.gaMeasurementId || '');
      }
      setWebhookUrl(data.webhookUrl);

      const selfRecord = data.users.find((u) => u.deviceId === currentDeviceId);
      if (selfRecord) {
        onDeviceStatusSynced(selfRecord.status, selfRecord.banReason);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [token, currentDeviceId, onDeviceStatusSynced]);

  useEffect(() => {
    if (open && token) {
      void fetchDashboard();
    }
  }, [open, token, fetchDashboard]);

  if (!open || !token) return null;

  const handleToggleBan = async (user: MonitoredUserRecord) => {
    const nextBan = user.status !== 'Diblokir';
    setActionMessage(null);
    setError(null);
    try {
      const updatedUser = setUserBanStatusLocal(
        user.deviceId,
        nextBan,
        nextBan ? 'Diblokir manual oleh Admin' : undefined
      );
      if (!updatedUser) {
        throw new Error('Perangkat pengguna tidak ditemukan.');
      }
      setUsers((prev) => prev.map((u) => (u.deviceId === user.deviceId ? updatedUser : u)));
      if (user.deviceId === currentDeviceId) {
        onDeviceStatusSynced(updatedUser.status, updatedUser.banReason);
      }
      setActionMessage(
        nextBan
          ? `Perangkat ${user.namaLengkap} berhasil diblokir.`
          : `Blokir untuk ${user.namaLengkap} berhasil dibuka.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setActionMessage(null);
    const check = isValidWebhookUrl(webhookUrl);
    if (!check.valid) {
      setError(check.reason || 'URL webhook tidak valid.');
      return;
    }
    setSavingWebhook(true);
    try {
      const saved = setWebhookUrlLocal(webhookUrl.trim());
      setWebhookUrl(saved);
      setActionMessage(
        saved
          ? 'URL Google Apps Script Webhook berhasil disimpan dan aktif.'
          : 'Integrasi Webhook dinonaktifkan.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan webhook.');
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleSaveGa4 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setActionMessage(null);
    const check = isValidGaMeasurementId(gaMeasurementId);
    if (!check.valid) {
      setError(check.reason || 'Format Measurement ID GA4 tidak valid.');
      return;
    }
    setSavingGa(true);
    try {
      const savedId = setGaMeasurementIdLocal(check.normalized);
      setGaMeasurementId(savedId);
      setAnalytics((prev) => ({ ...prev, gaMeasurementId: savedId }));
      onGaMeasurementIdUpdated?.(savedId);
      setActionMessage(
        savedId
          ? `Google Analytics 4 (${savedId}) berhasil diaktifkan.`
          : 'Integrasi Google Analytics 4 dinonaktifkan.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan GA4 ID.');
    } finally {
      setSavingGa(false);
    }
  };

  const handleExportCsv = () => {
    const csvContent = '\uFEFF' + generateUsersCsv(users);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `Laporan_Pengguna_Perangkat_Ajar_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const totalDocs = users.reduce((sum, u) => sum + (u.documentCount || 0), 0);
  const bannedCount = users.filter((u) => u.status === 'Diblokir').length;
  const sortedFeatures = Object.entries(analytics.featureCounts).sort((a, b) => b[1] - a[1]);
  const maxFeatureCount = Math.max(1, ...sortedFeatures.map(([, count]) => count));
  const funnelMax = Math.max(
    1,
    ...FUNNEL_STEPS.map((s) => analytics.funnelCounts[s.key] || 0)
  );
  const sortedExits = Object.entries(analytics.exitCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
      className="no-print fixed inset-0 z-[120] bg-slate-900/60 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-6xl max-h-[92vh] rounded-lg bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="admin-dashboard-title" className="text-base font-bold text-slate-900">
              Dashboard Monitoring Admin, Analitik & Keamanan Hak Cipta
            </h2>
            <p className="text-xs text-slate-500">
              Pemantauan pengguna, statistik fitur, funnel drop-off, kotak masukan, dan kontrol akses
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Laporan Pengguna (.csv)</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Admin</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dashboard admin"
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {error && (
            <div role="alert" className="border border-red-200 bg-red-50 text-red-900 rounded-md p-3 text-xs">
              {error}
            </div>
          )}
          {actionMessage && (
            <div className="border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-md p-3 text-xs">
              {actionMessage}
            </div>
          )}

          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <p className="text-xs text-slate-500">Pengguna Terdaftar</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {users.length}
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <p className="text-xs text-slate-500">Paket Dokumen</p>
              <p className="text-xl font-bold font-mono tabular-nums text-blue-900 mt-0.5">
                {totalDocs}
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <p className="text-xs text-slate-500">Kunjungan Sesi</p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {analytics.totalPageViews}
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <p className="text-xs text-slate-500">Masukan & Bug</p>
              <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                {feedbackLogs.length}
              </p>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <p className="text-xs text-slate-500">Diblokir / Keamanan</p>
              <p className="text-xl font-bold font-mono tabular-nums text-red-700 mt-0.5">
                {bannedCount} / {securityLogs.length}
              </p>
            </div>
          </div>

          {/* Analytics: Funnel + Popular Features + Exit Points */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-md p-4 bg-white">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="w-4 h-4 text-blue-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Funnel Perjalanan Pengguna & Titik Keluar
                </h3>
              </div>
              <div className="space-y-2.5">
                {FUNNEL_STEPS.map((step) => {
                  const count = analytics.funnelCounts[step.key] || 0;
                  const widthPct = Math.round((count / funnelMax) * 100);
                  return (
                    <div key={step.key} className="text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-slate-800">{step.label}</span>
                        <span className="font-mono font-bold tabular-nums text-blue-900">
                          {count}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Titik Keluar / Drop-Off Terakhir Sebelum Menutup Halaman
                </p>
                {sortedExits.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada data exit tracking.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {sortedExits.map(([stageKey, count]) => (
                      <div
                        key={stageKey}
                        className="flex items-center justify-between border border-slate-200 rounded px-2.5 py-1.5 bg-slate-50"
                      >
                        <span className="font-medium text-slate-700 truncate">{stageKey}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 ml-2">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-4 bg-white">
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-blue-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Fitur Paling Sering Digunakan
                </h3>
              </div>
              {sortedFeatures.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  Belum ada klik fitur yang tercatat. Statistik akan terisi otomatis saat guru
                  menggunakan aplikasi.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {sortedFeatures.map(([key, count]) => {
                    const label = FEATURE_LABELS[key] || key.replace(/_/g, ' ');
                    const widthPct = Math.round((count / maxFeatureCount) * 100);
                    return (
                      <div key={key} className="text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-slate-800 truncate">{label}</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900 ml-2">
                            {count}x
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Kotak Masuk Masukan & Laporan Bug */}
          <section>
            <div className="flex items-center gap-2 mb-2">
              <MessageSquareText className="w-4 h-4 text-blue-800" />
              <h3 className="text-sm font-bold text-slate-900">
                Kotak Masuk Masukan & Laporan Bug Pengguna ({feedbackLogs.length})
              </h3>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Pengirim & Sekolah</th>
                    <th>Kategori</th>
                    <th>Isi Pesan / Kendala</th>
                  </tr>
                </thead>
                <tbody>
                  {feedbackLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-slate-500 py-5">
                        Belum ada masukan atau laporan bug yang dikirim oleh pengguna.
                      </td>
                    </tr>
                  ) : (
                    feedbackLogs.map((fb) => (
                      <tr key={fb.id}>
                        <td className="whitespace-nowrap font-mono text-[11px] text-slate-600">
                          {new Date(fb.timestamp).toLocaleString('id-ID')}
                        </td>
                        <td>
                          <div className="font-semibold text-slate-900">{fb.namaLengkap}</div>
                          <div className="text-[11px] text-slate-600">{fb.asalSekolah}</div>
                        </td>
                        <td className="whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              fb.kategori === 'Lapor Bug-Error'
                                ? 'text-red-700'
                                : fb.kategori === 'Saran Fitur'
                                  ? 'text-blue-800'
                                  : 'text-slate-700'
                            }`}
                          >
                            {fb.kategori}
                          </span>
                        </td>
                        <td className="text-slate-800">{fb.pesan}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Active Users Table */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              Tabel Log Pengguna Aktif
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th>Nama Lengkap</th>
                    <th>Asal Sekolah</th>
                    <th>Kontak</th>
                    <th>Perangkat & Akses Terakhir</th>
                    <th className="text-right">Dokumen</th>
                    <th>Status</th>
                    <th className="text-right">Kontrol Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-slate-500 py-6">
                        Belum ada pengguna yang terdaftar melalui Gatekeeper.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isBanned = u.status === 'Diblokir';
                      return (
                        <tr key={u.deviceId}>
                          <td>
                            <div className="font-semibold text-slate-900">{u.namaLengkap}</div>
                            <div className="font-mono text-[10px] text-slate-500">{u.deviceId}</div>
                          </td>
                          <td className="text-slate-700">{u.asalSekolah}</td>
                          <td className="text-slate-700">{u.kontak}</td>
                          <td>
                            <div className="text-slate-800">{u.deviceInfo}</div>
                            <div className="text-[10px] text-slate-500">
                              {new Date(u.lastAccessAt).toLocaleString('id-ID')}
                            </div>
                          </td>
                          <td className="text-right font-mono font-bold tabular-nums">
                            {u.documentCount}
                          </td>
                          <td>
                            {isBanned ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Diblokir
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Aman
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleBan(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap ${
                                isBanned
                                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                  : 'text-red-800 bg-red-50 border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {isBanned ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Unban</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3 h-3" />
                                  <span>Blokir</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Security Violation Logs */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              Log Peringatan Keamanan & Percobaan Kloning
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="doc-table text-xs">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Pengguna / Perangkat</th>
                    <th>Jenis Pelanggaran</th>
                    <th>Detail Kejadian</th>
                    <th>Domain</th>
                  </tr>
                </thead>
                <tbody>
                  {securityLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-slate-500 py-6">
                        Belum ada aktivitas pelanggaran keamanan yang tercatat.
                      </td>
                    </tr>
                  ) : (
                    securityLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="whitespace-nowrap font-mono text-[11px] text-slate-600">
                          {new Date(log.timestamp).toLocaleString('id-ID')}
                        </td>
                        <td>
                          <div className="font-semibold text-slate-900">{log.namaLengkap}</div>
                          <div className="font-mono text-[10px] text-slate-500">{log.deviceId}</div>
                        </td>
                        <td className="font-semibold text-red-700">{log.jenisPelanggaran}</td>
                        <td className="text-slate-700">{log.detail}</td>
                        <td className="font-mono text-[11px] text-slate-600">{log.domain}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Google Analytics 4 & Webhook Config */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="border border-slate-200 rounded-md p-4 bg-slate-50">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-4 h-4 text-blue-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Integrasi Google Analytics 4 (Opsional)
                </h3>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Masukkan Measurement ID Google Analytics 4 / Firebase (format{' '}
                <code className="font-mono">G-XXXXXXXXXX</code>) untuk memantau traffic langsung di
                dasbor Google Analytics Anda.
              </p>
              <form onSubmit={handleSaveGa4} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={gaMeasurementId}
                  onChange={(e) => setGaMeasurementId(e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  aria-label="Google Analytics 4 Measurement ID"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <button
                  type="submit"
                  disabled={savingGa}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md whitespace-nowrap disabled:opacity-60"
                >
                  {savingGa && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan GA4 ID</span>
                </button>
              </form>
            </section>

            <section className="border border-slate-200 rounded-md p-4 bg-slate-50">
              <div className="flex items-center gap-2 mb-2">
                <Link2 className="w-4 h-4 text-blue-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  Integrasi Webhook Google Sheets (Opsional)
                </h3>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Masukkan URL Google Apps Script Web App agar pendaftaran, generasi dokumen, masukan
                pengguna, dan log keamanan terkirim real-time.
              </p>
              <form onSubmit={handleSaveWebhook} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  aria-label="URL Google Apps Script Webhook"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <button
                  type="submit"
                  disabled={savingWebhook}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md whitespace-nowrap disabled:opacity-60"
                >
                  {savingWebhook && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Webhook</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
