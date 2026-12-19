import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import {
  downloadStudentTemplateExcel,
  downloadTeacherTemplateExcel,
  formatStudentGenderLabel,
  formatStudentTtl,
  parseStudentMasterFile,
  parseTeacherMasterFile,
} from '../utils/masterDataExcel.ts';

interface MasterDataUploadPanelProps {
  onGoToLetters?: () => void;
  onNotice?: (msg: string | null) => void;
}

export const MasterDataUploadPanel: React.FC<MasterDataUploadPanelProps> = ({
  onGoToLetters,
  onNotice,
}) => {
  const {
    schoolSettings,
    masterStudents,
    masterTeachers,
    bulkUpsertMasterStudents,
    removeMasterStudent,
    clearMasterStudents,
    bulkUpsertMasterTeachers,
    removeMasterTeacher,
    clearMasterTeachers,
  } = useSchoolContext();

  const [tab, setTab] = useState<'siswa' | 'guru'>('siswa');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [searchQuery, setSearchQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const studentFileRef = useRef<HTMLInputElement | null>(null);
  const teacherFileRef = useRef<HTMLInputElement | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return masterStudents;
    return masterStudents.filter((s) =>
      `${s.namaSiswa} ${s.nisn} ${s.nis || ''} ${s.kelasRombel} ${s.namaOrangTua || ''} ${s.alamat || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [masterStudents, searchQuery]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return masterTeachers;
    return masterTeachers.filter((t) =>
      `${t.namaGuru} ${t.nikNip} ${t.pangkatGolongan || ''} ${t.mataPelajaran} ${t.statusKepegawaian || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [masterTeachers, searchQuery]);

  const handleUploadFile = async (kind: 'siswa' | 'guru', file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    setConfirmClear(false);

    try {
      const ext = file.name.toLowerCase().split('.').pop() || '';
      if (!['xlsx', 'xls', 'csv'].includes(ext)) {
        setFeedback({
          tone: 'error',
          text: 'Format berkas tidak didukung. Gunakan file Excel (.xlsx / .xls) atau CSV (.csv).',
        });
        return;
      }

      if (kind === 'siswa') {
        const result = await parseStudentMasterFile(file);
        if (result.entries.length === 0) {
          setFeedback({
            tone: 'error',
            text: result.warnings[0] || 'Gagal membaca data siswa dari berkas tersebut.',
          });
          return;
        }
        bulkUpsertMasterStudents(result.entries, importMode);
        const msg = `Berhasil mengunggah ${result.entries.length} data siswa dari "${file.name}". Data siap dipilih otomatis pada seluruh surat kesiswaan.`;
        setFeedback({ tone: 'success', text: msg });
        onNotice?.(msg);
      } else {
        const result = await parseTeacherMasterFile(file, schoolSettings.jenjang);
        if (result.entries.length === 0) {
          setFeedback({
            tone: 'error',
            text: result.warnings[0] || 'Gagal membaca data guru/PTK dari berkas tersebut.',
          });
          return;
        }
        bulkUpsertMasterTeachers(result.entries, importMode);
        const msg = `Berhasil mengunggah ${result.entries.length} data guru/PTK dari "${file.name}". Data siap dipilih otomatis pada surat tugas dan surat keterangan.`;
        setFeedback({ tone: 'success', text: msg });
        onNotice?.(msg);
      }
    } catch {
      setFeedback({
        tone: 'error',
        text: 'Terjadi kendala saat membaca berkas Excel/CSV. Pastikan berkas tidak rusak dan sesuai template.',
      });
    } finally {
      setBusy(false);
      if (studentFileRef.current) studentFileRef.current.value = '';
      if (teacherFileRef.current) teacherFileRef.current.value = '';
    }
  };

  const handleConfirmClearAll = () => {
    if (tab === 'siswa') {
      clearMasterStudents();
      setFeedback({ tone: 'success', text: 'Seluruh data master siswa berhasil dikosongkan.' });
    } else {
      clearMasterTeachers();
      setFeedback({ tone: 'success', text: 'Seluruh data master guru dan PTK berhasil dikosongkan.' });
    }
    setConfirmClear(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0" />
            <h3 className="text-base font-bold text-[#0F294A]">
              Upload Data Master Siswa &amp; Guru / PTK (Excel / CSV)
            </h3>
          </div>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Unggah satu kali saja dari Excel atau CSV agar saat membuat surat kesiswaan maupun
            surat tugas guru, Operator cukup memilih nama dari daftar untuk mengisi seluruh data
            secara otomatis dalam satu klik. Data tersimpan lokal dan aman di perangkat ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500">Siswa Tersimpan: </span>
            <strong className="font-mono text-[#0F294A]">{masterStudents.length}</strong>
          </div>
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500">Guru / PTK Tersimpan: </span>
            <strong className="font-mono text-[#0F294A]">{masterTeachers.length}</strong>
          </div>
          {onGoToLetters && (
            <button
              type="button"
              onClick={onGoToLetters}
              className="px-3.5 py-2 rounded-lg text-xs font-bold bg-[#0F294A] text-white hover:bg-[#173B69] transition-colors"
            >
              Lanjut ke Katalog Surat →
            </button>
          )}
        </div>
      </div>

      {/* 2 Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('siswa');
            setSearchQuery('');
            setFeedback(null);
            setConfirmClear(false);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
            tab === 'siswa'
              ? 'bg-[#0F294A] text-white border-[#0F294A]'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Upload Data Siswa ({masterStudents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('guru');
            setSearchQuery('');
            setFeedback(null);
            setConfirmClear(false);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
            tab === 'guru'
              ? 'bg-[#0F294A] text-white border-[#0F294A]'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Upload Data Guru &amp; PTK ({masterTeachers.length})</span>
        </button>
      </div>

      {/* Upload Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-900">
              {tab === 'siswa'
                ? 'Langkah Unggah Data Master Siswa'
                : 'Langkah Unggah Data Master Guru dan Tenaga Kependidikan (PTK)'}
            </h4>
            <p className="text-xs text-slate-600">
              {tab === 'siswa'
                ? 'Kolom didukung: Nama Lengkap, NISN, NIS, Kelas, Tempat/Tanggal Lahir, Jenis Kelamin, Nama Orang Tua/Wali, dan Alamat.'
                : 'Kolom didukung: Nama Lengkap, NIP/NUPTK, Pangkat/Golongan, Jabatan/Mapel, dan Status.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              tab === 'siswa' ? downloadStudentTemplateExcel() : downloadTeacherTemplateExcel()
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {tab === 'siswa'
                ? 'Download Template Excel Siswa'
                : 'Download Template Excel Guru'}
            </span>
          </button>
        </div>

        {/* Mode toggle + File Picker */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-slate-700">Mode Unggah:</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700">
              <input
                type="radio"
                name={`import-mode-${tab}`}
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="accent-[#0F294A]"
              />
              <span>Gabungkan (tambah &amp; perbarui)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700">
              <input
                type="radio"
                name={`import-mode-${tab}`}
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
                className="accent-[#0F294A]"
              />
              <span>Ganti seluruh data lama</span>
            </label>
          </div>

          <div>
            <input
              ref={tab === 'siswa' ? studentFileRef : teacherFileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleUploadFile(tab, e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                tab === 'siswa' ? studentFileRef.current?.click() : teacherFileRef.current?.click()
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {busy
                  ? 'Memproses berkas...'
                  : tab === 'siswa'
                    ? 'Pilih Berkas Excel / CSV Siswa'
                    : 'Pilih Berkas Excel / CSV Guru'}
              </span>
            </button>
          </div>
        </div>

        {/* Inline Feedback */}
        {feedback && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
              feedback.tone === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {feedback.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                tab === 'siswa'
                  ? 'Cari nama siswa, NISN, kelas, atau wali...'
                  : 'Cari nama guru, NIP/NUPTK, atau jabatan...'
              }
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F294A]"
            />
          </div>

          {(tab === 'siswa' ? masterStudents.length : masterTeachers.length) > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <span className="text-[11px] font-semibold text-red-700">
                    Hapus seluruh data {tab === 'siswa' ? 'siswa' : 'guru'}?
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmClearAll}
                    className="px-2.5 py-1 text-[11px] font-bold text-white bg-red-600 hover:bg-red-700 rounded"
                  >
                    Ya, Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Kosongkan Daftar</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {tab === 'siswa' ? (
            filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                {masterStudents.length === 0
                  ? 'Belum ada data siswa tersimpan. Unduh Template Excel Siswa lalu unggah untuk mengaktifkan fitur pilih siswa otomatis.'
                  : 'Tidak ada siswa yang sesuai dengan kata kunci pencarian.'}
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <th className="py-2.5 px-3 font-bold">No</th>
                    <th className="py-2.5 px-3 font-bold">Nama Lengkap</th>
                    <th className="py-2.5 px-3 font-bold">NISN / NIS</th>
                    <th className="py-2.5 px-3 font-bold">Kelas</th>
                    <th className="py-2.5 px-3 font-bold">Tempat / Tanggal Lahir</th>
                    <th className="py-2.5 px-3 font-bold">JK</th>
                    <th className="py-2.5 px-3 font-bold">Orang Tua / Wali</th>
                    <th className="py-2.5 px-3 font-bold">Alamat</th>
                    <th className="py-2.5 px-3 font-bold text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">{s.namaSiswa}</td>
                      <td className="py-2 px-3 font-mono text-slate-700">
                        {s.nisn || '-'}
                        {s.nis ? ` / ${s.nis}` : ''}
                      </td>
                      <td className="py-2 px-3 text-slate-700">{s.kelasRombel}</td>
                      <td className="py-2 px-3 text-slate-700">{formatStudentTtl(s) || '-'}</td>
                      <td className="py-2 px-3 text-slate-700">
                        {formatStudentGenderLabel(s.jenisKelamin)}
                      </td>
                      <td className="py-2 px-3 text-slate-700">{s.namaOrangTua || '-'}</td>
                      <td className="py-2 px-3 text-slate-600 max-w-[180px] truncate">
                        {s.alamat || '-'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeMasterStudent(s.id)}
                          aria-label={`Hapus ${s.namaSiswa}`}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : filteredTeachers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {masterTeachers.length === 0
                ? 'Belum ada data guru/PTK tersimpan. Unduh Template Excel Guru lalu unggah untuk mengaktifkan fitur pilih guru otomatis.'
                : 'Tidak ada guru/PTK yang sesuai dengan kata kunci pencarian.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-2.5 px-3 font-bold">No</th>
                  <th className="py-2.5 px-3 font-bold">Nama Lengkap</th>
                  <th className="py-2.5 px-3 font-bold">NIP / NUPTK</th>
                  <th className="py-2.5 px-3 font-bold">Pangkat / Golongan</th>
                  <th className="py-2.5 px-3 font-bold">Jabatan / Mapel</th>
                  <th className="py-2.5 px-3 font-bold">Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">{t.namaGuru}</td>
                    <td className="py-2 px-3 font-mono text-slate-700">{t.nikNip || '-'}</td>
                    <td className="py-2 px-3 text-slate-700">{t.pangkatGolongan || '-'}</td>
                    <td className="py-2 px-3 text-slate-700">{t.mataPelajaran || '-'}</td>
                    <td className="py-2 px-3 text-slate-700">{t.statusKepegawaian || '-'}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeMasterTeacher(t.id)}
                        aria-label={`Hapus ${t.namaGuru}`}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
