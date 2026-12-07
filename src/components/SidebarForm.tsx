import React, { useRef, useState } from 'react';
import { saveAs } from 'file-saver';
import {
  Award,
  BookOpen,
  Compass,
  Download,
  FileCheck2,
  FileUp,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { extractCpFromUploadedFile } from '../services/geminiService.ts';
import type {
  CurriculumPillarMode,
  EkstrakurikulerInput,
  GenerationStage,
  Jenjang,
  KokurikulerInput,
  ModelPembelajaran,
  Semester,
  SiswaEntry,
  TeacherInput,
} from '../types/perangkatAjar.ts';
import {
  generateStudentTemplateCsv,
  getDefaultMenitPerJP,
  getFaseOptionsByJenjang,
  JENIS_EKSTRAKURIKULER_OPTIONS,
  MODEL_PEMBELAJARAN_OPTIONS,
  parseStudentCsv,
  resolveFaseDanKelas,
  TEMA_PROJEK_P5_OPTIONS,
} from '../utils/curriculum.ts';
import { getFlatSubjectOptions, isMadrasahJenjang } from '../utils/kepka046.ts';
import { SearchableSubjectSelect } from './SearchableSubjectSelect.tsx';

interface SidebarFormProps {
  activeMode: CurriculumPillarMode;
  onModeChange: (mode: CurriculumPillarMode) => void;
  input: TeacherInput;
  errors: Partial<Record<keyof TeacherInput, string>>;
  kokurikulerInput: KokurikulerInput;
  kokurikulerErrors: Partial<Record<keyof KokurikulerInput, string>>;
  ekstraInput: EkstrakurikulerInput;
  ekstraErrors: Partial<Record<keyof EkstrakurikulerInput, string>>;
  stage: GenerationStage;
  onChange: (updated: TeacherInput) => void;
  onKokurikulerChange: (updated: KokurikulerInput) => void;
  onEkstraChange: (updated: EkstrakurikulerInput) => void;
  onSubmit: (e: React.FormEvent) => void;
  onLoadSample: () => void;
  onReset: () => void;
  onTrackFeature?: (name: string) => void;
}

const JENJANG_OPTIONS: Array<{ value: Jenjang; label: string }> = [
  { value: 'PAUD', label: 'PAUD / TK' },
  { value: 'SD', label: 'SD (Sekolah Dasar)' },
  { value: 'MI', label: 'MI (Madrasah Ibtidaiyah)' },
  { value: 'SMP', label: 'SMP (Sekolah Menengah Pertama)' },
  { value: 'MTs', label: 'MTs (Madrasah Tsanawiyah)' },
  { value: 'SMA', label: 'SMA (Sekolah Menengah Atas)' },
  { value: 'MA', label: 'MA (Madrasah Aliyah)' },
  { value: 'SMK', label: 'SMK / MAK' },
];

const MODE_OPTIONS: Array<{
  mode: CurriculumPillarMode;
  shortLabel: string;
  desc: string;
}> = [
  {
    mode: 'intrakurikuler',
    shortLabel: 'Intrakurikuler',
    desc: '13 Dokumen Guru Mapel (CP s.d. Analisis)',
  },
  {
    mode: 'kokurikuler',
    shortLabel: 'Kokurikuler P5',
    desc: 'Modul Projek P5 / P5RA Lintas Mapel',
  },
  {
    mode: 'ekstrakurikuler',
    shortLabel: 'Ekstrakurikuler',
    desc: 'Program Tahunan, Jadwal, RAB & Absen',
  },
];

interface StudentRosterSectionProps {
  sectionNumber: string;
  titleLabel: string;
  studentList: SiswaEntry[];
  isGenerating: boolean;
  inputBaseClass: string;
  onChangeList: (nextList: SiswaEntry[]) => void;
  onTrackFeature?: (name: string) => void;
}

const StudentRosterSection: React.FC<StudentRosterSectionProps> = ({
  sectionNumber,
  titleLabel,
  studentList,
  isGenerating,
  inputBaseClass,
  onChangeList,
  onTrackFeature,
}) => {
  const [rosterMode, setRosterMode] = useState<'manual' | 'csv'>('manual');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentNisn, setNewStudentNisn] = useState('');
  const [newStudentJk, setNewStudentJk] = useState<'L' | 'P'>('L');
  const [csvFeedback, setCsvFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddManualStudent = () => {
    const cleanName = newStudentName.trim();
    if (!cleanName) return;
    const nextList: SiswaEntry[] = [
      ...studentList,
      {
        no: studentList.length + 1,
        nisn: newStudentNisn.trim() || undefined,
        namaSiswa: cleanName,
        jenisKelamin: newStudentJk,
      },
    ];
    onChangeList(nextList);
    setNewStudentName('');
    setNewStudentNisn('');
    setCsvFeedback(null);
    onTrackFeature?.('add_student_manual');
  };

  const handleRemoveStudent = (idxToRemove: number) => {
    const nextList = studentList
      .filter((_, idx) => idx !== idxToRemove)
      .map((item, idx) => ({ ...item, no: idx + 1 }));
    onChangeList(nextList);
  };

  const handleClearStudents = () => {
    onChangeList([]);
    setCsvFeedback(null);
  };

  const handleDownloadTemplate = () => {
    const csvContent = '\uFEFF' + generateStudentTemplateCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'Template_Daftar_Siswa_Kurikulum_Merdeka.csv');
    onTrackFeature?.('download_template_siswa');
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseStudentCsv(content);
      if (parsed.students.length > 0) {
        onChangeList(parsed.students);
        setCsvFeedback({
          type: parsed.warnings.length > 0 ? 'warn' : 'ok',
          text:
            parsed.warnings.length > 0
              ? `${parsed.students.length} siswa diimpor. ${parsed.warnings[0]}`
              : `Berhasil mengimpor ${parsed.students.length} nama siswa ke daftar hadir & evaluasi.`,
        });
        onTrackFeature?.('upload_siswa_csv');
      } else {
        setCsvFeedback({
          type: 'warn',
          text: parsed.warnings[0] || 'File CSV tidak berisi nama siswa yang valid.',
        });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-800 shrink-0" />
          <h3 className="text-xs font-bold tracking-wide text-slate-800">
            {sectionNumber}. {titleLabel} ({studentList.length})
          </h3>
        </div>
        {studentList.length > 0 && (
          <button
            type="button"
            onClick={handleClearStudents}
            disabled={isGenerating}
            className="text-[11px] font-medium text-red-700 hover:underline disabled:opacity-50"
          >
            Kosongkan
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-md">
        <button
          type="button"
          onClick={() => setRosterMode('manual')}
          className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors ${
            rosterMode === 'manual'
              ? 'bg-white text-blue-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Input Manual
        </button>
        <button
          type="button"
          onClick={() => setRosterMode('csv')}
          className={`py-1.5 px-2 text-xs font-semibold rounded transition-colors ${
            rosterMode === 'csv'
              ? 'bg-white text-blue-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Unggah File (.csv)
        </button>
      </div>

      {rosterMode === 'manual' ? (
        <div className="space-y-2">
          <input
            type="text"
            value={newStudentName}
            onChange={(e) => setNewStudentName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddManualStudent();
              }
            }}
            disabled={isGenerating}
            placeholder="Ketik nama lengkap siswa..."
            aria-label="Nama siswa baru"
            className={inputBaseClass}
          />
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={newStudentNisn}
              onChange={(e) => setNewStudentNisn(e.target.value)}
              disabled={isGenerating}
              placeholder="NISN (opsional)"
              aria-label="NISN siswa baru"
              className={`${inputBaseClass} col-span-5 font-mono text-xs`}
            />
            <select
              value={newStudentJk}
              onChange={(e) => setNewStudentJk(e.target.value as 'L' | 'P')}
              disabled={isGenerating}
              aria-label="Jenis kelamin siswa"
              className={`${inputBaseClass} col-span-3 text-xs`}
            >
              <option value="L">L</option>
              <option value="P">P</option>
            </select>
            <button
              type="button"
              onClick={handleAddManualStudent}
              disabled={isGenerating || !newStudentName.trim()}
              className="col-span-4 inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download Template Daftar Siswa (.csv)</span>
          </button>

          <div className="border border-dashed border-slate-300 rounded-md p-3 bg-slate-50/70">
            <label
              htmlFor="csv-student-upload"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Unggah Template yang Sudah Diisi (.csv)
            </label>
            <input
              ref={fileInputRef}
              id="csv-student-upload"
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              disabled={isGenerating}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isGenerating}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Pilih File Daftar Siswa (.csv)</span>
            </button>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Format kolom: No, NISN, Nama Siswa, Jenis Kelamin (L/P).
            </p>
          </div>
        </div>
      )}

      {csvFeedback && (
        <p
          className={`text-xs rounded-md px-2.5 py-2 border ${
            csvFeedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {csvFeedback.text}
        </p>
      )}

      {studentList.length > 0 && (
        <div className="border border-slate-200 rounded-md max-h-36 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
          {studentList.map((s, idx) => (
            <div
              key={`${s.no}-${s.namaSiswa}-${idx}`}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
            >
              <div className="min-w-0 truncate">
                <span className="font-mono text-slate-500 mr-1.5">{s.no}.</span>
                <span className="font-medium text-slate-900">{s.namaSiswa}</span>
                {s.jenisKelamin && (
                  <span className="ml-1.5 text-[10px] font-mono text-slate-500">
                    ({s.jenisKelamin})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemoveStudent(idx)}
                aria-label={`Hapus siswa ${s.namaSiswa}`}
                className="p-1 text-slate-400 hover:text-red-600 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export const SidebarForm: React.FC<SidebarFormProps> = ({
  activeMode,
  onModeChange,
  input,
  errors,
  kokurikulerInput,
  kokurikulerErrors,
  ekstraInput,
  ekstraErrors,
  stage,
  onChange,
  onKokurikulerChange,
  onEkstraChange,
  onSubmit,
  onLoadSample,
  onReset,
  onTrackFeature,
}) => {
  const isGenerating =
    stage === 'stage1' || stage === 'stage2' || stage === 'stage3' || stage === 'stage4';

  const faseGroups = getFaseOptionsByJenjang(input.jenjang);
  const activeGroup = faseGroups.find((g) => g.fase === input.fase) ?? faseGroups[0];

  const kokuFaseGroups = getFaseOptionsByJenjang(kokurikulerInput.jenjang);
  const kokuActiveGroup =
    kokuFaseGroups.find((g) => g.fase === kokurikulerInput.fase) ?? kokuFaseGroups[0];

  const [cpUploading, setCpUploading] = useState(false);
  const [cpFeedback, setCpFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const cpFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleField = <K extends keyof TeacherInput>(key: K, value: TeacherInput[K]) => {
    onChange({ ...input, [key]: value });
  };

  const handleKokuField = <K extends keyof KokurikulerInput>(key: K, value: KokurikulerInput[K]) => {
    onKokurikulerChange({ ...kokurikulerInput, [key]: value });
  };

  const handleEkstraField = <K extends keyof EkstrakurikulerInput>(
    key: K,
    value: EkstrakurikulerInput[K]
  ) => {
    onEkstraChange({ ...ekstraInput, [key]: value });
  };

  const handleJenjangChange = (nextJenjang: Jenjang) => {
    const resolved = resolveFaseDanKelas(nextJenjang);
    const defaultMenit = getDefaultMenitPerJP(nextJenjang);
    const oldCatalog = getFlatSubjectOptions(input.jenjang, input.fase);
    const nextCatalog = getFlatSubjectOptions(nextJenjang, resolved.fase);
    const wasOfficial = oldCatalog.includes(input.mataPelajaran);
    const nextMataPelajaran =
      wasOfficial && !nextCatalog.includes(input.mataPelajaran) ? '' : input.mataPelajaran;

    onChange({
      ...input,
      jenjang: nextJenjang,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: nextMataPelajaran,
      menitPerJP: defaultMenit,
    });
  };

  const handleFaseChange = (nextFase: string) => {
    const resolved = resolveFaseDanKelas(input.jenjang, nextFase);
    const oldCatalog = getFlatSubjectOptions(input.jenjang, input.fase);
    const nextCatalog = getFlatSubjectOptions(input.jenjang, resolved.fase);
    const wasOfficial = oldCatalog.includes(input.mataPelajaran);
    const nextMataPelajaran =
      wasOfficial && !nextCatalog.includes(input.mataPelajaran) ? '' : input.mataPelajaran;

    onChange({
      ...input,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: nextMataPelajaran,
    });
  };

  const handleKokuJenjangChange = (nextJenjang: Jenjang) => {
    const resolved = resolveFaseDanKelas(nextJenjang);
    onKokurikulerChange({
      ...kokurikulerInput,
      jenjang: nextJenjang,
      fase: resolved.fase,
      kelas: resolved.kelas,
    });
  };

  const handleKokuFaseChange = (nextFase: string) => {
    const resolved = resolveFaseDanKelas(kokurikulerInput.jenjang, nextFase);
    onKokurikulerChange({
      ...kokurikulerInput,
      fase: resolved.fase,
      kelas: resolved.kelas,
    });
  };

  const handleJenisEkstraChange = (nextJenis: string) => {
    const isCustom = nextJenis.startsWith('Lainnya');
    onEkstraChange({
      ...ekstraInput,
      jenisEkstrakurikuler: nextJenis,
      namaEkstrakurikuler: isCustom ? '' : nextJenis.replace(/\s*\(.*?\)\s*/g, '').trim() || nextJenis,
    });
  };

  const handleCpFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || lowerName.endsWith('.txt');

    if (!isPdf && !isTxt) {
      setCpFeedback({
        type: 'err',
        text: 'Format file tidak didukung. Pilih file CP berformat .pdf atau .txt.',
      });
      if (cpFileInputRef.current) cpFileInputRef.current.value = '';
      return;
    }

    if (isPdf && file.size > 5 * 1024 * 1024) {
      setCpFeedback({ type: 'err', text: 'Ukuran file PDF maksimal 5 MB.' });
      if (cpFileInputRef.current) cpFileInputRef.current.value = '';
      return;
    }

    if (isTxt && file.size > 200 * 1024) {
      setCpFeedback({ type: 'err', text: 'Ukuran file TXT maksimal 200 KB.' });
      if (cpFileInputRef.current) cpFileInputRef.current.value = '';
      return;
    }

    setCpUploading(true);
    setCpFeedback(null);

    try {
      let extractedText = '';
      if (isTxt) {
        const textContent = await file.text();
        extractedText = await extractCpFromUploadedFile({
          fileName: file.name,
          mimeType: 'text/plain',
          textContent,
          mataPelajaran: input.mataPelajaran,
          jenjang: input.jenjang,
          fase: input.fase,
        });
      } else {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const raw = typeof reader.result === 'string' ? reader.result : '';
            const idx = raw.indexOf(',');
            resolve(idx >= 0 ? raw.slice(idx + 1) : raw);
          };
          reader.onerror = () => reject(new Error('Gagal membaca file PDF.'));
          reader.readAsDataURL(file);
        });
        extractedText = await extractCpFromUploadedFile({
          fileName: file.name,
          mimeType: 'application/pdf',
          base64Data,
          mataPelajaran: input.mataPelajaran,
          jenjang: input.jenjang,
          fase: input.fase,
        });
      }

      const trimmedText = String(extractedText || '').trim();
      onChange({
        ...input,
        cpUtama: trimmedText,
        cpFileName: file.name,
      });
      setCpFeedback({
        type: 'ok',
        text: `Teks CP berhasil diekstrak (${trimmedText.length.toLocaleString('id-ID')} karakter).`,
      });
      onTrackFeature?.('upload_cp_file');
    } catch (err) {
      setCpFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memproses file CP.',
      });
    } finally {
      setCpUploading(false);
      if (cpFileInputRef.current) cpFileInputRef.current.value = '';
    }
  };

  const handleClearCpFile = () => {
    onChange({
      ...input,
      cpUtama: '',
      cpFileName: '',
    });
    setCpFeedback(null);
  };

  const inputBaseClass =
    'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:bg-slate-50 disabled:text-slate-500';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';

  const activeModeInfo = MODE_OPTIONS.find((m) => m.mode === activeMode) ?? MODE_OPTIONS[0];

  const ctaLabel =
    activeMode === 'intrakurikuler'
      ? 'Generate 13 Dokumen Intrakurikuler'
      : activeMode === 'kokurikuler'
        ? 'Generate Modul Projek P5 / P5RA'
        : 'Generate Program Ekstrakurikuler';

  const generatingLabel =
    activeMode === 'intrakurikuler'
      ? 'Menyusun 13 Perangkat Ajar...'
      : activeMode === 'kokurikuler'
        ? 'Menyusun Modul Projek P5/P5RA...'
        : 'Menyusun Program Ekstrakurikuler...';

  return (
    <aside
      aria-label="Formulir Input Perangkat Administrasi Kurikulum"
      className="no-print w-full lg:w-[376px] xl:w-[404px] shrink-0 bg-white border-r border-slate-200 flex flex-col lg:h-full"
    >
      {/* Pemilih Mode Perangkat Utama (3 Pilar Kurikulum) */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <Layers className="w-3.5 h-3.5 text-blue-800 shrink-0" />
            <span>Pilih Pilar Kurikulum</span>
          </span>
          <span className="text-[11px] font-medium text-blue-900 truncate">
            {activeModeInfo.desc}
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Pemilih Mode Perangkat Utama"
          className="grid grid-cols-3 gap-1 p-1 bg-slate-200/80 rounded-md"
        >
          {MODE_OPTIONS.map((opt) => {
            const isSelected = activeMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isGenerating}
                onClick={() => onModeChange(opt.mode)}
                className={`py-1.5 px-1.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap text-center ${
                  isSelected
                    ? 'bg-blue-800 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                } disabled:opacity-60`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subheader Aksi Cepat */}
      <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {activeMode === 'intrakurikuler'
              ? 'Input Intrakurikuler'
              : activeMode === 'kokurikuler'
                ? 'Input Projek P5 / P5RA'
                : 'Input Ekstrakurikuler'}
          </h2>
          <p className="text-xs text-slate-500">
            {activeMode === 'intrakurikuler'
              ? 'Isi sekali untuk 13 dokumen sinkron'
              : activeMode === 'kokurikuler'
                ? 'Modul projek lintas mata pelajaran'
                : 'Program kerja tahunan siap cetak'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isGenerating}
            className="px-2.5 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Muat Contoh
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={isGenerating}
            aria-label="Reset Formulir"
            title="Reset Formulir"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex-1 min-h-0 flex flex-col">
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* ============================================================== */}
          {/* MODE 1: INTRAKURIKULER FORM (13 DOKUMEN)                       */}
          {/* ============================================================== */}
          {activeMode === 'intrakurikuler' && (
            <>
              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <BookOpen className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    1. Identitas Penyusun &amp; Sekolah
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="namaGuru" className={labelClass}>
                      Nama Penyusun / Guru <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="namaGuru"
                      type="text"
                      value={input.namaGuru}
                      onChange={(e) => handleField('namaGuru', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: Dra. Siti Aminah, M.Pd."
                      aria-invalid={Boolean(errors.namaGuru)}
                      className={inputBaseClass}
                    />
                    {errors.namaGuru && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.namaGuru}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="nipGuru" className={labelClass}>
                      NIP Penyusun / Guru{' '}
                      <span className="font-normal text-slate-500">(Opsional)</span>
                    </label>
                    <input
                      id="nipGuru"
                      type="text"
                      value={input.nipGuru ?? ''}
                      onChange={(e) => handleField('nipGuru', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: 19800412 200604 2 015"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="satuanPendidikan" className={labelClass}>
                    Nama Satuan Pendidikan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="satuanPendidikan"
                    type="text"
                    value={input.satuanPendidikan}
                    onChange={(e) => handleField('satuanPendidikan', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: SMA Negeri 4 Nusantara"
                    aria-invalid={Boolean(errors.satuanPendidikan)}
                    className={inputBaseClass}
                  />
                  {errors.satuanPendidikan && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.satuanPendidikan}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="namaKepalaSekolah" className={labelClass}>
                      Nama Kepala Sekolah
                    </label>
                    <input
                      id="namaKepalaSekolah"
                      type="text"
                      value={input.namaKepalaSekolah ?? ''}
                      onChange={(e) => handleField('namaKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: Dr. H. Ahmad Fauzi, M.Pd."
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="nipKepalaSekolah" className={labelClass}>
                      NIP Kepala Sekolah{' '}
                      <span className="font-normal text-slate-500">(Opsional)</span>
                    </label>
                    <input
                      id="nipKepalaSekolah"
                      type="text"
                      value={input.nipKepalaSekolah ?? ''}
                      onChange={(e) => handleField('nipKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: 19720817 199802 1 003"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <label htmlFor="kotaPembuatan" className={labelClass}>
                      Kota / Kabupaten Pembuatan
                    </label>
                    <input
                      id="kotaPembuatan"
                      type="text"
                      value={input.kotaPembuatan ?? ''}
                      onChange={(e) => handleField('kotaPembuatan', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: Bandung"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="tanggalPembuatan" className={labelClass}>
                      Tanggal Pembuatan
                    </label>
                    <input
                      id="tanggalPembuatan"
                      type="date"
                      value={input.tanggalPembuatan ?? ''}
                      onChange={(e) => handleField('tanggalPembuatan', e.target.value)}
                      disabled={isGenerating}
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tahunAjaran" className={labelClass}>
                      Tahun Ajaran <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="tahunAjaran"
                      type="text"
                      value={input.tahunAjaran}
                      onChange={(e) => handleField('tahunAjaran', e.target.value)}
                      disabled={isGenerating}
                      placeholder="2025/2026"
                      aria-invalid={Boolean(errors.tahunAjaran)}
                      className={inputBaseClass}
                    />
                    {errors.tahunAjaran && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.tahunAjaran}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="semester" className={labelClass}>
                      Semester <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="semester"
                      value={input.semester}
                      onChange={(e) => handleField('semester', e.target.value as Semester)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <FileCheck2 className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    2. Struktur Kurikulum &amp; Mata Pelajaran
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="jenjang" className={labelClass}>
                      Jenjang
                    </label>
                    <select
                      id="jenjang"
                      value={input.jenjang}
                      onChange={(e) => handleJenjangChange(e.target.value as Jenjang)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {JENJANG_OPTIONS.map((j) => (
                        <option key={j.value} value={j.value}>
                          {j.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="fase" className={labelClass}>
                      Fase
                    </label>
                    <select
                      id="fase"
                      value={input.fase}
                      onChange={(e) => handleFaseChange(e.target.value)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {faseGroups.map((g) => (
                        <option key={g.fase} value={g.fase}>
                          {g.fase}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="kelas" className={labelClass}>
                    Kelas / Kelompok
                  </label>
                  <select
                    id="kelas"
                    value={input.kelas}
                    onChange={(e) => handleField('kelas', e.target.value)}
                    disabled={isGenerating}
                    className={inputBaseClass}
                  >
                    {activeGroup.kelasList.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="mataPelajaran" className={labelClass}>
                    Mata Pelajaran <span className="text-red-600">*</span>
                  </label>
                  <SearchableSubjectSelect
                    id="mataPelajaran"
                    jenjang={input.jenjang}
                    fase={input.fase}
                    value={input.mataPelajaran}
                    disabled={isGenerating}
                    hasError={Boolean(errors.mataPelajaran)}
                    onChange={(nextSubject) => handleField('mataPelajaran', nextSubject)}
                  />
                  {errors.mataPelajaran && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.mataPelajaran}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-medium text-slate-600">
                    Punya dokumen CP khusus?
                  </span>
                  <input
                    ref={cpFileInputRef}
                    id="cp-file-upload"
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={handleCpFileChange}
                    disabled={isGenerating || cpUploading}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => cpFileInputRef.current?.click()}
                    disabled={isGenerating || cpUploading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {cpUploading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Mengekstrak CP...</span>
                      </>
                    ) : (
                      <>
                        <FileUp className="w-3.5 h-3.5 shrink-0" />
                        <span>Unggah File CP (.pdf / .txt)</span>
                      </>
                    )}
                  </button>
                </div>

                {input.cpFileName && input.cpUtama && (
                  <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-900">
                    <span className="truncate font-medium">
                      Acuan CP aktif: <strong>{input.cpFileName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearCpFile}
                      disabled={isGenerating}
                      aria-label="Hapus file CP yang diunggah"
                      className="p-0.5 text-emerald-800 hover:text-red-700 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {cpFeedback && (
                  <p
                    className={`text-[11px] rounded-md px-2.5 py-1.5 border ${
                      cpFeedback.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {cpFeedback.text}
                  </p>
                )}

                <p className="text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200/80 rounded-md px-3 py-2 leading-relaxed">
                  {isMadrasahJenjang(input.jenjang) ? (
                    <>
                      CP &amp; TP Madrasah disusun otomatis sesuai{' '}
                      <strong className="text-slate-900">KMA Nomor 1503 Tahun 2025</strong>,{' '}
                      <strong className="text-slate-900">Moderasi Beragama (P5RA)</strong>,{' '}
                      <strong className="text-slate-900">8 Dimensi Profil Lulusan</strong>, dan{' '}
                      <strong className="text-slate-900">Pembelajaran Mendalam</strong>.
                    </>
                  ) : (
                    <>
                      CP &amp; TP disusun otomatis sesuai{' '}
                      <strong className="text-slate-900">Kepka BSKAP 046/H/KR/2025</strong>,{' '}
                      <strong className="text-slate-900">8 Dimensi Profil Lulusan</strong>, dan{' '}
                      <strong className="text-slate-900">Pembelajaran Mendalam</strong>.
                    </>
                  )}
                </p>
              </section>

              <StudentRosterSection
                sectionNumber="3"
                titleLabel="Daftar Nama Siswa"
                studentList={input.daftarSiswa ?? []}
                isGenerating={isGenerating}
                inputBaseClass={inputBaseClass}
                onChangeList={(nextList) => handleField('daftarSiswa', nextList)}
                onTrackFeature={onTrackFeature}
              />

              <section className="space-y-3">
                <div className="border-b border-slate-100 pb-1.5">
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    4. Teknis Mengajar &amp; Diferensiasi
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="totalJP" className={labelClass}>
                      Total JP / Semester <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="totalJP"
                      type="number"
                      min={2}
                      max={300}
                      value={input.totalJP}
                      onChange={(e) => handleField('totalJP', Number(e.target.value) || 0)}
                      disabled={isGenerating}
                      aria-invalid={Boolean(errors.totalJP)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {errors.totalJP && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.totalJP}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="menitPerJP" className={labelClass}>
                      Durasi Menit / JP <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="menitPerJP"
                      type="number"
                      min={15}
                      max={90}
                      value={input.menitPerJP}
                      onChange={(e) => handleField('menitPerJP', Number(e.target.value) || 0)}
                      disabled={isGenerating}
                      aria-invalid={Boolean(errors.menitPerJP)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {errors.menitPerJP && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.menitPerJP}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="modelPembelajaran" className={labelClass}>
                    Model Pembelajaran Utama
                  </label>
                  <select
                    id="modelPembelajaran"
                    value={input.modelPembelajaran}
                    onChange={(e) =>
                      handleField('modelPembelajaran', e.target.value as ModelPembelajaran)
                    }
                    disabled={isGenerating}
                    className={inputBaseClass}
                  >
                    {MODEL_PEMBELAJARAN_OPTIONS.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="kondisiKelas" className={labelClass}>
                    Kondisi Kelas, Sarpras &amp; Karakteristik Siswa
                  </label>
                  <textarea
                    id="kondisiKelas"
                    rows={3}
                    value={input.kondisiKelas}
                    onChange={(e) => handleField('kondisiKelas', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: 32 siswa beragam gaya belajar, tersedia proyektor, laboratorium, atau keterbatasan akses internet..."
                    className={inputBaseClass}
                  />
                </div>
              </section>
            </>
          )}

          {/* ============================================================== */}
          {/* MODE 2: KOKURIKULER P5 / P5RA FORM                             */}
          {/* ============================================================== */}
          {activeMode === 'kokurikuler' && (
            <>
              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <Compass className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    1. Koordinator, Tim Fasilitator &amp; Sekolah
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="koku-koordinator" className={labelClass}>
                      Koordinator Projek <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="koku-koordinator"
                      type="text"
                      value={kokurikulerInput.namaKoordinator}
                      onChange={(e) => handleKokuField('namaKoordinator', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Contoh: Dra. Siti Aminah, M.Pd."
                      className={inputBaseClass}
                    />
                    {kokurikulerErrors.namaKoordinator && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {kokurikulerErrors.namaKoordinator}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="koku-nip" className={labelClass}>
                      NIP Koordinator <span className="font-normal text-slate-500">(Opsional)</span>
                    </label>
                    <input
                      id="koku-nip"
                      type="text"
                      value={kokurikulerInput.nipKoordinator ?? ''}
                      onChange={(e) => handleKokuField('nipKoordinator', e.target.value)}
                      disabled={isGenerating}
                      placeholder="19800412 200604 2 015"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="koku-fasilitator" className={labelClass}>
                    Tim Fasilitator Lintas Mapel
                  </label>
                  <input
                    id="koku-fasilitator"
                    type="text"
                    value={kokurikulerInput.timFasilitator}
                    onChange={(e) => handleKokuField('timFasilitator', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: Guru Biologi, PPKn, Informatika, B. Indonesia"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label htmlFor="koku-sekolah" className={labelClass}>
                    Nama Satuan Pendidikan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="koku-sekolah"
                    type="text"
                    value={kokurikulerInput.satuanPendidikan}
                    onChange={(e) => handleKokuField('satuanPendidikan', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: SMA Negeri 4 Nusantara / MAN 1 Kota"
                    className={inputBaseClass}
                  />
                  {kokurikulerErrors.satuanPendidikan && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {kokurikulerErrors.satuanPendidikan}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="koku-kepala" className={labelClass}>
                      Nama Kepala Sekolah/Madrasah
                    </label>
                    <input
                      id="koku-kepala"
                      type="text"
                      value={kokurikulerInput.namaKepalaSekolah ?? ''}
                      onChange={(e) => handleKokuField('namaKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Dr. H. Ahmad Fauzi, M.Pd."
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="koku-nip-kepala" className={labelClass}>
                      NIP Kepala Sekolah
                    </label>
                    <input
                      id="koku-nip-kepala"
                      type="text"
                      value={kokurikulerInput.nipKepalaSekolah ?? ''}
                      onChange={(e) => handleKokuField('nipKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="19720817 199802 1 003"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <label htmlFor="koku-kota" className={labelClass}>
                      Kota / Kabupaten
                    </label>
                    <input
                      id="koku-kota"
                      type="text"
                      value={kokurikulerInput.kotaPembuatan ?? ''}
                      onChange={(e) => handleKokuField('kotaPembuatan', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Bandung"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="koku-tanggal" className={labelClass}>
                      Tanggal Pengesahan
                    </label>
                    <input
                      id="koku-tanggal"
                      type="date"
                      value={kokurikulerInput.tanggalPembuatan ?? ''}
                      onChange={(e) => handleKokuField('tanggalPembuatan', e.target.value)}
                      disabled={isGenerating}
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="koku-ta" className={labelClass}>
                      Tahun Ajaran <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="koku-ta"
                      type="text"
                      value={kokurikulerInput.tahunAjaran}
                      onChange={(e) => handleKokuField('tahunAjaran', e.target.value)}
                      disabled={isGenerating}
                      placeholder="2025/2026"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="koku-semester" className={labelClass}>
                      Semester
                    </label>
                    <select
                      id="koku-semester"
                      value={kokurikulerInput.semester}
                      onChange={(e) => handleKokuField('semester', e.target.value as Semester)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <FileCheck2 className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    2. Tema, Topik Projek &amp; Mapel Kolaborasi
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="koku-jenjang" className={labelClass}>
                      Jenjang
                    </label>
                    <select
                      id="koku-jenjang"
                      value={kokurikulerInput.jenjang}
                      onChange={(e) => handleKokuJenjangChange(e.target.value as Jenjang)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {JENJANG_OPTIONS.map((j) => (
                        <option key={j.value} value={j.value}>
                          {j.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="koku-fase" className={labelClass}>
                      Fase
                    </label>
                    <select
                      id="koku-fase"
                      value={kokurikulerInput.fase}
                      onChange={(e) => handleKokuFaseChange(e.target.value)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {kokuFaseGroups.map((g) => (
                        <option key={g.fase} value={g.fase}>
                          {g.fase}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="koku-kelas" className={labelClass}>
                      Kelas / Sasaran
                    </label>
                    <select
                      id="koku-kelas"
                      value={kokurikulerInput.kelas}
                      onChange={(e) => handleKokuField('kelas', e.target.value)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {kokuActiveGroup.kelasList.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="koku-jp" className={labelClass}>
                      Total Alokasi JP Projek <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="koku-jp"
                      type="number"
                      min={10}
                      max={400}
                      value={kokurikulerInput.totalJPProjek}
                      onChange={(e) => handleKokuField('totalJPProjek', Number(e.target.value) || 0)}
                      disabled={isGenerating}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {kokurikulerErrors.totalJPProjek && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {kokurikulerErrors.totalJPProjek}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="koku-tema" className={labelClass}>
                    Tema Utama P5 / P5RA <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="koku-tema"
                    value={kokurikulerInput.temaProjek}
                    onChange={(e) => handleKokuField('temaProjek', e.target.value)}
                    disabled={isGenerating}
                    className={inputBaseClass}
                  >
                    {TEMA_PROJEK_P5_OPTIONS.map((tema) => (
                      <option key={tema} value={tema}>
                        {tema}
                      </option>
                    ))}
                  </select>
                  {kokurikulerErrors.temaProjek && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {kokurikulerErrors.temaProjek}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="koku-topik" className={labelClass}>
                    Topik Spesifik Projek <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="koku-topik"
                    type="text"
                    value={kokurikulerInput.topikProjek}
                    onChange={(e) => handleKokuField('topikProjek', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: Sekolah Nol Sampah Plastik & Eco-Enzyme"
                    className={inputBaseClass}
                  />
                  {kokurikulerErrors.topikProjek && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {kokurikulerErrors.topikProjek}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="koku-mapel" className={labelClass}>
                    Mata Pelajaran Terintegrasi / Kolaborasi <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="koku-mapel"
                    type="text"
                    value={kokurikulerInput.mapelKolaborasi}
                    onChange={(e) => handleKokuField('mapelKolaborasi', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: Biologi, Kimia, Informatika, B. Indonesia"
                    className={inputBaseClass}
                  />
                  {kokurikulerErrors.mapelKolaborasi && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {kokurikulerErrors.mapelKolaborasi}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="koku-kondisi" className={labelClass}>
                    Konteks Sekolah &amp; Lingkungan Projek
                  </label>
                  <textarea
                    id="koku-kondisi"
                    rows={3}
                    value={kokurikulerInput.kondisiSekolah}
                    onChange={(e) => handleKokuField('kondisiSekolah', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Jelaskan potensi lingkungan sekolah, sarpras, atau isu lokal yang diangkat..."
                    className={inputBaseClass}
                  />
                </div>

                <p className="text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200/80 rounded-md px-3 py-2 leading-relaxed">
                  {isMadrasahJenjang(kokurikulerInput.jenjang) ? (
                    <>
                      Modul disusun dengan format <strong className="text-slate-900">P5RA</strong>{' '}
                      (termasuk pemetaan Nilai Rahmatan lil ’Alamin &amp; KMA 1503/2025) beserta 5
                      Tahapan Alur Projek &amp; LKPD siap cetak.
                    </>
                  ) : (
                    <>
                      Modul disusun otomatis dengan 5 tahap alur projek (Pengenalan s.d. Tindak
                      Lanjut), rubrik sumatif 4 level (MB–SAB), dan LKPD Projek.
                    </>
                  )}
                </p>
              </section>

              <StudentRosterSection
                sectionNumber="3"
                titleLabel="Daftar Peserta Projek (Opsional)"
                studentList={kokurikulerInput.daftarSiswa ?? []}
                isGenerating={isGenerating}
                inputBaseClass={inputBaseClass}
                onChangeList={(nextList) => handleKokuField('daftarSiswa', nextList)}
                onTrackFeature={onTrackFeature}
              />
            </>
          )}

          {/* ============================================================== */}
          {/* MODE 3: PROGRAM TAHUNAN EKSTRAKURIKULER FORM                   */}
          {/* ============================================================== */}
          {activeMode === 'ekstrakurikuler' && (
            <>
              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <Award className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    1. Identitas Pembina, Waka &amp; Sekolah
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ekstra-pembina" className={labelClass}>
                      Nama Pembina <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="ekstra-pembina"
                      type="text"
                      value={ekstraInput.namaPembina}
                      onChange={(e) => handleEkstraField('namaPembina', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Dra. Siti Aminah, M.Pd."
                      className={inputBaseClass}
                    />
                    {ekstraErrors.namaPembina && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {ekstraErrors.namaPembina}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="ekstra-nip-pembina" className={labelClass}>
                      NIP Pembina <span className="font-normal text-slate-500">(Opsional)</span>
                    </label>
                    <input
                      id="ekstra-nip-pembina"
                      type="text"
                      value={ekstraInput.nipPembina ?? ''}
                      onChange={(e) => handleEkstraField('nipPembina', e.target.value)}
                      disabled={isGenerating}
                      placeholder="19800412 200604 2 015"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ekstra-waka" className={labelClass}>
                      Waka Kesiswaan <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="ekstra-waka"
                      type="text"
                      value={ekstraInput.namaWakaKesiswaan}
                      onChange={(e) => handleEkstraField('namaWakaKesiswaan', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Budi Santoso, S.Pd., M.M."
                      className={inputBaseClass}
                    />
                    {ekstraErrors.namaWakaKesiswaan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {ekstraErrors.namaWakaKesiswaan}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="ekstra-nip-waka" className={labelClass}>
                      NIP Waka <span className="font-normal text-slate-500">(Opsional)</span>
                    </label>
                    <input
                      id="ekstra-nip-waka"
                      type="text"
                      value={ekstraInput.nipWakaKesiswaan ?? ''}
                      onChange={(e) => handleEkstraField('nipWakaKesiswaan', e.target.value)}
                      disabled={isGenerating}
                      placeholder="19780514 200501 1 008"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ekstra-sekolah" className={labelClass}>
                    Nama Satuan Pendidikan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="ekstra-sekolah"
                    type="text"
                    value={ekstraInput.satuanPendidikan}
                    onChange={(e) => handleEkstraField('satuanPendidikan', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: SMA Negeri 4 Nusantara"
                    className={inputBaseClass}
                  />
                  {ekstraErrors.satuanPendidikan && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {ekstraErrors.satuanPendidikan}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ekstra-kepala" className={labelClass}>
                      Nama Kepala Sekolah/Madrasah
                    </label>
                    <input
                      id="ekstra-kepala"
                      type="text"
                      value={ekstraInput.namaKepalaSekolah ?? ''}
                      onChange={(e) => handleEkstraField('namaKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Dr. H. Ahmad Fauzi, M.Pd."
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="ekstra-nip-kepala" className={labelClass}>
                      NIP Kepala Sekolah
                    </label>
                    <input
                      id="ekstra-nip-kepala"
                      type="text"
                      value={ekstraInput.nipKepalaSekolah ?? ''}
                      onChange={(e) => handleEkstraField('nipKepalaSekolah', e.target.value)}
                      disabled={isGenerating}
                      placeholder="19720817 199802 1 003"
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ekstra-jenjang" className={labelClass}>
                      Jenjang
                    </label>
                    <select
                      id="ekstra-jenjang"
                      value={ekstraInput.jenjang}
                      onChange={(e) => handleEkstraField('jenjang', e.target.value as Jenjang)}
                      disabled={isGenerating}
                      className={inputBaseClass}
                    >
                      {JENJANG_OPTIONS.map((j) => (
                        <option key={j.value} value={j.value}>
                          {j.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ekstra-ta" className={labelClass}>
                      Tahun Ajaran <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="ekstra-ta"
                      type="text"
                      value={ekstraInput.tahunAjaran}
                      onChange={(e) => handleEkstraField('tahunAjaran', e.target.value)}
                      disabled={isGenerating}
                      placeholder="2025/2026"
                      className={inputBaseClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <label htmlFor="ekstra-kota" className={labelClass}>
                      Kota / Kabupaten
                    </label>
                    <input
                      id="ekstra-kota"
                      type="text"
                      value={ekstraInput.kotaPembuatan ?? ''}
                      onChange={(e) => handleEkstraField('kotaPembuatan', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Bandung"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="ekstra-tanggal" className={labelClass}>
                      Tanggal Pengesahan
                    </label>
                    <input
                      id="ekstra-tanggal"
                      type="date"
                      value={ekstraInput.tanggalPembuatan ?? ''}
                      onChange={(e) => handleEkstraField('tanggalPembuatan', e.target.value)}
                      disabled={isGenerating}
                      className={`${inputBaseClass} font-mono text-xs`}
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <FileCheck2 className="w-4 h-4 text-blue-800 shrink-0" />
                  <h3 className="text-xs font-bold tracking-wide text-slate-800">
                    2. Profil &amp; Jadwal Ekstrakurikuler
                  </h3>
                </div>

                <div>
                  <label htmlFor="ekstra-jenis" className={labelClass}>
                    Jenis Ekstrakurikuler
                  </label>
                  <select
                    id="ekstra-jenis"
                    value={ekstraInput.jenisEkstrakurikuler}
                    onChange={(e) => handleJenisEkstraChange(e.target.value)}
                    disabled={isGenerating}
                    className={inputBaseClass}
                  >
                    {JENIS_EKSTRAKURIKULER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ekstra-nama" className={labelClass}>
                    Nama Ekstrakurikuler <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="ekstra-nama"
                    type="text"
                    value={ekstraInput.namaEkstrakurikuler}
                    onChange={(e) => handleEkstraField('namaEkstrakurikuler', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Contoh: Karya Ilmiah Remaja (KIR) & Robotik"
                    className={inputBaseClass}
                  />
                  {ekstraErrors.namaEkstrakurikuler && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {ekstraErrors.namaEkstrakurikuler}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="ekstra-jadwal" className={labelClass}>
                    Jadwal Latihan Rutin
                  </label>
                  <input
                    id="ekstra-jadwal"
                    type="text"
                    value={ekstraInput.jadwalLatihan}
                    onChange={(e) => handleEkstraField('jadwalLatihan', e.target.value)}
                    disabled={isGenerating}
                    placeholder="Setiap Hari Jumat, Pukul 14.30 – 16.30 WIB"
                    className={inputBaseClass}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="ekstra-target" className={labelClass}>
                      Target Peserta
                    </label>
                    <input
                      id="ekstra-target"
                      type="text"
                      value={ekstraInput.targetPeserta}
                      onChange={(e) => handleEkstraField('targetPeserta', e.target.value)}
                      disabled={isGenerating}
                      placeholder="Kelas X & XI"
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="ekstra-anggota" className={labelClass}>
                      Est. Anggota
                    </label>
                    <input
                      id="ekstra-anggota"
                      type="number"
                      min={5}
                      max={300}
                      value={ekstraInput.estimasiAnggota}
                      onChange={(e) =>
                        handleEkstraField('estimasiAnggota', Number(e.target.value) || 20)
                      }
                      disabled={isGenerating}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
              </section>

              <StudentRosterSection
                sectionNumber="3"
                titleLabel="Daftar Anggota (Lampiran Absen)"
                studentList={ekstraInput.daftarSiswa ?? []}
                isGenerating={isGenerating}
                inputBaseClass={inputBaseClass}
                onChangeList={(nextList) => handleEkstraField('daftarSiswa', nextList)}
                onTrackFeature={onTrackFeature}
              />
            </>
          )}
        </div>

        <div className="shrink-0 px-5 py-3 bg-white border-t border-slate-200">
          <button
            type="submit"
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-blue-800 hover:bg-blue-900 text-white font-semibold text-sm px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:bg-blue-400 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{generatingLabel}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{ctaLabel}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </aside>
  );
};
