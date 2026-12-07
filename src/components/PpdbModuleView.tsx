import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileCheck2,
  Paperclip,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import type { PpdbApplicant, PpdbAttachmentItem, PpdbJalur, PpdbStatus } from '../types/schoolAdmin.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';

const JALUR_OPTIONS: PpdbJalur[] = ['Zonasi', 'Afirmasi', 'Prestasi', 'Mutasi'];
const STATUS_OPTIONS: PpdbStatus[] = ['Proses', 'Diterima', 'Cadangan'];

export const PpdbModuleView: React.FC<{ onNotice?: (msg: string | null) => void }> = ({
  onNotice,
}) => {
  const {
    schoolSettings,
    kopSurat,
    paperSize,
    activeContext,
    ppdbApplicants,
    addPpdbApplicant,
    updatePpdbApplicantStatus,
    removePpdbApplicant,
    promotePpdbApplicantToStudent,
  } = useSchoolContext();

  const [namaLengkap, setNamaLengkap] = useState('');
  const [nik, setNik] = useState('');
  const [nisn, setNisn] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [jalurPendaftaran, setJalurPendaftaran] = useState<PpdbJalur>('Zonasi');
  const [namaOrangTua, setNamaOrangTua] = useState('');
  const [noHpOrangTua, setNoHpOrangTua] = useState('');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [berkasList, setBerkasList] = useState<PpdbAttachmentItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | PpdbStatus>('Semua');
  const [selectedProofApplicant, setSelectedProofApplicant] = useState<PpdbApplicant | null>(null);
  const [targetPromoteClass, setTargetPromoteClass] = useState('Kelas Baru');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const proofPrintRef = useRef<HTMLDivElement | null>(null);
  const proofSheetRef = useRef<HTMLDivElement | null>(null);

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const validFiles = files
      .filter((f) => /\.(pdf|png|jpe?g|webp)$/i.test(f.name) && f.size <= 5_000_000)
      .slice(0, 6);

    if (validFiles.length === 0) {
      setFormError('Berkas harus berformat PDF, PNG, JPG, atau WEBP (maks 5 MB per berkas).');
      return;
    }

    const mapped: PpdbAttachmentItem[] = validFiles.map((f, idx) => ({
      id: `doc-${Date.now().toString(36)}-${idx}`,
      jenisBerkas: f.name.toLowerCase().includes('kk')
        ? 'Kartu Keluarga'
        : f.name.toLowerCase().includes('ijazah') || f.name.toLowerCase().includes('skl')
          ? 'Ijazah / SKL'
          : 'Berkas Persyaratan',
      namaFile: f.name.replace(/[^a-zA-Z0-9._\s-]/g, '').slice(0, 80),
      ukuranKb: Math.max(1, Math.round(f.size / 1024)),
    }));
    setBerkasList((prev) => [...prev, ...mapped]);
    setFormError(null);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !nik.trim() || !namaOrangTua.trim()) {
      setFormError('Nama Lengkap Siswa, NIK, dan Nama Orang Tua/Wali wajib diisi.');
      return;
    }

    const nextSeq = String(ppdbApplicants.length + 1).padStart(4, '0');
    const created: PpdbApplicant = {
      id: `PPDB-${Date.now().toString(36).toUpperCase()}`,
      nomorPendaftaran: `PPDB-${new Date().getFullYear()}-${nextSeq}`,
      tanggalDaftar: new Date().toISOString().slice(0, 10),
      namaLengkap: namaLengkap.trim(),
      nik: nik.replace(/\D+/g, '').slice(0, 16) || nik.trim(),
      nisn: nisn.replace(/\D+/g, '').slice(0, 10) || '-',
      tempatLahir: tempatLahir.trim(),
      tanggalLahir: tanggalLahir.trim(),
      jenisKelamin,
      asalSekolah: asalSekolah.trim(),
      jalurPendaftaran,
      namaOrangTua: namaOrangTua.trim(),
      noHpOrangTua: noHpOrangTua.trim(),
      alamatLengkap: alamatLengkap.trim(),
      statusSeleksi: 'Proses',
      berkas: berkasList,
    };

    addPpdbApplicant(created);
    setNamaLengkap('');
    setNik('');
    setNisn('');
    setTempatLahir('');
    setTanggalLahir('');
    setAsalSekolah('');
    setNamaOrangTua('');
    setNoHpOrangTua('');
    setAlamatLengkap('');
    setBerkasList([]);
    setFormError(null);
    setSelectedProofApplicant(created);
  };

  const filteredApplicants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ppdbApplicants.filter((a) => {
      if (statusFilter !== 'Semua' && a.statusSeleksi !== statusFilter) return false;
      if (!q) return true;
      return (
        a.namaLengkap.toLowerCase().includes(q) ||
        a.nomorPendaftaran.toLowerCase().includes(q) ||
        a.nik.toLowerCase().includes(q) ||
        a.nisn.toLowerCase().includes(q) ||
        a.asalSekolah.toLowerCase().includes(q)
      );
    });
  }, [ppdbApplicants, searchQuery, statusFilter]);

  const counts = useMemo(
    () => ({
      total: ppdbApplicants.length,
      diterima: ppdbApplicants.filter((a) => a.statusSeleksi === 'Diterima').length,
      cadangan: ppdbApplicants.filter((a) => a.statusSeleksi === 'Cadangan').length,
      proses: ppdbApplicants.filter((a) => a.statusSeleksi === 'Proses').length,
    }),
    [ppdbApplicants]
  );

  if (selectedProofApplicant) {
    const schoolLocation = [
      schoolSettings.alamatSekolah,
      schoolSettings.kecamatan,
      schoolSettings.kotaTempatCetak,
      schoolSettings.provinsi,
    ]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');

    return (
      <section className="space-y-4">
        <div className="no-print bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedProofApplicant(null)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Data PPDB</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                printSchoolDocument(
                  proofPrintRef.current,
                  `Bukti_PPDB_${selectedProofApplicant.nomorPendaftaran}`,
                  paperSize,
                  onNotice
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Bukti {paperSize}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (proofSheetRef.current) {
                  void downloadSchoolDocumentPdf(
                    proofSheetRef.current,
                    `Bukti_PPDB_${selectedProofApplicant.nomorPendaftaran}`,
                    paperSize
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF Bukti</span>
            </button>
          </div>
        </div>

        <div ref={proofPrintRef} id="printable-area" className="print-container">
          <div
            ref={proofSheetRef}
            className={`a4-sheet ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} space-y-6 text-slate-900`}
          >
            {/* School Kop Surat */}
            {kopSurat.mode === 'image' && kopSurat.bannerImageDataUrl ? (
              <header className="border-b-2 border-[#0F294A] pb-3">
                <img
                  src={kopSurat.bannerImageDataUrl}
                  alt="Kop Surat Sekolah"
                  className="max-h-28 w-full object-contain mx-auto"
                />
              </header>
            ) : (
              <header className="border-b-2 border-[#0F294A] pb-4 flex items-center justify-between gap-4">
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
                    {blankOr(schoolSettings.namaSekolah)}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {schoolLocation || 'Alamat Sekolah'} · NPSN: {blankOr(schoolSettings.npsn)}
                  </p>
                  {(kopSurat.headerLine3.trim() || kopSurat.emailWebsite.trim()) && (
                    <p className="text-[11px] text-slate-500">
                      {[kopSurat.headerLine3.trim(), kopSurat.emailWebsite.trim()]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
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
              <h3 className="text-base font-bold uppercase text-[#0F294A]">
                TANDA BUKTI PENDAFTARAN PESERTA DIDIK BARU (PPDB)
              </h3>
              <p className="text-xs font-mono text-slate-600">
                Nomor Pendaftaran: {selectedProofApplicant.nomorPendaftaran} · Tahun Pelajaran{' '}
                {blankOr(activeContext.tahunAjaran)}
              </p>
            </div>

            <table className="doc-table">
              <tbody>
                <tr>
                  <th className="w-1/3 bg-slate-50 text-left">Nama Lengkap Calon Siswa</th>
                  <td className="font-semibold">{selectedProofApplicant.namaLengkap}</td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">NIK / NISN</th>
                  <td className="font-mono">
                    {selectedProofApplicant.nik} / {selectedProofApplicant.nisn}
                  </td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Tempat, Tanggal Lahir / L-P</th>
                  <td>
                    {blankOr(selectedProofApplicant.tempatLahir)},{' '}
                    {selectedProofApplicant.tanggalLahir
                      ? formatIndonesianDate(selectedProofApplicant.tanggalLahir)
                      : '—'}{' '}
                    ({selectedProofApplicant.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'})
                  </td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Asal Sekolah</th>
                  <td>{blankOr(selectedProofApplicant.asalSekolah)}</td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Jalur Pendaftaran</th>
                  <td className="font-semibold">{selectedProofApplicant.jalurPendaftaran}</td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Nama Orang Tua / Wali</th>
                  <td>
                    {selectedProofApplicant.namaOrangTua} (Telp/WA:{' '}
                    {blankOr(selectedProofApplicant.noHpOrangTua)})
                  </td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Alamat Domisili</th>
                  <td>{blankOr(selectedProofApplicant.alamatLengkap)}</td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Status Verifikasi Panitia</th>
                  <td className="font-bold">{selectedProofApplicant.statusSeleksi}</td>
                </tr>
                <tr>
                  <th className="bg-slate-50 text-left">Berkas Dilampirkan</th>
                  <td>
                    {selectedProofApplicant.berkas.length > 0
                      ? selectedProofApplicant.berkas
                          .map((b) => `${b.jenisBerkas}: ${b.namaFile} (${b.ukuranKb} KB)`)
                          .join('; ')
                      : 'Diserahkan saat verifikasi berkas fisik'}
                  </td>
                </tr>
              </tbody>
            </table>

            <footer className="pt-8 mt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs print-avoid-break">
              <div className="space-y-14">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-semibold">Orang Tua / Wali Calon Siswa</p>
                </div>
                <p className="font-bold underline">{selectedProofApplicant.namaOrangTua}</p>
              </div>
              <div className="space-y-14 sm:pl-8">
                <div>
                  <p>
                    {blankOr(schoolSettings.kotaTempatCetak)},{' '}
                    {formatIndonesianDate(selectedProofApplicant.tanggalDaftar)}
                  </p>
                  <p className="font-semibold">Panitia PPDB / Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{blankOr(schoolSettings.namaKepalaSekolah)}</p>
                  <p className="font-mono text-[11px] text-slate-600">
                    NIP. {blankOr(schoolSettings.nipKepalaSekolah)}
                  </p>
                </div>
              </div>
            </footer>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header & Metric Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Total Pendaftar PPDB</span>
          <p className="text-2xl font-bold text-[#0F294A] font-mono tabular-nums mt-1">
            {counts.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Status Diterima</span>
          <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
            {counts.diterima}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Status Cadangan</span>
          <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1">
            {counts.cadangan}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Dalam Proses Verifikasi</span>
          <p className="text-2xl font-bold text-slate-700 font-mono tabular-nums mt-1">
            {counts.proses}
          </p>
        </div>
      </div>

      {/* Registration Form */}
      <form
        onSubmit={handleRegisterSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="w-8 h-8 rounded-lg bg-[#0F294A] text-white flex items-center justify-center shrink-0">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0F294A]">
              Formulir Pendaftaran Peserta Didik Baru (PPDB)
            </h2>
            <p className="text-[11px] text-slate-500">
              Input biodata calon siswa, jalur seleksi, data orang tua, dan lampiran berkas persyaratan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Nama Lengkap Calon Siswa *</span>
            <input
              type="text"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">NIK (16 Digit) *</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={16}
              value={nik}
              onChange={(e) => setNik(e.target.value.replace(/\D+/g, '').slice(0, 16))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">NISN (10 Digit)</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={nisn}
              onChange={(e) => setNisn(e.target.value.replace(/\D+/g, '').slice(0, 10))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Jenis Kelamin</span>
            <select
              value={jenisKelamin}
              onChange={(e) => setJenisKelamin(e.target.value as 'L' | 'P')}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Tempat Lahir</span>
            <input
              type="text"
              value={tempatLahir}
              onChange={(e) => setTempatLahir(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Tanggal Lahir</span>
            <input
              type="date"
              value={tanggalLahir}
              onChange={(e) => setTanggalLahir(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Asal Sekolah / TK / SD / SMP</span>
            <input
              type="text"
              value={asalSekolah}
              onChange={(e) => setAsalSekolah(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Jalur Pendaftaran</span>
            <select
              value={jalurPendaftaran}
              onChange={(e) => setJalurPendaftaran(e.target.value as PpdbJalur)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              {JALUR_OPTIONS.map((j) => (
                <option key={j} value={j}>
                  Jalur {j}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Nama Orang Tua / Wali *</span>
            <input
              type="text"
              value={namaOrangTua}
              onChange={(e) => setNamaOrangTua(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">No. HP / WhatsApp Wali</span>
            <input
              type="text"
              value={noHpOrangTua}
              onChange={(e) => setNoHpOrangTua(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Alamat Lengkap Domisili</span>
            <input
              type="text"
              value={alamatLengkap}
              onChange={(e) => setAlamatLengkap(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </label>
        </div>

        {/* Upload Berkas Persyaratan */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">
              Lampiran Berkas (KK, Akta Kelahiran, Ijazah/SKL, Piagam Prestasi — PDF/JPG/PNG)
            </span>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleAttachFiles}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>Lampirkan Berkas</span>
              </button>
            </div>
          </div>

          {berkasList.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {berkasList.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[11px]"
                >
                  <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {b.namaFile} ({b.ukuranKb} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => setBerkasList((prev) => prev.filter((x) => x.id !== b.id))}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {formError && <p className="text-xs font-semibold text-red-700">{formError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan &amp; Terbitkan Bukti Pendaftaran PPDB</span>
          </button>
        </div>
      </form>

      {/* Applicants Management Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F294A]">
              Daftar Calon Peserta Didik Baru ({filteredApplicants.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Verifikasi status seleksi (Proses / Diterima / Cadangan), cetak bukti pendaftaran, atau masukkan ke Master Data Siswa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Semua' | PpdbStatus)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
            >
              <option value="Semua">Semua Status</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIK, atau no. daftar..."
                className="pl-8 pr-3 py-2 border border-slate-300 rounded-lg w-60"
              />
            </div>

            <input
              type="text"
              value={targetPromoteClass}
              onChange={(e) => setTargetPromoteClass(e.target.value)}
              placeholder="Target Rombel"
              className="px-2.5 py-2 border border-slate-300 rounded-lg w-32"
              title="Kelas tujuan saat memindahkan siswa Diterima ke Master Siswa"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="p-2.5 text-left">No. Daftar</th>
                <th className="p-2.5 text-left">Nama Calon Siswa</th>
                <th className="p-2.5 text-left">NIK / NISN</th>
                <th className="p-2.5 text-left">Asal Sekolah</th>
                <th className="p-2.5 text-left">Jalur</th>
                <th className="p-2.5 text-left">Status Seleksi</th>
                <th className="p-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    Belum ada pendaftar PPDB. Gunakan formulir di atas untuk mencatat pendaftaran siswa baru.
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono font-semibold text-[#0F294A] whitespace-nowrap">
                      {a.nomorPendaftaran}
                    </td>
                    <td className="p-2.5">
                      <span className="font-semibold text-slate-900 block">{a.namaLengkap}</span>
                      <span className="text-[11px] text-slate-500">
                        Wali: {a.namaOrangTua} {a.noHpOrangTua ? `(${a.noHpOrangTua})` : ''}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono text-slate-600">
                      {a.nik}
                      <span className="block text-[10px]">NISN: {a.nisn}</span>
                    </td>
                    <td className="p-2.5 text-slate-700">{blankOr(a.asalSekolah, '—')}</td>
                    <td className="p-2.5 font-semibold">{a.jalurPendaftaran}</td>
                    <td className="p-2.5">
                      <select
                        value={a.statusSeleksi}
                        onChange={(e) =>
                          updatePpdbApplicantStatus(a.id, e.target.value as PpdbStatus)
                        }
                        className={`px-2.5 py-1 rounded-md border font-semibold ${
                          a.statusSeleksi === 'Diterima'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : a.statusSeleksi === 'Cadangan'
                              ? 'bg-amber-50 border-amber-300 text-amber-900'
                              : 'bg-slate-50 border-slate-300 text-slate-700'
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedProofApplicant(a)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Bukti</span>
                      </button>
                      {a.statusSeleksi === 'Diterima' && (
                        <button
                          type="button"
                          onClick={() => promotePpdbApplicantToStudent(a.id, targetPromoteClass)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded"
                          title="Salin ke Master Data Siswa"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Ke Master</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Hapus pendaftar ${a.namaLengkap}`}
                        onClick={() => removePpdbApplicant(a.id)}
                        className="p-1 text-slate-400 hover:text-red-600 align-middle"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
