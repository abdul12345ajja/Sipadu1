import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import type { Jenjang, Semester } from '../types/perangkatAjar.ts';
import type {
  SchoolLocationType,
  TeacherMasterEntry,
  TeacherType,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';
import { getFaseOptionsByJenjang, resolveFaseDanKelas } from '../utils/curriculum.ts';
import {
  downloadDapodikEmisTemplateExcel,
  parseDapodikEmisWorkbook,
} from '../utils/dapodikEmisExcel.ts';
import { resolveCurriculumAllocation } from '../data/curriculumStructure.ts';
import { getFlatSubjectOptions } from '../utils/kepka046.ts';
import {
  SEMESTER_DROPDOWN_OPTIONS,
  TAHUN_PELAJARAN_OPTIONS,
  getAllowedJobTitlesForJenjang,
  getGuruKelasSubjectsForClass,
  getInstitutionalTerminology,
  getPermittedClassesForTeacher,
  getPermittedTeacherTypes,
  isTeacherSubjectRestricted,
  sanitizeTugasTambahanForJenjang,
  supportsWakasek,
} from '../utils/schoolGovernance.ts';
import { computeActiveFieldLocks } from '../utils/schoolPricing.ts';
import {
  SCHOOL_LOCATION_OPTIONS,
  getSchoolLocationOption,
} from '../utils/schoolProfileNarratives.ts';
import { KopSuratEditorSection } from './KopSuratEditorSection.tsx';
import { PrincipalDocEditors } from './PrincipalDocEditors.tsx';
import { SearchableSubjectSelect } from './SearchableSubjectSelect.tsx';
import { TeacherDocEditors } from './TeacherDocEditors.tsx';

const JENJANG_OPTIONS: Jenjang[] = ['PAUD', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'MA', 'SMK'];

interface CentralizedInputFormProps {
  role: UserRole;
  subscriptions?: VerifiedPaymentReceipt[];
  onBuyNewMapelBundle?: () => void;
}

export const CentralizedInputForm: React.FC<CentralizedInputFormProps> = ({
  role,
  subscriptions = [],
  onBuyNewMapelBundle,
}) => {
  const {
    schoolSettings,
    masterTeachers,
    masterStudents,
    selectedTeacherId,
    teacherRoleInput,
    principalDocs,
    updateSchoolSettings,
    updatePrincipalDocs,
    addMasterTeacher,
    updateMasterTeacher,
    removeMasterTeacher,
    selectTeacherId,
    updateTeacherRoleInput,
    applyDapodikEmisImport,
    fetchAndSyncByNpsn,
  } = useSchoolContext();

  const [expanded, setExpanded] = useState(true);
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [switchMapelForNewPurchase, setSwitchMapelForNewPurchase] = useState(false);

  const term = useMemo(
    () => getInstitutionalTerminology(schoolSettings.jenjang),
    [schoolSettings.jenjang]
  );
  const allowWakasek = useMemo(
    () => supportsWakasek(schoolSettings.jenjang),
    [schoolSettings.jenjang]
  );
  const allowedJobTitles = useMemo(
    () => getAllowedJobTitlesForJenjang(schoolSettings.jenjang),
    [schoolSettings.jenjang]
  );
  const fieldLocks = useMemo(
    () => computeActiveFieldLocks(subscriptions, role),
    [subscriptions, role]
  );

  const [npsnLoading, setNpsnLoading] = useState(false);
  const [npsnStatus, setNpsnStatus] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const [excelStatus, setExcelStatus] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const initialTeacherFaseKelas = useMemo(
    () => resolveFaseDanKelas(schoolSettings.jenjang),
    [schoolSettings.jenjang]
  );

  const [newTeacher, setNewTeacher] = useState<Omit<TeacherMasterEntry, 'id'>>({
    kodeGuru: '',
    namaGuru: '',
    nikNip: '',
    jenjang: schoolSettings.jenjang,
    fase: initialTeacherFaseKelas.fase,
    kelas: initialTeacherFaseKelas.kelas,
    mataPelajaran:
      getFlatSubjectOptions(schoolSettings.jenjang, initialTeacherFaseKelas.fase)[0] ??
      'Pendidikan Pancasila',
    tugasTambahan: '',
    jtm: 24,
  });
  const [teacherFormError, setTeacherFormError] = useState<string | null>(null);

  const handleLookupNpsn = async () => {
    const cleanDigits = schoolSettings.npsn.replace(/\D+/g, '').slice(0, 8);
    if (!/^\d{8}$/.test(cleanDigits)) {
      setNpsnStatus({
        tone: 'error',
        text: 'Masukkan tepat 8 digit angka NPSN sebelum menarik data sekolah.',
      });
      return;
    }

    setNpsnLoading(true);
    setNpsnStatus(null);
    try {
      const feedback = await fetchAndSyncByNpsn(cleanDigits);
      setNpsnStatus({
        tone: feedback.found ? 'success' : 'info',
        text: feedback.message,
      });
    } catch (err) {
      setNpsnStatus({
        tone: 'info',
        text:
          err instanceof Error
            ? `${err.message} Silakan isi atau sesuaikan profil sekolah secara manual.`
            : 'Gagal menarik NPSN. Silakan isi profil sekolah secara manual.',
      });
    } finally {
      setNpsnLoading(false);
    }
  };

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const result = parseDapodikEmisWorkbook(buffer, schoolSettings.jenjang);

      if (
        result.warnings.length > 0 &&
        result.teachers.length === 0 &&
        result.students.length === 0 &&
        !result.principalUpdate.namaKepalaSekolah
      ) {
        setExcelStatus({
          tone: 'error',
          text: result.warnings[0],
        });
        return;
      }

      applyDapodikEmisImport({
        principalUpdate: result.principalUpdate,
        teachers: result.teachers,
        students: result.students,
      });

      setExcelStatus({
        tone: 'success',
        text: result.summaryText,
      });
    } catch {
      setExcelStatus({
        tone: 'error',
        text: 'File Excel gagal dibaca. Pastikan formatnya .xlsx atau .xls sesuai standar Dapodik / EMIS atau Template SIPADU.',
      });
    }
  };

  const permittedTeacherTypes = useMemo(
    () => getPermittedTeacherTypes(teacherRoleInput.jenjang),
    [teacherRoleInput.jenjang]
  );
  const permittedTeacherClasses = useMemo(
    () => getPermittedClassesForTeacher(teacherRoleInput.jenjang),
    [teacherRoleInput.jenjang]
  );
  const subjectRestriction = useMemo(
    () =>
      isTeacherSubjectRestricted(
        teacherRoleInput.jenjang,
        teacherRoleInput.teacherType,
        teacherRoleInput.mataPelajaran
      ),
    [teacherRoleInput.jenjang, teacherRoleInput.teacherType, teacherRoleInput.mataPelajaran]
  );

  const teacherRoleFaseGroups = useMemo(
    () => getFaseOptionsByJenjang(teacherRoleInput.jenjang),
    [teacherRoleInput.jenjang]
  );
  const teacherRoleKelasList = useMemo(() => {
    const grp =
      teacherRoleFaseGroups.find((g) => g.fase === teacherRoleInput.fase) ??
      teacherRoleFaseGroups[0];
    const phaseClasses = grp?.kelasList ?? permittedTeacherClasses;
    const filtered = phaseClasses.filter((k) => permittedTeacherClasses.includes(k));
    return filtered.length > 0 ? filtered : permittedTeacherClasses;
  }, [teacherRoleFaseGroups, teacherRoleInput.fase, permittedTeacherClasses]);

  const newTeacherFaseGroups = useMemo(
    () => getFaseOptionsByJenjang(newTeacher.jenjang),
    [newTeacher.jenjang]
  );
  const newTeacherKelasList = useMemo(() => {
    const grp =
      newTeacherFaseGroups.find((g) => g.fase === newTeacher.fase) ?? newTeacherFaseGroups[0];
    const permitted = getPermittedClassesForTeacher(newTeacher.jenjang);
    const phaseClasses = grp?.kelasList ?? permitted;
    const filtered = phaseClasses.filter((k) => permitted.includes(k));
    return filtered.length > 0 ? filtered : permitted;
  }, [newTeacherFaseGroups, newTeacher.fase, newTeacher.jenjang]);

  const guruKelasSubjects = useMemo(
    () => getGuruKelasSubjectsForClass(teacherRoleInput.jenjang, teacherRoleInput.kelas),
    [teacherRoleInput.jenjang, teacherRoleInput.kelas]
  );

  const curriculumAllocPreview = useMemo(() => {
    if (!teacherRoleInput.mataPelajaran.trim()) return null;
    return resolveCurriculumAllocation(
      teacherRoleInput.jenjang,
      teacherRoleInput.fase,
      teacherRoleInput.kelas,
      teacherRoleInput.mataPelajaran,
      teacherRoleInput.semester
    );
  }, [
    teacherRoleInput.jenjang,
    teacherRoleInput.fase,
    teacherRoleInput.kelas,
    teacherRoleInput.mataPelajaran,
    teacherRoleInput.semester,
  ]);

  const handleTeacherRoleJenjangChange = (nextJenjang: Jenjang) => {
    const resolved = resolveFaseDanKelas(nextJenjang);
    const nextPermittedTypes = getPermittedTeacherTypes(nextJenjang);
    const nextTeacherType: TeacherType = nextPermittedTypes.includes(teacherRoleInput.teacherType)
      ? teacherRoleInput.teacherType
      : 'bidang_studi';
    const nextMapel =
      fieldLocks.mataPelajaran && !switchMapelForNewPurchase
        ? teacherRoleInput.mataPelajaran
        : nextTeacherType === 'wali_kelas'
          ? (getGuruKelasSubjectsForClass(nextJenjang, resolved.kelas)[0] ??
            'Pendidikan Pancasila')
          : (getFlatSubjectOptions(nextJenjang, resolved.fase)[0] ??
            teacherRoleInput.mataPelajaran);
    updateTeacherRoleInput({
      ...teacherRoleInput,
      jenjang: nextJenjang,
      teacherType: nextTeacherType,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: nextMapel,
    });
  };

  const handleTeacherRoleFaseChange = (nextFase: string) => {
    const resolved = resolveFaseDanKelas(teacherRoleInput.jenjang, nextFase);
    const validOptions = getFlatSubjectOptions(teacherRoleInput.jenjang, resolved.fase);
    const nextMapel =
      fieldLocks.mataPelajaran && !switchMapelForNewPurchase
        ? teacherRoleInput.mataPelajaran
        : validOptions.includes(teacherRoleInput.mataPelajaran)
          ? teacherRoleInput.mataPelajaran
          : (validOptions[0] ?? teacherRoleInput.mataPelajaran);
    updateTeacherRoleInput({
      ...teacherRoleInput,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: nextMapel,
    });
  };

  const handleNewTeacherJenjangChange = (nextJenjang: Jenjang) => {
    const resolved = resolveFaseDanKelas(nextJenjang);
    const firstMapel =
      getFlatSubjectOptions(nextJenjang, resolved.fase)[0] ?? 'Pendidikan Pancasila';
    setNewTeacher((prev) => ({
      ...prev,
      jenjang: nextJenjang,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: firstMapel,
    }));
  };

  const handleNewTeacherFaseChange = (nextFase: string) => {
    const resolved = resolveFaseDanKelas(newTeacher.jenjang, nextFase);
    const validOptions = getFlatSubjectOptions(newTeacher.jenjang, resolved.fase);
    setNewTeacher((prev) => ({
      ...prev,
      fase: resolved.fase,
      kelas: resolved.kelas,
      mataPelajaran: validOptions.includes(prev.mataPelajaran)
        ? prev.mataPelajaran
        : (validOptions[0] ?? prev.mataPelajaran),
    }));
  };

  const handleCreateTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newTeacher.namaGuru.trim() ||
      !newTeacher.nikNip.trim() ||
      !newTeacher.mataPelajaran.trim()
    ) {
      setTeacherFormError('Nama Guru, NIK/NIP, dan Mata Pelajaran wajib diisi.');
      return;
    }
    const sanitizedTugas = sanitizeTugasTambahanForJenjang(
      newTeacher.tugasTambahan,
      schoolSettings.jenjang
    );
    const created: TeacherMasterEntry = {
      id: `GURU-${Date.now().toString(36).toUpperCase()}`,
      kodeGuru: newTeacher.kodeGuru?.trim() || `G-${masterTeachers.length + 1}`,
      namaGuru: newTeacher.namaGuru.trim(),
      nikNip: newTeacher.nikNip.trim(),
      jenjang: newTeacher.jenjang,
      fase: newTeacher.fase,
      kelas: newTeacher.kelas,
      mataPelajaran: newTeacher.mataPelajaran.trim(),
      tugasTambahan: sanitizedTugas || undefined,
      jtm: Math.max(0, Number(newTeacher.jtm) || 0),
    };
    addMasterTeacher(created);
    selectTeacherId(created.id);
    setNewTeacher({
      ...newTeacher,
      kodeGuru: '',
      namaGuru: '',
      nikNip: '',
      tugasTambahan: '',
      jtm: 24,
    });
    setTeacherFormError(null);
    setShowAddTeacher(false);
  };

  const activeClassLabel = teacherRoleInput.kelas;
  const activeClassStudentCount = useMemo(() => {
    if (!activeClassLabel.trim()) return masterStudents.length;
    const norm = activeClassLabel.trim().toLowerCase();
    const matched = masterStudents.filter((s) => {
      const k = s.kelasRombel.trim().toLowerCase();
      return k === norm || k.startsWith(norm) || norm.startsWith(k);
    });
    return matched.length > 0 ? matched.length : masterStudents.length;
  }, [activeClassLabel, masterStudents]);

  return (
    <section className="no-print bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      {/* Header Strip */}
      <div className="bg-[#0F294A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-[#0F294A] flex items-center justify-center shrink-0">
            {role === 'principal' ? (
              <Building2 className="w-4 h-4" />
            ) : role === 'operator' ? (
              <Database className="w-4 h-4" />
            ) : (
              <UserCheck className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold tracking-tight">
              {role === 'principal'
                ? 'Master Data Sekolah (NPSN & Dapodik/EMIS) · Editor Manajerial Kepala Sekolah'
                : role === 'operator'
                  ? 'Pusat Sinkronisasi NPSN, Kop Surat & Master Data Sekolah'
                  : 'Master Sekolah, Kop Surat & Editor Perangkat Pembelajaran Guru'}
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              Perubahan profil NPSN dan Kop Surat tersinkronisasi otomatis ke seluruh peran secara
              real-time tanpa data fiktif.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            <span>Sinkron Lintas Peran</span>
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <span>{expanded ? 'Sembunyikan Formulir' : 'Buka Formulir Data'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-5 space-y-6">
          {fieldLocks.lockSummaryLabels.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  <strong>Lisensi Aktif Terkunci (Anti-Transfer):</strong>{' '}
                  {fieldLocks.lockSummaryLabels.join(' · ')}
                </span>
              </div>
              {role === 'teacher' && fieldLocks.activeMapelBundle && onBuyNewMapelBundle && (
                <button
                  type="button"
                  onClick={() => {
                    setSwitchMapelForNewPurchase(true);
                    onBuyNewMapelBundle();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F294A] hover:bg-[#173B69] text-white font-semibold whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Beli Paket Mapel Baru (Rp 60.000)</span>
                </button>
              )}
            </div>
          )}

          {/* 1. NPSN Auto-Pull + Dapodik/EMIS Excel Import Bar */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* NPSN Lookup Card */}
            <div className="xl:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                  1A. Tarik Profil {term.satuanLabel} Otomatis via NPSN (Sinkron Semua Peran)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Masukkan 8 digit NPSN untuk mengisi Nama {term.satuanLabel}, Jenjang, Alamat,
                  Kecamatan, Kab/Kota, Provinsi, Akreditasi &amp; {term.kepalaLabel}.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  disabled={fieldLocks.npsn}
                  value={schoolSettings.npsn}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D+/g, '').slice(0, 8);
                    updateSchoolSettings({ ...schoolSettings, npsn: digits });
                  }}
                  placeholder="Contoh: 20219845"
                  className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => void handleLookupNpsn()}
                  disabled={npsnLoading}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 shrink-0"
                >
                  {npsnLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{npsnLoading ? 'Menarik Data...' : 'Tarik Data Sekolah'}</span>
                </button>
              </div>

              {npsnStatus && (
                <p
                  className={`text-[11px] rounded-md px-3 py-2 border ${
                    npsnStatus.tone === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : npsnStatus.tone === 'error'
                        ? 'bg-red-50 border-red-200 text-red-900'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {npsnStatus.text}
                </p>
              )}
            </div>

            {/* Dapodik / EMIS Excel Importer Card */}
            <div className="xl:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                  1B. Impor Excel Dapodik / EMIS (.xlsx / .xls)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Pemetaan otomatis Kepala Sekolah, Daftar Guru/PTK ({masterTeachers.length} aktif),
                  dan Daftar Siswa per Rombel ({masterStudents.length} terdaftar).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={(e) => void handleUploadExcel(e)}
                  className="sr-only"
                  aria-label="Unggah file Excel Dapodik atau EMIS"
                />
                <button
                  type="button"
                  onClick={() => excelInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Excel Dapodik / EMIS</span>
                </button>
                <button
                  type="button"
                  onClick={downloadDapodikEmisTemplateExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <Download className="w-3 h-3" />
                  <span>Download Template Excel Kosong</span>
                </button>
              </div>

              {excelStatus && (
                <p
                  className={`text-[11px] rounded-md px-3 py-2 border ${
                    excelStatus.tone === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {excelStatus.text}
                </p>
              )}
            </div>
          </div>

          {/* 2. Identitas Satuan Pendidikan Terpusat (Kolom Satuan Pendidikan & NPSN Terpisah) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                2. Identitas {term.satuanLabel}, NPSN, Wilayah &amp; Tahun Pelajaran
              </h3>
              {!allowWakasek && (
                <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded">
                  Jenjang {schoolSettings.jenjang}: Struktur tanpa Wakasek / Wakamad
                </span>
              )}
            </div>
            <datalist id="sipadu-kabupaten-suggestions">
              <option value="Kabupaten Nusantara" />
            </datalist>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                  <span>{term.isMadrasah ? 'Nama Madrasah' : 'Nama Sekolah'}</span>
                  {fieldLocks.schoolName && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                      <Lock className="w-2.5 h-2.5" /> Terkunci
                    </span>
                  )}
                </span>
                <input
                  type="text"
                  disabled={fieldLocks.schoolName}
                  placeholder={`Isi nama ${term.satuanLabel.toLowerCase()}`}
                  value={schoolSettings.namaSekolah}
                  onChange={(e) =>
                    updateSchoolSettings({ ...schoolSettings, namaSekolah: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                  <span>NPSN (8 Digit)</span>
                  {fieldLocks.npsn && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                      <Lock className="w-2.5 h-2.5" /> Terkunci
                    </span>
                  )}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  disabled={fieldLocks.npsn}
                  placeholder="8 digit NPSN"
                  value={schoolSettings.npsn}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      npsn: e.target.value.replace(/\D+/g, '').slice(0, 8),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Jenjang ({term.sistemDataLabel})</span>
                <select
                  value={schoolSettings.jenjang}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      jenjang: e.target.value as Jenjang,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                >
                  {JENJANG_OPTIONS.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Status Akreditasi</span>
                <input
                  type="text"
                  placeholder="Misal: A"
                  value={schoolSettings.statusAkreditasi}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      statusAkreditasi: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Jumlah Peserta Didik Total</span>
                <input
                  type="number"
                  min={0}
                  value={schoolSettings.jumlahSiswa}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      jumlahSiswa: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Jumlah Rombel</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Misal: 6"
                  value={schoolSettings.jumlahRombel ?? 0}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      jumlahRombel: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">
                  Satuan Biaya BOSP / Murid (Rp/Thn)
                </span>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={schoolSettings.satuanBiayaBos ?? 950000}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      satuanBiayaBos: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                />
                {schoolSettings.jumlahSiswa > 0 && (
                  <p className="text-[10.5px] font-medium text-emerald-700">
                    Estimasi Pagu BOSP: Rp{' '}
                    {(
                      schoolSettings.jumlahSiswa * (schoolSettings.satuanBiayaBos ?? 950000)
                    ).toLocaleString('id-ID')}{' '}
                    / tahun
                  </p>
                )}
              </label>

              <div className="sm:col-span-2 lg:col-span-4 rounded-lg border border-blue-200 bg-blue-50/40 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="font-semibold text-[#0F294A]">
                    Keadaan / Karakteristik &amp; Lokasi Sekolah
                  </span>
                  <select
                    value={schoolSettings.lokasiSekolah ?? ''}
                    onChange={(e) =>
                      updateSchoolSettings({
                        ...schoolSettings,
                        lokasiSekolah: e.target.value as SchoolLocationType,
                      })
                    }
                    className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#0F294A]"
                  >
                    <option value="">Pilih karakteristik &amp; lokasi sekolah...</option>
                    {SCHOOL_LOCATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10.5px] leading-snug text-slate-600">
                    {getSchoolLocationOption(schoolSettings.lokasiSekolah)?.shortDesc ||
                      'Narasi Bab I KSP/KOM, RKJM, RKT, EDS/Rapor Pendidikan, serta tema kokurikuler akan menyesuaikan otomatis berdasarkan pilihan ini.'}
                  </p>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-[#0F294A]">
                    Catatan Singkat Kondisi Sekolah (Opsional)
                  </span>
                  <textarea
                    rows={2}
                    placeholder="Misal: berjarak 2 km dari pasar desa, jaringan seluler kadang lemah saat hujan, mayoritas orang tua pekebun sawit..."
                    value={schoolSettings.catatanLokasiSekolah ?? ''}
                    onChange={(e) =>
                      updateSchoolSettings({
                        ...schoolSettings,
                        catatanLokasiSekolah: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-blue-300 rounded-md bg-white text-slate-900 focus:outline-none focus:border-[#0F294A]"
                  />
                </label>
              </div>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Alamat Lengkap Jalan</span>
                <input
                  type="text"
                  placeholder="Jl. ..."
                  value={schoolSettings.alamatSekolah}
                  onChange={(e) =>
                    updateSchoolSettings({ ...schoolSettings, alamatSekolah: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Desa / Kelurahan</span>
                <input
                  type="text"
                  value={schoolSettings.desaKelurahan}
                  onChange={(e) =>
                    updateSchoolSettings({ ...schoolSettings, desaKelurahan: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Kecamatan</span>
                <input
                  type="text"
                  value={schoolSettings.kecamatan}
                  onChange={(e) =>
                    updateSchoolSettings({ ...schoolSettings, kecamatan: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700">
                  Kabupaten / Kota (Tempat Cetak)
                </span>
                <input
                  type="text"
                  list="sipadu-kabupaten-suggestions"
                  placeholder="Misal: Kabupaten Nusantara"
                  value={schoolSettings.kotaTempatCetak}
                  onChange={(e) =>
                    updateSchoolSettings({
                      ...schoolSettings,
                      kotaTempatCetak: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Provinsi</span>
                <input
                  type="text"
                  value={schoolSettings.provinsi}
                  onChange={(e) =>
                    updateSchoolSettings({ ...schoolSettings, provinsi: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700 flex items-center gap-2">
                  <span>Tahun Pelajaran, Semester &amp; Tanggal Cetak</span>
                  {fieldLocks.tahunAjaran && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                      <Lock className="w-2.5 h-2.5" /> Tahun Pelajaran Terkunci Lisensi
                    </span>
                  )}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    disabled={fieldLocks.tahunAjaran}
                    value={schoolSettings.tahunAjaran}
                    onChange={(e) =>
                      updateSchoolSettings({
                        ...schoolSettings,
                        tahunAjaran: e.target.value,
                      })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-md bg-white font-mono focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                  >
                    <option value="">Pilih Tahun Pelajaran...</option>
                    {schoolSettings.tahunAjaran &&
                      !TAHUN_PELAJARAN_OPTIONS.includes(
                        schoolSettings.tahunAjaran as (typeof TAHUN_PELAJARAN_OPTIONS)[number]
                      ) && (
                        <option value={schoolSettings.tahunAjaran}>
                          {schoolSettings.tahunAjaran}
                        </option>
                      )}
                    {TAHUN_PELAJARAN_OPTIONS.map((ta) => (
                      <option key={ta} value={ta}>
                        {ta}
                      </option>
                    ))}
                  </select>
                  <select
                    value={schoolSettings.semester}
                    onChange={(e) =>
                      updateSchoolSettings({
                        ...schoolSettings,
                        semester: e.target.value as Semester,
                      })
                    }
                    className="px-2 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                  >
                    {SEMESTER_DROPDOWN_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={schoolSettings.tanggalCetak}
                    onChange={(e) =>
                      updateSchoolSettings({ ...schoolSettings, tanggalCetak: e.target.value })
                    }
                    className="px-2 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                  />
                </div>
              </label>
            </div>
          </div>

          {/* 2B. Data Pejabat Penandatangan & Pengesahan (Hanya Peran Kepala Sekolah) */}
          {role === 'principal' && (
            <div className="space-y-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                  2B. Data Penandatangan &amp; Identitas Pejabat Pengesahan (Khusus Kepala Sekolah)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Data pejabat di bawah ini otomatis mengisi Lembar Pengesahan KSP, SK Pemberlakuan,
                  dan lampiran resmi dokumen Kepala Sekolah.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                {/* 1. Data Kepala Sekolah */}
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                  <p className="font-bold text-[#0F294A]">1. Data {term.kepalaLabel}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                        <span>Nama {term.kepalaLabel}</span>
                        {fieldLocks.namaKepalaSekolah && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                            <Lock className="w-2.5 h-2.5" /> Terkunci
                          </span>
                        )}
                      </span>
                      <input
                        type="text"
                        disabled={fieldLocks.namaKepalaSekolah}
                        placeholder="Nama Kepala Sekolah"
                        value={schoolSettings.namaKepalaSekolah}
                        onChange={(e) =>
                          updateSchoolSettings({
                            ...schoolSettings,
                            namaKepalaSekolah: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">NIP {term.kepalaLabel}</span>
                      <input
                        type="text"
                        placeholder="NIP / NUPTK / NIK"
                        value={schoolSettings.nipKepalaSekolah}
                        onChange={(e) =>
                          updateSchoolSettings({
                            ...schoolSettings,
                            nipKepalaSekolah: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                  </div>
                </div>

                {/* 2. Data Pengawas Pembina */}
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                  <p className="font-bold text-[#0F294A]">2. Data {term.pengawasLabel}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Nama {term.pengawasLabel}</span>
                      <input
                        type="text"
                        placeholder="Nama lengkap + gelar"
                        value={principalDocs.pengawasNama}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            pengawasNama: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">
                        NIP / NIK {term.pengawasLabel}
                      </span>
                      <input
                        type="text"
                        placeholder="NIP / NIK"
                        value={principalDocs.pengawasNip}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            pengawasNip: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                  </div>
                </div>

                {/* 3. Data Ketua Komite Sekolah */}
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                  <p className="font-bold text-[#0F294A]">3. Data Ketua {term.komiteLabel}</p>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">
                      Nama Ketua {term.komiteLabel}
                    </span>
                    <input
                      type="text"
                      placeholder={`Nama Ketua ${term.komiteLabel}`}
                      value={principalDocs.kosp.komiteNama ?? ''}
                      onChange={(e) =>
                        updatePrincipalDocs({
                          ...principalDocs,
                          kosp: { ...principalDocs.kosp, komiteNama: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                    />
                  </label>
                </div>

                {/* 4. Data Kepala Dinas Pendidikan Kab./Kota */}
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                  <p className="font-bold text-[#0F294A]">4. Data {term.dinasPengesahJabatan}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">
                        Nama {term.dinasPengesahJabatan}
                      </span>
                      <input
                        type="text"
                        placeholder="Nama lengkap + gelar"
                        value={principalDocs.kosp.dinasPengesahNama ?? ''}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            kosp: { ...principalDocs.kosp, dinasPengesahNama: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">
                        NIP {term.dinasPengesahJabatan}
                      </span>
                      <input
                        type="text"
                        placeholder="NIP Pejabat"
                        value={principalDocs.kosp.dinasPengesahNip ?? ''}
                        onChange={(e) =>
                          updatePrincipalDocs({
                            ...principalDocs,
                            kosp: { ...principalDocs.kosp, dinasPengesahNip: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(role === 'principal' || role === 'operator') && (
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="border-b border-slate-200 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                  {role === 'principal' ? '2C' : '2B'}. Visi &amp; Misi {term.satuanLabel} (Otomatis ke Dokumen 1 KSP/KOM, RKJM &amp; RKT)
                </h3>
                <p className="text-[11px] text-slate-600">
                  Isi Visi dan Misi resmi {term.satuanLabel.toLowerCase()} Anda di bawah ini. Untuk Misi,
                  pisahkan tiap poin per baris agar otomatis tersusun bernomor 1, 2, 3 sejajar rapi
                  pada BAB II Dokumen 1.
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">
                    VISI {term.satuanLabel.toUpperCase()}
                  </span>
                  <textarea
                    rows={3}
                    placeholder={`Contoh: Terwujudnya peserta didik ${term.satuanLabel.toLowerCase()} yang beriman, bertakwa, berakhlak mulia, cerdas, bernalar kritis, kreatif, dan berwawasan global.`}
                    value={principalDocs.kosp.visi}
                    onChange={(e) =>
                      updatePrincipalDocs({
                        ...principalDocs,
                        kosp: { ...principalDocs.kosp, visi: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">
                    MISI {term.satuanLabel.toUpperCase()} (Tiap Baris = 1 Poin Bernomor)
                  </span>
                  <textarea
                    rows={3}
                    placeholder={
                      '1. Menanamkan keimanan, ketakwaan, dan pembiasaan akhlak mulia dalam keseharian.\n2. Menyelenggarakan pembelajaran mendalam yang aktif, kreatif, dan berdiferensiasi.\n3. Mengembangkan budaya literasi, numerasi, serta keterampilan abad ke-21.'
                    }
                    value={principalDocs.kosp.misi}
                    onChange={(e) =>
                      updatePrincipalDocs({
                        ...principalDocs,
                        kosp: { ...principalDocs.kosp, misi: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 3. Custom Kop Surat Instansi & Nomor Surat */}
          <KopSuratEditorSection />

          {/* 4. Master PTK (for Principal & Operator) OR Teacher Identity + Learning Variables */}
          {role === 'principal' || role === 'operator' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                    3. Master Data Guru / PTK ({masterTeachers.length} Terdaftar) &amp; Siswa (
                    {masterStudents.length} Siswa)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Data PTK otomatis mengisi SK Pembagian Tugas Guru, Struktur Organisasi, Rekap
                    Kehadiran, serta Kode Guru pada Jadwal Induk.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddTeacher((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddTeacher ? 'Tutup Form Tambah' : 'Tambah Data Guru'}</span>
                </button>
              </div>

              {showAddTeacher && (
                <form
                  onSubmit={handleCreateTeacher}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Kode Guru (Jadwal)</span>
                      <input
                        type="text"
                        placeholder="Misal: G-01"
                        value={newTeacher.kodeGuru ?? ''}
                        onChange={(e) =>
                          setNewTeacher({ ...newTeacher, kodeGuru: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Nama Lengkap + Gelar *</span>
                      <input
                        type="text"
                        placeholder="Nama lengkap & gelar"
                        value={newTeacher.namaGuru}
                        onChange={(e) =>
                          setNewTeacher({ ...newTeacher, namaGuru: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">NIK / NIP *</span>
                      <input
                        type="text"
                        placeholder="NIP atau NIK 16 digit"
                        value={newTeacher.nikNip}
                        onChange={(e) =>
                          setNewTeacher({ ...newTeacher, nikNip: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">JTM / Minggu</span>
                      <input
                        type="number"
                        min={0}
                        max={48}
                        value={newTeacher.jtm ?? 24}
                        onChange={(e) =>
                          setNewTeacher({
                            ...newTeacher,
                            jtm: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>

                    <datalist id="sipadu-allowed-job-titles">
                      {allowedJobTitles.map((title) => (
                        <option key={title} value={title} />
                      ))}
                    </datalist>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Jabatan / Tugas Tambahan</span>
                      <input
                        type="text"
                        list="sipadu-allowed-job-titles"
                        placeholder={
                          allowWakasek
                            ? `Misal: ${term.isMadrasah ? 'Wakamad' : 'Wakasek'} Kurikulum / Wali Kelas`
                            : 'Misal: Guru Kelas IV / Koordinator TPK'
                        }
                        value={newTeacher.tugasTambahan ?? ''}
                        onChange={(e) =>
                          setNewTeacher({ ...newTeacher, tugasTambahan: e.target.value })
                        }
                        onBlur={(e) =>
                          setNewTeacher({
                            ...newTeacher,
                            tugasTambahan: sanitizeTugasTambahanForJenjang(
                              e.target.value,
                              schoolSettings.jenjang
                            ),
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Jenjang</span>
                      <select
                        value={newTeacher.jenjang}
                        onChange={(e) => handleNewTeacherJenjangChange(e.target.value as Jenjang)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      >
                        {JENJANG_OPTIONS.map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Fase (A–F / Fondasi)</span>
                      <select
                        value={newTeacher.fase}
                        onChange={(e) => handleNewTeacherFaseChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      >
                        {newTeacherFaseGroups.map((g) => (
                          <option key={g.fase} value={g.fase}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Kelas</span>
                      <select
                        value={newTeacher.kelas}
                        onChange={(e) => setNewTeacher({ ...newTeacher, kelas: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                      >
                        {newTeacherKelasList.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                      <span className="block font-semibold text-slate-700">
                        Mata Pelajaran (Agama Terpisah 6 Pilihan &amp; Mapel Umum) *
                      </span>
                      <SearchableSubjectSelect
                        id="new-teacher-mapel"
                        jenjang={newTeacher.jenjang}
                        fase={newTeacher.fase}
                        value={newTeacher.mataPelajaran}
                        onChange={(nextSubject) =>
                          setNewTeacher({ ...newTeacher, mataPelajaran: nextSubject })
                        }
                      />
                    </div>
                  </div>

                  {teacherFormError && (
                    <p className="text-xs font-semibold text-red-700">{teacherFormError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddTeacher(false);
                        setTeacherFormError(null);
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Simpan ke Master Data Guru</span>
                    </button>
                  </div>
                </form>
              )}

              {masterTeachers.length === 0 ? (
                <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center text-xs text-slate-500">
                  Belum ada data PTK / Guru tersimpan. Klik{' '}
                  <strong>Tambah Data Guru</strong> atau gunakan tombol{' '}
                  <strong>Unggah Excel Dapodik / EMIS</strong> di atas.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <th className="py-2 px-2.5 text-left font-semibold">Kode</th>
                        <th className="py-2 px-2.5 text-left font-semibold">Nama Guru</th>
                        <th className="py-2 px-2.5 text-left font-semibold">NIK / NIP</th>
                        <th className="py-2 px-2.5 text-left font-semibold">Mapel &amp; Kelas</th>
                        <th className="py-2 px-2.5 text-left font-semibold">Tugas / Jabatan</th>
                        <th className="py-2 px-2.5 text-center font-semibold">JTM</th>
                        <th className="py-2 px-2.5 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {masterTeachers.map((g, idx) => {
                        const isSelected = selectedTeacherId === g.id;
                        return (
                          <tr
                            key={g.id}
                            className={isSelected ? 'bg-amber-50/60' : 'hover:bg-slate-50'}
                          >
                            <td className="py-1.5 px-2.5 w-20">
                              <input
                                type="text"
                                aria-label={`Kode guru ${g.namaGuru}`}
                                value={g.kodeGuru ?? `G-${idx + 1}`}
                                onChange={(e) =>
                                  updateMasterTeacher({ ...g, kodeGuru: e.target.value })
                                }
                                className="w-16 px-2 py-1 border border-slate-300 rounded font-mono text-[11px]"
                              />
                            </td>
                            <td className="py-1.5 px-2.5 font-semibold text-[#0F294A]">
                              <button
                                type="button"
                                onClick={() => selectTeacherId(g.id)}
                                className="text-left hover:underline"
                              >
                                {g.namaGuru}
                              </button>
                            </td>
                            <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-600">
                              {g.nikNip}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-800">
                              {g.mataPelajaran} ({g.kelas})
                            </td>
                            <td className="py-1.5 px-2.5">
                              <input
                                type="text"
                                list="sipadu-allowed-job-titles"
                                aria-label={`Tugas tambahan ${g.namaGuru}`}
                                placeholder="-"
                                value={g.tugasTambahan ?? ''}
                                onChange={(e) =>
                                  updateMasterTeacher({ ...g, tugasTambahan: e.target.value })
                                }
                                onBlur={(e) =>
                                  updateMasterTeacher({
                                    ...g,
                                    tugasTambahan: sanitizeTugasTambahanForJenjang(
                                      e.target.value,
                                      schoolSettings.jenjang
                                    ),
                                  })
                                }
                                className="w-full px-2 py-1 border border-slate-300 rounded text-[11px]"
                              />
                            </td>
                            <td className="py-1.5 px-2.5 w-20 text-center">
                              <input
                                type="number"
                                min={0}
                                max={48}
                                aria-label={`JTM ${g.namaGuru}`}
                                value={g.jtm ?? 24}
                                onChange={(e) =>
                                  updateMasterTeacher({
                                    ...g,
                                    jtm: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-14 px-2 py-1 border border-slate-300 rounded font-mono text-center text-[11px]"
                              />
                            </td>
                            <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                aria-label={`Hapus ${g.namaGuru}`}
                                onClick={() => removeMasterTeacher(g.id)}
                                className="p-1 text-slate-400 hover:text-red-600 align-middle"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            /* Teacher Centralized Single Form */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                  3. Tipe Guru, Identitas, Mapel &amp; Variabel Utama Perangkat Ajar (
                  {activeClassStudentCount} Siswa Rombel)
                </h3>
                {masterTeachers.length > 0 && (
                  <select
                    aria-label="Isi cepat dari Master Data Guru"
                    value=""
                    onChange={(e) => {
                      const picked = masterTeachers.find((t) => t.id === e.target.value);
                      if (!picked) return;
                      updateTeacherRoleInput({
                        ...teacherRoleInput,
                        namaGuru: fieldLocks.namaGuru ? teacherRoleInput.namaGuru : picked.namaGuru,
                        nikNip: picked.nikNip,
                        jenjang: picked.jenjang,
                        fase: picked.fase,
                        kelas: picked.kelas,
                        mataPelajaran:
                          fieldLocks.mataPelajaran && !switchMapelForNewPurchase
                            ? teacherRoleInput.mataPelajaran
                            : picked.mataPelajaran,
                      });
                    }}
                    className="px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-[11px] font-semibold text-[#0F294A]"
                  >
                    <option value="">Isi Cepat dari Master Guru ({masterTeachers.length})...</option>
                    {masterTeachers.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.namaGuru} · {g.mataPelajaran} ({g.kelas})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Teacher Type Selector (Wali Kelas vs Guru Bidang Studi) */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-[#0F294A] block">
                    Tipe Penugasan Guru ({teacherRoleInput.jenjang})
                  </span>
                  <span className="text-[11px] text-slate-600">
                    {permittedTeacherTypes.includes('wali_kelas')
                      ? 'SD/MI/PAUD dapat memilih Guru Kelas (Wali Kelas) atau Guru Bidang Studi. Wali Kelas dikunci untuk mapel Agama, PJOK, dan Bahasa Inggris.'
                      : `Jenjang ${teacherRoleInput.jenjang} khusus Guru Bidang Studi / Mata Pelajaran.`}
                  </span>
                </div>
                <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={fieldLocks.teacherType || !permittedTeacherTypes.includes('wali_kelas')}
                    onClick={() =>
                      updateTeacherRoleInput({ ...teacherRoleInput, teacherType: 'wali_kelas' })
                    }
                    className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                      teacherRoleInput.teacherType === 'wali_kelas'
                        ? 'bg-[#0F294A] text-white'
                        : 'text-slate-700 hover:text-[#0F294A]'
                    }`}
                  >
                    Guru Kelas (Wali Kelas)
                  </button>
                  <button
                    type="button"
                    disabled={fieldLocks.teacherType}
                    onClick={() =>
                      updateTeacherRoleInput({ ...teacherRoleInput, teacherType: 'bidang_studi' })
                    }
                    className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                      teacherRoleInput.teacherType === 'bidang_studi'
                        ? 'bg-[#0F294A] text-white'
                        : 'text-slate-700 hover:text-[#0F294A]'
                    }`}
                  >
                    Guru Bidang Studi / Mapel
                  </button>
                </div>
              </div>

              {subjectRestriction.restricted && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-900">
                  <Lock className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{subjectRestriction.reason}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                    <span>Nama Lengkap Guru (+ Gelar)</span>
                    {fieldLocks.namaGuru && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                        <Lock className="w-2.5 h-2.5" /> Terkunci
                      </span>
                    )}
                  </span>
                  <input
                    type="text"
                    disabled={fieldLocks.namaGuru}
                    placeholder="Nama guru pengampu"
                    value={teacherRoleInput.namaGuru}
                    onChange={(e) =>
                      updateTeacherRoleInput({ ...teacherRoleInput, namaGuru: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">NIK / NIP Guru</span>
                  <input
                    type="text"
                    placeholder="NIP / NIK 16 digit"
                    value={teacherRoleInput.nikNip}
                    onChange={(e) =>
                      updateTeacherRoleInput({ ...teacherRoleInput, nikNip: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Jenjang</span>
                  <select
                    value={teacherRoleInput.jenjang}
                    onChange={(e) => handleTeacherRoleJenjangChange(e.target.value as Jenjang)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                  >
                    {JENJANG_OPTIONS.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Fase (A–F / Fondasi)</span>
                  <select
                    value={teacherRoleInput.fase}
                    onChange={(e) => handleTeacherRoleFaseChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                  >
                    {teacherRoleFaseGroups.map((g) => (
                      <option key={g.fase} value={g.fase}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">
                    Kelas / Rombel ({teacherRoleInput.jenjang})
                  </span>
                  <select
                    value={teacherRoleInput.kelas}
                    onChange={(e) =>
                      updateTeacherRoleInput({ ...teacherRoleInput, kelas: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                  >
                    <option value="">Pilih Kelas...</option>
                    {teacherRoleKelasList.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                    <span>Semester &amp; Tahun Ajaran</span>
                    {fieldLocks.tahunAjaran && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                        <Lock className="w-2.5 h-2.5" /> TA Terkunci
                      </span>
                    )}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={teacherRoleInput.semester}
                      onChange={(e) =>
                        updateTeacherRoleInput({
                          ...teacherRoleInput,
                          semester: e.target.value as Semester,
                        })
                      }
                      className="px-2 py-2 border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F294A]"
                    >
                      {SEMESTER_DROPDOWN_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <select
                      disabled={fieldLocks.tahunAjaran}
                      value={teacherRoleInput.tahunAjaran}
                      onChange={(e) =>
                        updateTeacherRoleInput({
                          ...teacherRoleInput,
                          tahunAjaran: e.target.value,
                        })
                      }
                      className="px-2 py-2 border border-slate-300 rounded-md bg-white font-mono focus:outline-none focus:border-[#0F294A] disabled:bg-slate-100 disabled:text-slate-600"
                    >
                      <option value="">Pilih TA...</option>
                      {teacherRoleInput.tahunAjaran &&
                        !TAHUN_PELAJARAN_OPTIONS.includes(
                          teacherRoleInput.tahunAjaran as (typeof TAHUN_PELAJARAN_OPTIONS)[number]
                        ) && (
                          <option value={teacherRoleInput.tahunAjaran}>
                            {teacherRoleInput.tahunAjaran}
                          </option>
                        )}
                      {TAHUN_PELAJARAN_OPTIONS.map((ta) => (
                        <option key={ta} value={ta}>
                          {ta}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 flex items-center justify-between gap-1">
                    <span>Alokasi JP / Smt &amp; JP/Mg</span>
                    {curriculumAllocPreview && (
                      <span className="text-[10px] font-mono text-emerald-700">
                        Resmi: {curriculumAllocPreview.jpPerMinggu} JP/mg
                      </span>
                    )}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={650}
                      placeholder="JP/Smt"
                      value={teacherRoleInput.alokasiWaktuJp || ''}
                      onChange={(e) =>
                        updateTeacherRoleInput({
                          ...teacherRoleInput,
                          alokasiWaktuJp: Math.max(0, Math.min(650, Number(e.target.value) || 0)),
                        })
                      }
                      className="px-2 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={24}
                      placeholder="JP/Mg"
                      value={teacherRoleInput.jpPerMinggu || ''}
                      onChange={(e) =>
                        updateTeacherRoleInput({
                          ...teacherRoleInput,
                          jpPerMinggu: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                        })
                      }
                      className="px-2 py-2 border border-slate-300 rounded-md font-mono focus:outline-none focus:border-[#0F294A]"
                    />
                  </div>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Materi Pokok / Topik Utama</span>
                  <input
                    type="text"
                    placeholder="Opsional (otomatis dari Bab/Elemen CP)"
                    value={teacherRoleInput.materiPokok}
                    onChange={(e) =>
                      updateTeacherRoleInput({ ...teacherRoleInput, materiPokok: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                  />
                </label>

                {/* Role-Specific Subject Selection: Wali Kelas (5 Class Mapel Switcher, No Dropdown) vs Bidang Studi (1 Single Dropdown) */}
                {teacherRoleInput.teacherType === 'wali_kelas' ? (
                  <div className="space-y-2 sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F294A]">
                        5 Mata Pelajaran Guru Kelas ({teacherRoleInput.kelas || 'Kelas 1'})
                      </span>
                      <span className="text-[10px] font-medium text-slate-600">
                        PAI/Rumpun PAI, PJOK &amp; B. Inggris terkunci (Guru Bidang Studi)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {guruKelasSubjects.map((subj) => {
                        const isActive = teacherRoleInput.mataPelajaran === subj;
                        const lockedOtherMapel =
                          fieldLocks.mataPelajaran && !switchMapelForNewPurchase && !isActive;
                        const subjAlloc = resolveCurriculumAllocation(
                          teacherRoleInput.jenjang,
                          teacherRoleInput.fase,
                          teacherRoleInput.kelas || 'Kelas 1',
                          subj,
                          teacherRoleInput.semester
                        );
                        return (
                          <button
                            key={subj}
                            type="button"
                            disabled={lockedOtherMapel}
                            onClick={() =>
                              updateTeacherRoleInput({ ...teacherRoleInput, mataPelajaran: subj })
                            }
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                              isActive
                                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                : 'bg-white text-slate-700 border-slate-300 hover:border-[#0F294A] disabled:opacity-50'
                            }`}
                          >
                            <span>{subj}</span>
                            {teacherRoleInput.jenjang !== 'PAUD' && (
                              <span
                                className={`text-[10px] font-mono ${
                                  isActive ? 'text-amber-300' : 'text-slate-500'
                                }`}
                              >
                                {subjAlloc.jpPerMinggu} JP
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {teacherRoleInput.jenjang !== 'PAUD'
                        ? 'Wali Kelas SD/MI membuka otomatis 5 mapel kelas (Pendidikan Pancasila, Bahasa Indonesia, Matematika, IPAS, Seni Budaya). Klik salah satu mapel untuk mengisi CP, TP, ATP, Prota, Promes & Modul secara otomatis.'
                        : 'Fase Fondasi PAUD: Pembelajaran Intrakurikuler Terpadu aktif otomatis.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="teacher-role-mapel" className="font-semibold text-slate-700">
                        Mata Pelajaran yang Diampu ({teacherRoleInput.jenjang})
                      </label>
                      {fieldLocks.mataPelajaran && fieldLocks.activeMapelBundle && (
                        <button
                          type="button"
                          onClick={() => setSwitchMapelForNewPurchase((prev) => !prev)}
                          className="text-[11px] font-semibold text-amber-800 hover:underline"
                        >
                          {switchMapelForNewPurchase
                            ? 'Batal Pilih Mapel Baru'
                            : 'Ganti Mapel untuk Pembelian Baru'}
                        </button>
                      )}
                    </div>

                    <SearchableSubjectSelect
                      id="teacher-role-mapel"
                      jenjang={teacherRoleInput.jenjang}
                      fase={teacherRoleInput.fase}
                      disabled={fieldLocks.mataPelajaran && !switchMapelForNewPurchase}
                      value={teacherRoleInput.mataPelajaran}
                      onChange={(nextSubject) =>
                        updateTeacherRoleInput({ ...teacherRoleInput, mataPelajaran: nextSubject })
                      }
                    />

                    {curriculumAllocPreview && teacherRoleInput.mataPelajaran.trim() && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-md px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-emerald-900 font-medium">
                          Struktur Resmi: {curriculumAllocPreview.jpPerMinggu} JP/minggu ·{' '}
                          {curriculumAllocPreview.semesterJp} JP/semester ·{' '}
                          {curriculumAllocPreview.annualJp} JP/tahun
                        </span>
                        <span className="text-emerald-800 font-semibold">
                          {curriculumAllocPreview.regulationRef}
                        </span>
                      </div>
                    )}

                    {fieldLocks.activeMapelBundle && switchMapelForNewPurchase && onBuyNewMapelBundle && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-300 rounded-md px-3 py-2 text-[11px] text-amber-950">
                        <span>
                          Pilih mapel baru di atas, lalu buka aksesnya dengan Paket Mapel Baru.
                        </span>
                        <button
                          type="button"
                          onClick={onBuyNewMapelBundle}
                          className="px-2.5 py-1 rounded bg-[#0F294A] text-white font-semibold whitespace-nowrap"
                        >
                          Bayar Paket Mapel Baru (Rp 60.000)
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <label className="space-y-1 sm:col-span-2">
                  <span className="font-semibold text-slate-700">
                    Ringkasan Tujuan Pembelajaran Utama (Opsional)
                  </span>
                  <input
                    type="text"
                    placeholder="Ketik tujuan pembelajaran utama jika ingin menimpa teks ATP standar"
                    value={teacherRoleInput.tujuanPembelajaran}
                    onChange={(e) =>
                      updateTeacherRoleInput({
                        ...teacherRoleInput,
                        tujuanPembelajaran: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F294A]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 5. Role-Specific Deep Structured Document Editors */}
          {role === 'principal' && <PrincipalDocEditors />}
          {role === 'teacher' && <TeacherDocEditors />}
        </div>
      )}
    </section>
  );
};
