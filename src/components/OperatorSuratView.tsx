import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  FileSpreadsheet,
  Inbox,
  Landmark,
  MailCheck,
  Plus,
  Printer,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  buildOfficialLetterNumber,
  SURAT_KLASIFIKASI_OPTIONS,
  type SuratAgendaEntry,
  type SuratJenis,
  type SuratSifat,
} from '../../shared/siapbosTypes.ts';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import { exportBukuAgendaExcel } from '../utils/arkasImport.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import {
  deleteSuratAgendaFromCloud,
  saveSuratAgendaToCloud,
} from '../utils/siapbosClient.ts';

const BULAN_OPTIONS = [
  { value: 'ALL', label: 'Semua Bulan' },
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

interface OperatorSuratViewProps {
  schoolKey: string;
  suratAgenda: SuratAgendaEntry[];
  kodeSingkatSurat: string;
  cloudSynced: boolean;
  onAgendaUpdated: (nextAgenda: SuratAgendaEntry[], synced: boolean) => void;
  onOpenSiapbos?: () => void;
  onNotice?: (msg: string | null) => void;
}

export const OperatorSuratView: React.FC<OperatorSuratViewProps> = ({
  schoolKey,
  suratAgenda,
  kodeSingkatSurat,
  cloudSynced,
  onAgendaUpdated,
  onOpenSiapbos,
  onNotice,
}) => {
  const { schoolSettings, kopSurat, paperSize } = useSchoolContext();
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = String(new Date().getFullYear());

  const [activeTab, setActiveTab] = useState<'masuk' | 'keluar' | 'agenda'>('agenda');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Shared Form State
  const [kodeKlasifikasi, setKodeKlasifikasi] = useState('421');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggalSurat, setTanggalSurat] = useState(todayIso);
  const [tanggalAgenda, setTanggalAgenda] = useState(todayIso);
  const [asalAtauTujuan, setAsalAtauTujuan] = useState('');
  const [perihal, setPerihal] = useState('');
  const [sifatSurat, setSifatSurat] = useState<SuratSifat>('Biasa');
  const [disposisiAtauPenandatangan, setDisposisiAtauPenandatangan] = useState(
    schoolSettings.namaKepalaSekolah || 'Kepala Sekolah'
  );
  const [ringkasanIsi, setRingkasanIsi] = useState('');
  const [lampiranNama, setLampiranNama] = useState('');
  const [saving, setSaving] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

  // Buku Agenda Filters
  const [filterJenis, setFilterJenis] = useState<'ALL' | SuratJenis>('ALL');
  const [filterSumber, setFilterSumber] = useState<'ALL' | 'OPERATOR' | 'SIAPBOS'>('ALL');
  const [filterBulan, setFilterBulan] = useState<string>('ALL');
  const [filterTahun, setFilterTahun] = useState<string>(currentYear);
  const [searchQuery, setSearchQuery] = useState('');

  const agendaPrintRef = useRef<HTMLDivElement | null>(null);
  const agendaSheetRef = useRef<HTMLDivElement | null>(null);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>([currentYear]);
    suratAgenda.forEach((s) => yrs.add(String(s.tahunSurat || s.tanggalSurat.slice(0, 4))));
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [currentYear, suratAgenda]);

  const nextAgendaNoMasuk = useMemo(() => {
    const yr = Number(tanggalSurat.slice(0, 4)) || Number(currentYear);
    return (
      suratAgenda
        .filter((s) => s.jenisSurat === 'MASUK' && s.tahunSurat === yr)
        .reduce((m, s) => Math.max(m, s.nomorAgenda), 0) + 1
    );
  }, [currentYear, suratAgenda, tanggalSurat]);

  const nextAgendaNoKeluar = useMemo(() => {
    const yr = Number(tanggalSurat.slice(0, 4)) || Number(currentYear);
    return (
      suratAgenda
        .filter((s) => s.jenisSurat === 'KELUAR' && s.tahunSurat === yr)
        .reduce((m, s) => Math.max(m, s.nomorAgenda), 0) + 1
    );
  }, [currentYear, suratAgenda, tanggalSurat]);

  const counts = useMemo(() => {
    const masuk = suratAgenda.filter((s) => s.jenisSurat === 'MASUK').length;
    const keluar = suratAgenda.filter((s) => s.jenisSurat === 'KELUAR').length;
    const siapbosSynced = suratAgenda.filter((s) => s.sumberModul === 'SIAPBOS').length;
    return { total: suratAgenda.length, masuk, keluar, siapbosSynced };
  }, [suratAgenda]);

  const filteredAgenda = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...suratAgenda]
      .sort(
        (a, b) =>
          b.tanggalSurat.localeCompare(a.tanggalSurat) || b.nomorAgenda - a.nomorAgenda
      )
      .filter((s) => {
        if (filterJenis !== 'ALL' && s.jenisSurat !== filterJenis) return false;
        if (filterSumber !== 'ALL' && s.sumberModul !== filterSumber) return false;
        if (filterTahun !== 'ALL' && String(s.tahunSurat) !== filterTahun) return false;
        if (filterBulan !== 'ALL' && s.tanggalSurat.slice(5, 7) !== filterBulan) return false;
        if (!q) return true;
        return (
          s.nomorSurat.toLowerCase().includes(q) ||
          s.asalAtauTujuan.toLowerCase().includes(q) ||
          s.perihal.toLowerCase().includes(q) ||
          s.ringkasanIsi.toLowerCase().includes(q)
        );
      });
  }, [filterBulan, filterJenis, filterSumber, filterTahun, searchQuery, suratAgenda]);

  const resetForm = () => {
    setEditingId(null);
    setKodeKlasifikasi('421');
    setNomorSurat('');
    setTanggalSurat(todayIso);
    setTanggalAgenda(todayIso);
    setAsalAtauTujuan('');
    setPerihal('');
    setSifatSurat('Biasa');
    setDisposisiAtauPenandatangan(schoolSettings.namaKepalaSekolah || 'Kepala Sekolah');
    setRingkasanIsi('');
    setLampiranNama('');
  };

  const handleGenerateAutoNumber = () => {
    const nextNo = buildOfficialLetterNumber({
      kodeKlasifikasi,
      nomorAgenda: nextAgendaNoKeluar,
      kodeSingkatSekolah: kodeSingkatSurat || 'SEK',
      tanggalSurat,
    });
    setNomorSurat(nextNo);
  };

  const handleSaveSurat = async (e: React.FormEvent, jenisSurat: SuratJenis) => {
    e.preventDefault();
    if (!asalAtauTujuan.trim() || !perihal.trim()) {
      setFormFeedback({
        tone: 'error',
        text: `${jenisSurat === 'MASUK' ? 'Asal Pengirim' : 'Tujuan Surat'} dan Perihal wajib diisi.`,
      });
      return;
    }

    setSaving(true);
    setFormFeedback(null);
    try {
      const result = await saveSuratAgendaToCloud(schoolKey, {
        id: editingId ?? undefined,
        jenisSurat,
        kodeKlasifikasi,
        nomorSurat: nomorSurat.trim(),
        tanggalSurat,
        tanggalAgenda,
        asalAtauTujuan: asalAtauTujuan.trim(),
        perihal: perihal.trim(),
        sifatSurat,
        disposisiAtauPenandatangan: disposisiAtauPenandatangan.trim(),
        ringkasanIsi: ringkasanIsi.trim(),
        lampiranNama: lampiranNama.trim(),
        sumberModul: 'OPERATOR',
      });
      onAgendaUpdated(result.suratAgenda, result.synced);
      resetForm();
      setFormFeedback({
        tone: 'success',
        text: `Surat ${jenisSurat === 'MASUK' ? 'Masuk' : 'Keluar'} No. Agenda ${String(
          result.entry.nomorAgenda
        ).padStart(3, '0')} (${result.entry.nomorSurat}) tersimpan & otomatis masuk Buku Agenda.`,
      });
      setActiveTab('agenda');
    } catch (err) {
      setFormFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan surat ke Buku Agenda.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditEntry = (entry: SuratAgendaEntry) => {
    setEditingId(entry.id);
    setKodeKlasifikasi(entry.kodeKlasifikasi);
    setNomorSurat(entry.nomorSurat);
    setTanggalSurat(entry.tanggalSurat);
    setTanggalAgenda(entry.tanggalAgenda);
    setAsalAtauTujuan(entry.asalAtauTujuan);
    setPerihal(entry.perihal);
    setSifatSurat(entry.sifatSurat);
    setDisposisiAtauPenandatangan(entry.disposisiAtauPenandatangan);
    setRingkasanIsi(entry.ringkasanIsi);
    setLampiranNama(entry.lampiranNama || '');
    setFormFeedback(null);
    setActiveTab(entry.jenisSurat === 'MASUK' ? 'masuk' : 'keluar');
  };

  const handleDeleteEntry = async (id: string) => {
    const res = await deleteSuratAgendaFromCloud(schoolKey, id);
    onAgendaUpdated(res.suratAgenda, res.synced);
    onNotice?.('Catatan surat telah dihapus dari Buku Agenda.');
  };

  const selectedMonthLabel =
    BULAN_OPTIONS.find((b) => b.value === filterBulan)?.label || 'Semua Bulan';

  return (
    <section className="space-y-5">
      {/* Header & Cloud Sync Banner */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <MailCheck className="w-5 h-5 text-[#0F294A]" />
            <h2 className="text-lg font-bold text-[#0F294A]">
              Administrasi Surat Masuk, Surat Keluar &amp; Buku Agenda Sekolah
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Setiap surat yang diinput otomatis tersinkronisasi ke Buku Agenda. Surat dinas dari modul{' '}
            <strong>SIAPBOS (Surat Tugas, SPPD, SPK, Pengantar SPJ)</strong> juga otomatis masuk ke
            register <strong>Surat Keluar</strong> tanpa input ganda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
              cloudSynced
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{cloudSynced ? 'Tersinkronisasi Online' : 'Tersimpan Otomatis'}</span>
          </div>
          {onOpenSiapbos && (
            <button
              type="button"
              onClick={onOpenSiapbos}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F294A] text-white hover:bg-[#173B69] transition-colors"
            >
              <Landmark className="w-3.5 h-3.5 text-amber-300" />
              <span>Pindah ke Ruang SIAPBOS</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Buku Agenda</span>
          <p className="text-2xl font-bold text-[#0F294A] font-mono tabular-nums">{counts.total}</p>
          <p className="text-[11px] text-slate-500">Arsip surat aktif</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Surat Masuk</span>
          <p className="text-2xl font-bold text-sky-700 font-mono tabular-nums">{counts.masuk}</p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            No. Agenda Berikutnya: {String(nextAgendaNoMasuk).padStart(3, '0')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Surat Keluar</span>
          <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {counts.keluar}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            No. Agenda Berikutnya: {String(nextAgendaNoKeluar).padStart(3, '0')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Auto-Sync SIAPBOS</span>
          <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums">
            {counts.siapbosSynced}
          </p>
          <p className="text-[11px] text-slate-500">ST, SPPD, SPK &amp; Pengantar SPJ</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('agenda');
            setFormFeedback(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'agenda'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Buku Agenda &amp; Laporan ({suratAgenda.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setActiveTab('masuk');
            setFormFeedback(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'masuk'
              ? 'bg-sky-700 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>Input Surat Masuk</span>
        </button>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setActiveTab('keluar');
            setFormFeedback(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'keluar'
              ? 'bg-emerald-700 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Input Surat Keluar</span>
        </button>
      </div>

      {formFeedback && (
        <div
          className={`no-print rounded-xl px-4 py-3 text-xs border flex items-center gap-2 ${
            formFeedback.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{formFeedback.text}</span>
        </div>
      )}

      {/* FORM SURAT MASUK / KELUAR */}
      {(activeTab === 'masuk' || activeTab === 'keluar') && (
        <form
          onSubmit={(e) => void handleSaveSurat(e, activeTab === 'masuk' ? 'MASUK' : 'KELUAR')}
          className="no-print bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-[#0F294A]">
                {editingId
                  ? `Edit Data ${activeTab === 'masuk' ? 'Surat Masuk' : 'Surat Keluar'}`
                  : activeTab === 'masuk'
                    ? 'Formulir Pencatatan Surat Masuk'
                    : 'Formulir Penerbitan & Register Surat Keluar'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nomor Agenda otomatis:{' '}
                <strong className="font-mono text-[#0F294A]">
                  {String(
                    activeTab === 'masuk' ? nextAgendaNoMasuk : nextAgendaNoKeluar
                  ).padStart(3, '0')}
                </strong>
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
              >
                Batal Edit (Input Baru)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kode Klasifikasi Surat
              </label>
              <select
                value={kodeKlasifikasi}
                onChange={(e) => setKodeKlasifikasi(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {SURAT_KLASIFIKASI_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Surat {activeTab === 'keluar' ? '(Kosongkan atau klik Auto-Nomor)' : 'Asal'}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={nomorSurat}
                  onChange={(e) => setNomorSurat(e.target.value)}
                  placeholder={
                    activeTab === 'masuk'
                      ? 'Contoh: 421.2/108/DISDIK/2026'
                      : 'Klik Generate Otomatis atau ketik nomor manual...'
                  }
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                />
                {activeTab === 'keluar' && (
                  <button
                    type="button"
                    onClick={handleGenerateAutoNumber}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F294A] bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-lg shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto-Nomor</span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Surat
              </label>
              <input
                type="date"
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeTab === 'masuk' ? 'Tanggal Diterima / Agenda' : 'Tanggal Dikirim'}
              </label>
              <input
                type="date"
                value={tanggalAgenda}
                onChange={(e) => setTanggalAgenda(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sifat Surat
              </label>
              <select
                value={sifatSurat}
                onChange={(e) => setSifatSurat(e.target.value as SuratSifat)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Biasa">Biasa</option>
                <option value="Penting">Penting</option>
                <option value="Segera">Segera</option>
                <option value="Rahasia">Rahasia</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeTab === 'masuk'
                  ? 'Instansi Pengirim / Asal Surat *'
                  : 'Instansi / Penerima Tujuan Surat *'}
              </label>
              <input
                type="text"
                value={asalAtauTujuan}
                onChange={(e) => setAsalAtauTujuan(e.target.value)}
                placeholder={
                  activeTab === 'masuk'
                    ? 'Contoh: Dinas Pendidikan Kab/Kota / Kemenag'
                    : 'Contoh: Kepala Dinas Pendidikan / Orang Tua Wali Murid'
                }
                required
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {activeTab === 'masuk' ? 'Disposisi Kepada' : 'Penanda Tangan'}
              </label>
              <input
                type="text"
                value={disposisiAtauPenandatangan}
                onChange={(e) => setDisposisiAtauPenandatangan(e.target.value)}
                placeholder="Kepala Sekolah / Bendahara BOS / TU"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Perihal / Pokok Surat *
              </label>
              <input
                type="text"
                value={perihal}
                onChange={(e) => setPerihal(e.target.value)}
                placeholder="Contoh: Undangan Rapat Koordinasi Pengelolaan Dana BOSP TA 2026"
                required
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Berkas / Lampiran (Opsional)
              </label>
              <input
                type="text"
                value={lampiranNama}
                onChange={(e) => setLampiranNama(e.target.value)}
                placeholder="Contoh: 1 Berkas Undangan.pdf"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ringkasan Isi / Catatan Tindak Lanjut
              </label>
              <textarea
                rows={2}
                value={ringkasanIsi}
                onChange={(e) => setRingkasanIsi(e.target.value)}
                placeholder="Catatan singkat isi surat atau instruksi disposisi..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('agenda')}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Lihat Buku Agenda
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan ke Buku Agenda'
                    : `Simpan ${activeTab === 'masuk' ? 'Surat Masuk' : 'Surat Keluar'} ke Cloud`}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* BUKU AGENDA & LAPORAN PDF/EXCEL */}
      {activeTab === 'agenda' && (
        <div className="space-y-4">
          {/* Filter & Action Toolbar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nomor surat, perihal, atau instansi..."
                  className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value as 'ALL' | SuratJenis)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">Semua (Masuk &amp; Keluar)</option>
                <option value="MASUK">Surat Masuk Saja</option>
                <option value="KELUAR">Surat Keluar Saja</option>
              </select>

              <select
                value={filterBulan}
                onChange={(e) => setFilterBulan(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {BULAN_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={filterTahun}
                  onChange={(e) => setFilterTahun(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                >
                  <option value="ALL">Semua Tahun</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <select
                  value={filterSumber}
                  onChange={(e) =>
                    setFilterSumber(e.target.value as 'ALL' | 'OPERATOR' | 'SIAPBOS')
                  }
                  className="flex-1 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">Semua Sumber</option>
                  <option value="OPERATOR">Operator</option>
                  <option value="SIAPBOS">SIAPBOS</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-600">
                Menampilkan <strong className="font-mono">{filteredAgenda.length}</strong> catatan
                surat ({selectedMonthLabel} {filterTahun === 'ALL' ? '' : filterTahun}).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportBukuAgendaExcel(filteredAgenda, schoolSettings.namaSekolah)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Ekspor Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printSchoolDocument(
                      agendaPrintRef.current,
                      `Buku_Agenda_Surat_${filterTahun}`,
                      paperSize,
                      onNotice
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak {paperSize}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (agendaSheetRef.current) {
                      void downloadSchoolDocumentPdf(
                        agendaSheetRef.current,
                        `Buku_Agenda_Surat_${filterTahun}`,
                        paperSize
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Table (Screen) */}
          <div className="no-print bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <th className="py-2.5 px-3 text-left font-semibold w-16">Agenda</th>
                    <th className="py-2.5 px-3 text-left font-semibold w-24">Jenis</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Nomor &amp; Tanggal</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Asal / Tujuan</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Perihal &amp; Sumber</th>
                    <th className="py-2.5 px-3 text-right font-semibold w-24">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAgenda.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada surat pada periode ini. Klik <strong>Input Surat Masuk</strong>,{' '}
                        <strong>Input Surat Keluar</strong>, atau buat Surat Tugas/SPPD/SPK di{' '}
                        <strong>SIAPBOS</strong>.
                      </td>
                    </tr>
                  ) : (
                    filteredAgenda.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-[#0F294A]">
                          #{String(item.nomorAgenda).padStart(3, '0')}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                              item.jenisSurat === 'MASUK'
                                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {item.jenisSurat === 'MASUK' ? 'Masuk' : 'Keluar'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-mono font-semibold text-slate-900">
                            {item.nomorSurat}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Tgl: {item.tanggalSurat} · Klas. {item.kodeKlasifikasi}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 font-medium">
                          {item.asalAtauTujuan}
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-900">{item.perihal}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.sumberModul === 'SIAPBOS'
                              ? `Terhubung Otomatis SIAPBOS (${item.jenisDokumenSiapbos || 'BOSP'})`
                              : `Operator · ${item.disposisiAtauPenandatangan}`}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditEntry(item)}
                              title="Edit"
                              className="p-1.5 text-slate-600 hover:text-[#0F294A] hover:bg-slate-100 rounded"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEntry(item.id)}
                              title="Hapus"
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Printable F4/A4 Sheet Preview */}
          <div ref={agendaPrintRef} id="printable-area" className="print-container">
            <div
              ref={agendaSheetRef}
              className={`a4-sheet ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} space-y-5 text-slate-900`}
            >
              {kopSurat.mode === 'image' && kopSurat.bannerImageDataUrl ? (
                <header className="border-b-2 border-[#0F294A] pb-3">
                  <img
                    src={kopSurat.bannerImageDataUrl}
                    alt="Kop Surat Sekolah"
                    className="max-h-28 w-full object-contain mx-auto"
                  />
                </header>
              ) : (
                <header className="border-b-2 border-[#0F294A] pb-3 flex items-center justify-between gap-4">
                  <div className="w-16 h-16 flex items-center justify-center shrink-0">
                    {kopSurat.logoKiriDataUrl && (
                      <img
                        src={kopSurat.logoKiriDataUrl}
                        alt="Logo Daerah"
                        className="max-h-16 max-w-16 object-contain"
                      />
                    )}
                  </div>
                  <div className="flex-1 text-center space-y-0.5">
                    {kopSurat.headerLine1.trim() && (
                      <p className="text-xs font-bold uppercase text-[#0F294A]">
                        {kopSurat.headerLine1}
                      </p>
                    )}
                    {kopSurat.headerLine2.trim() && (
                      <p className="text-xs font-bold uppercase text-[#0F294A]">
                        {kopSurat.headerLine2}
                      </p>
                    )}
                    <h2 className="text-lg font-bold uppercase text-[#0F294A] font-serif">
                      {blankOr(schoolSettings.namaSekolah, 'SATUAN PENDIDIKAN')}
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      {blankOr(schoolSettings.alamatSekolah, 'Alamat Sekolah')} · NPSN{' '}
                      {blankOr(schoolSettings.npsn, '—')}
                    </p>
                  </div>
                  <div className="w-16 h-16 flex items-center justify-center shrink-0">
                    {kopSurat.logoKananDataUrl && (
                      <img
                        src={kopSurat.logoKananDataUrl}
                        alt="Logo Sekolah"
                        className="max-h-16 max-w-16 object-contain"
                      />
                    )}
                  </div>
                </header>
              )}

              <div className="text-center space-y-1">
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#0F294A]">
                  BUKU AGENDA &amp; LAPORAN REGISTER SURAT{' '}
                  {filterJenis === 'MASUK'
                    ? 'MASUK'
                    : filterJenis === 'KELUAR'
                      ? 'KELUAR'
                      : 'MASUK DAN KELUAR'}
                </h3>
                <p className="text-xs text-slate-600">
                  Periode: {selectedMonthLabel} {filterTahun === 'ALL' ? '' : `Tahun ${filterTahun}`}
                </p>
              </div>

              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: '8%' }}>No. Agd</th>
                    <th style={{ width: '9%' }}>Jenis</th>
                    <th style={{ width: '21%' }}>Nomor &amp; Tanggal</th>
                    <th style={{ width: '22%' }}>Asal / Tujuan Surat</th>
                    <th style={{ width: '28%' }}>Perihal / Isi Ringkas</th>
                    <th style={{ width: '12%' }}>Ket / Modul</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgenda.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-slate-500">
                        Tidak ada catatan surat pada periode yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    filteredAgenda.map((item) => (
                      <tr key={`print-${item.id}`}>
                        <td className="font-mono tabular-nums text-center">
                          {String(item.nomorAgenda).padStart(3, '0')}
                        </td>
                        <td>{item.jenisSurat}</td>
                        <td>
                          <div className="font-mono text-[10px]">{item.nomorSurat}</div>
                          <div className="text-[10px] text-slate-600">{item.tanggalSurat}</div>
                        </td>
                        <td>{item.asalAtauTujuan}</td>
                        <td>
                          <strong>{item.perihal}</strong>
                          {item.ringkasanIsi ? (
                            <div className="text-[10px] text-slate-600">{item.ringkasanIsi}</div>
                          ) : null}
                        </td>
                        <td className="text-[10px]">
                          {item.sumberModul === 'SIAPBOS' ? 'SIAPBOS' : item.sifatSurat}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <footer className="pt-4 grid grid-cols-2 gap-8 text-xs print-avoid-break">
                <div className="space-y-12">
                  <div>
                    <p>Mengetahui,</p>
                    <p className="font-semibold">Kepala Sekolah</p>
                  </div>
                  <div>
                    <p className="font-bold underline">
                      {blankOr(schoolSettings.namaKepalaSekolah, '____________________')}
                    </p>
                    <p className="font-mono">
                      NIP. {blankOr(schoolSettings.nipKepalaSekolah, '—')}
                    </p>
                  </div>
                </div>
                <div className="space-y-12">
                  <div>
                    <p>
                      {blankOr(schoolSettings.kotaTempatCetak, 'Tempat Cetak')},{' '}
                      {formatIndonesianDate(todayIso)}
                    </p>
                    <p className="font-semibold">Operator / Tata Usaha Sekolah</p>
                  </div>
                  <div>
                    <p className="font-bold underline">__________________________</p>
                    <p>Arsip Administrasi Persuratan</p>
                  </div>
                </div>
              </footer>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
