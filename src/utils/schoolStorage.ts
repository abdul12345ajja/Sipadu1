import type {
  AuthUserSession,
  KopSuratConfig,
  PaperSize,
  PpdbApplicant,
  PrincipalDocsInput,
  SchoolSettings,
  StudentMasterEntry,
  TeacherDocsInput,
  TeacherMasterEntry,
  TeacherRoleInput,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';
import { isSubscriptionSku } from './schoolPricing.ts';

export const DEFAULT_TODAY_ISO = new Date().toISOString().slice(0, 10);

export const EMPTY_SCHOOL_SETTINGS: SchoolSettings = {
  namaSekolah: '',
  npsn: '',
  jenjang: 'SD',
  alamatSekolah: '',
  desaKelurahan: '',
  kecamatan: '',
  kotaTempatCetak: '',
  provinsi: '',
  tanggalCetak: DEFAULT_TODAY_ISO,
  tahunAjaran: '',
  semester: 'Ganjil',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
  statusAkreditasi: '',
  jumlahSiswa: 0,
  jumlahRombel: 0,
  satuanBiayaBos: 950000,
  lokasiSekolah: '',
  catatanLokasiSekolah: '',
};

export const EMPTY_MASTER_TEACHERS: TeacherMasterEntry[] = [];
export const EMPTY_MASTER_STUDENTS: StudentMasterEntry[] = [];

export const EMPTY_KOP_SURAT: KopSuratConfig = {
  mode: 'text',
  headerLine1: '',
  headerLine2: '',
  headerLine3: '',
  emailWebsite: '',
  logoKiriDataUrl: '',
  logoKananDataUrl: '',
  bannerImageDataUrl: '',
  nomorSurat: '',
  includeRegulationRef: false,
  customRegulationLabel: '',
};

export const EMPTY_TEACHER_ROLE_INPUT: TeacherRoleInput = {
  teacherType: 'bidang_studi',
  namaGuru: '',
  nikNip: '',
  jenjang: 'SD',
  fase: 'Fase A',
  kelas: '',
  semester: 'Ganjil',
  tahunAjaran: '',
  mataPelajaran: '',
  alokasiWaktuJp: 0,
  jpPerMinggu: 0,
  materiPokok: '',
  tujuanPembelajaran: '',
};

export const EMPTY_PRINCIPAL_DOCS_INPUT: PrincipalDocsInput = {
  periodeRkjm: '',
  rkjmRingkasan: '',
  rktRingkasan: '',
  paguBosTahunan: 0,
  rkasItems: [],
  kosp: {
    karakteristik: '',
    visi: '',
    misi: '',
    tujuanSekolah: '',
    intrakurikuler: '',
    kokurikuler: '',
    ekstrakurikuler: '',
    perencanaanPembelajaran: '',
    evaluasiPendampingan: '',
    kodePos: '',
    swotStrength: '',
    swotWeakness: '',
    swotOpportunity: '',
    swotThreat: '',
    raporPendidikanCatatan: '',
    pembiasaanProgram: '',
    pengembanganDiri: '',
    timPengembangKurikulum: '',
    tanggalRapatKsp: '',
    pengawasCatatanValidasi: '',
  },
  bulanRekapKehadiran: '',
  teacherAttendance: [],
  studentMutations: [],
  kaldikEvents: [],
  masterSchedule: [],
  supervisiNamaGuru: '',
  supervisiMapelKelas: '',
  supervisiScores: [
    { id: 'sup-1', tahap: 'Pra-Observasi', indikator: 'Kelengkapan Perangkat Ajar (ATP, Modul Ajar, KKTP)', skor: 0, catatan: '' },
    { id: 'sup-2', tahap: 'Pra-Observasi', indikator: 'Kesiapan Media & LKPD Berdiferensiasi', skor: 0, catatan: '' },
    { id: 'sup-3', tahap: 'Observasi Pelaksanaan', indikator: 'Apersepsi, Pertanyaan Pemantik & Pengondisian Kelas', skor: 0, catatan: '' },
    { id: 'sup-4', tahap: 'Observasi Pelaksanaan', indikator: 'Penguasaan Materi & Strategi Pembelajaran Mendalam', skor: 0, catatan: '' },
    { id: 'sup-5', tahap: 'Observasi Pelaksanaan', indikator: 'Interaksi Aktif, Kolaborasi & Asesmen Formatif', skor: 0, catatan: '' },
    { id: 'sup-6', tahap: 'Pasca-Observasi', indikator: 'Refleksi Pembelajaran & Rencana Tindak Lanjut Guru', skor: 0, catatan: '' },
  ],
  pengawasJabatan: '',
  pengawasNama: '',
  pengawasNip: '',
};

export const DEFAULT_PROTA_GANJIL = [
  { id: 'pg-1', bulan: 'Juli', jumlahMinggu: 4, mingguTidakEfektif: 2, keteranganTidakEfektif: 'Libur Awal Tahun & MPLS' },
  { id: 'pg-2', bulan: 'Agustus', jumlahMinggu: 4, mingguTidakEfektif: 0, keteranganTidakEfektif: '-' },
  { id: 'pg-3', bulan: 'September', jumlahMinggu: 4, mingguTidakEfektif: 1, keteranganTidakEfektif: 'Sumatif Tengah Semester (STS)' },
  { id: 'pg-4', bulan: 'Oktober', jumlahMinggu: 5, mingguTidakEfektif: 1, keteranganTidakEfektif: 'Kegiatan Kokurikuler P5 / P5RA' },
  { id: 'pg-5', bulan: 'November', jumlahMinggu: 4, mingguTidakEfektif: 0, keteranganTidakEfektif: '-' },
  { id: 'pg-6', bulan: 'Desember', jumlahMinggu: 5, mingguTidakEfektif: 4, keteranganTidakEfektif: 'SAS, Pengolahan Nilai, Rapor & Libur Semester' },
];

export const DEFAULT_PROTA_GENAP = [
  { id: 'pn-1', bulan: 'Januari', jumlahMinggu: 4, mingguTidakEfektif: 0, keteranganTidakEfektif: '-' },
  { id: 'pn-2', bulan: 'Februari', jumlahMinggu: 4, mingguTidakEfektif: 0, keteranganTidakEfektif: '-' },
  { id: 'pn-3', bulan: 'Maret', jumlahMinggu: 4, mingguTidakEfektif: 1, keteranganTidakEfektif: 'Sumatif Tengah Semester Genap (STS)' },
  { id: 'pn-4', bulan: 'April', jumlahMinggu: 4, mingguTidakEfektif: 2, keteranganTidakEfektif: 'Libur Hari Raya & Asesmen Akhir Jenjang' },
  { id: 'pn-5', bulan: 'Mei', jumlahMinggu: 4, mingguTidakEfektif: 0, keteranganTidakEfektif: '-' },
  { id: 'pn-6', bulan: 'Juni', jumlahMinggu: 5, mingguTidakEfektif: 4, keteranganTidakEfektif: 'SAT, Rapor & Libur Kenaikan Kelas' },
];

export const EMPTY_TEACHER_DOCS_INPUT: TeacherDocsInput = {
  babUnits: [],
  protaMonthsGanjil: DEFAULT_PROTA_GANJIL,
  protaMonthsGenap: DEFAULT_PROTA_GENAP,
  promesRows: [],
  teacherSchedules: [],
  examQuestions: [],
  seatingRows: 3,
  seatingCols: 4,
  seatingSeats: Array.from({ length: 12 }, () => ''),
  inventoryItems: [],
  bkRecords: [],
};

const SCHOOL_SETTINGS_KEY = 'sipadu_school_settings_v5';
const KOP_SURAT_KEY = 'sipadu_kop_surat_v5';
const MASTER_TEACHERS_KEY = 'sipadu_master_teachers_v5';
const MASTER_STUDENTS_KEY = 'sipadu_master_students_v5';
const SELECTED_TEACHER_ID_KEY = 'sipadu_selected_teacher_id_v5';
const TEACHER_ROLE_INPUT_KEY = 'sipadu_teacher_role_input_v5';
const PRINCIPAL_DOCS_INPUT_KEY = 'sipadu_principal_docs_v5';
const TEACHER_DOCS_INPUT_KEY = 'sipadu_teacher_docs_v5';
const PPDB_APPLICANTS_KEY = 'sipadu_ppdb_applicants_v5';
const PAPER_SIZE_KEY = 'sipadu_paper_size_v5';
const DOC_RECEIPTS_MAP_KEY = 'sipadu_doc_receipts_v4';
const SCHOOL_SUBSCRIPTIONS_KEY = 'sipadu_school_subscriptions_v4';
const CREDENTIAL_PROOF_MAP_KEY = 'sipadu_credential_proof_v1';
const AUTH_SESSION_STORAGE_KEY = 'sipadu_auth_session_v1';
const WORKSPACE_STATE_STORAGE_KEY = 'sipadu_workspace_state_v1';

export interface StoredAuthSessionPayload {
  user: AuthUserSession;
  sessionToken: string;
}

export type WorkspaceSectionKind =
  | 'docs'
  | 'ppdb'
  | 'kokurikuler'
  | 'ekstrakurikuler'
  | 'surat'
  | 'siapbos';

export interface StoredWorkspaceState {
  role: UserRole | null;
  section: WorkspaceSectionKind;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (Array.isArray(fallback)) {
      return Array.isArray(parsed) ? parsed : fallback;
    }
    if (parsed && typeof parsed === 'object') {
      return { ...fallback, ...parsed };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const LEGACY_SAMPLE_NAME_RE = /101929|perbaungan/i;
const LEGACY_SAMPLE_REGION_RE = /serdang\s*bedagai|sergai|sumatera\s*utara|\bsumut\b/i;

function sanitizeLegacySchoolSettings(s: SchoolSettings): SchoolSettings {
  const isLegacySchool =
    LEGACY_SAMPLE_NAME_RE.test(s.namaSekolah) || s.npsn.trim() === '10209500' || s.npsn.trim() === '101929';
  if (!isLegacySchool) return s;
  return {
    ...s,
    namaSekolah: 'SD Negeri Nusantara',
    npsn: '1020XXXX',
    alamatSekolah:
      !s.alamatSekolah || LEGACY_SAMPLE_NAME_RE.test(s.alamatSekolah) || LEGACY_SAMPLE_REGION_RE.test(s.alamatSekolah)
        ? 'Desa Nusantara, Kecamatan Nusantara'
        : s.alamatSekolah,
    desaKelurahan:
      !s.desaKelurahan || LEGACY_SAMPLE_NAME_RE.test(s.desaKelurahan)
        ? 'Desa Nusantara'
        : s.desaKelurahan,
    kecamatan:
      !s.kecamatan || LEGACY_SAMPLE_NAME_RE.test(s.kecamatan)
        ? 'Kecamatan Nusantara'
        : s.kecamatan,
    kotaTempatCetak:
      !s.kotaTempatCetak || LEGACY_SAMPLE_REGION_RE.test(s.kotaTempatCetak)
        ? 'Kabupaten Nusantara'
        : s.kotaTempatCetak,
    provinsi:
      !s.provinsi || LEGACY_SAMPLE_REGION_RE.test(s.provinsi)
        ? 'Provinsi Nusantara'
        : s.provinsi,
  };
}

export const loadSchoolSettings = (): SchoolSettings =>
  sanitizeLegacySchoolSettings(readJsonStorage(SCHOOL_SETTINGS_KEY, EMPTY_SCHOOL_SETTINGS));
export const saveSchoolSettings = (s: SchoolSettings): void =>
  writeJsonStorage(SCHOOL_SETTINGS_KEY, s);

function sanitizeLegacyKopLine(line: string): string {
  if (!line) return line;
  return line
    .replace(/SD\s+NEGERI\s+(?:NO\.?\s*)?101929\s+PERBAUNGAN/gi, 'SD Negeri Nusantara')
    .replace(/SDN\s+(?:NO\.?\s*)?101929\s+PERBAUNGAN/gi, 'SD Negeri Nusantara')
    .replace(/PEMERINTAH\s+KABUPATEN\s+SERDANG\s+BEDAGAI/gi, 'PEMERINTAH KABUPATEN NUSANTARA')
    .replace(/KABUPATEN\s+SERDANG\s+BEDAGAI/gi, 'Kabupaten Nusantara')
    .replace(/PROVINSI\s+SUMATERA\s+UTARA/gi, 'Provinsi Nusantara')
    .replace(/SUMATERA\s+UTARA/gi, 'Provinsi Nusantara')
    .replace(/PERBAUNGAN/gi, 'Nusantara')
    .replace(/SERDANG\s+BEDAGAI/gi, 'Nusantara')
    .replace(/SERGAI/gi, 'Nusantara')
    .replace(/101929/g, '1020XXXX');
}

export const loadKopSuratConfig = (): KopSuratConfig => {
  const loaded = readJsonStorage(KOP_SURAT_KEY, EMPTY_KOP_SURAT);
  return {
    ...loaded,
    headerLine1: sanitizeLegacyKopLine(loaded.headerLine1),
    headerLine2: sanitizeLegacyKopLine(loaded.headerLine2),
    headerLine3: sanitizeLegacyKopLine(loaded.headerLine3),
  };
};
export const saveKopSuratConfig = (k: KopSuratConfig): void =>
  writeJsonStorage(KOP_SURAT_KEY, k);

export const loadMasterTeachers = (): TeacherMasterEntry[] =>
  readJsonStorage(MASTER_TEACHERS_KEY, EMPTY_MASTER_TEACHERS);
export const saveMasterTeachers = (list: TeacherMasterEntry[]): void =>
  writeJsonStorage(MASTER_TEACHERS_KEY, list);

export const loadMasterStudents = (): StudentMasterEntry[] =>
  readJsonStorage(MASTER_STUDENTS_KEY, EMPTY_MASTER_STUDENTS);
export const saveMasterStudents = (list: StudentMasterEntry[]): void =>
  writeJsonStorage(MASTER_STUDENTS_KEY, list);

export function loadSelectedTeacherId(): string {
  if (typeof window === 'undefined' || !window.localStorage) return '';
  try {
    return window.localStorage.getItem(SELECTED_TEACHER_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSelectedTeacherId(id: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SELECTED_TEACHER_ID_KEY, id);
  } catch {
    // ignore
  }
}

export const loadTeacherRoleInput = (): TeacherRoleInput =>
  readJsonStorage(TEACHER_ROLE_INPUT_KEY, EMPTY_TEACHER_ROLE_INPUT);
export const saveTeacherRoleInput = (t: TeacherRoleInput): void =>
  writeJsonStorage(TEACHER_ROLE_INPUT_KEY, t);

export const loadPrincipalDocsInput = (): PrincipalDocsInput => {
  const loaded = readJsonStorage(PRINCIPAL_DOCS_INPUT_KEY, EMPTY_PRINCIPAL_DOCS_INPUT);
  return {
    ...loaded,
    kosp: {
      ...EMPTY_PRINCIPAL_DOCS_INPUT.kosp,
      ...(loaded.kosp || {}),
    },
  };
};
export const savePrincipalDocsInput = (p: PrincipalDocsInput): void =>
  writeJsonStorage(PRINCIPAL_DOCS_INPUT_KEY, p);

export const loadTeacherDocsInput = (): TeacherDocsInput =>
  readJsonStorage(TEACHER_DOCS_INPUT_KEY, EMPTY_TEACHER_DOCS_INPUT);
export const saveTeacherDocsInput = (t: TeacherDocsInput): void =>
  writeJsonStorage(TEACHER_DOCS_INPUT_KEY, t);

export const loadPpdbApplicants = (): PpdbApplicant[] =>
  readJsonStorage<PpdbApplicant[]>(PPDB_APPLICANTS_KEY, []);
export const savePpdbApplicants = (list: PpdbApplicant[]): void =>
  writeJsonStorage(PPDB_APPLICANTS_KEY, list);

export function loadPaperSize(): PaperSize {
  if (typeof window === 'undefined' || !window.localStorage) return 'F4';
  try {
    const raw = window.localStorage.getItem(PAPER_SIZE_KEY);
    return raw === 'A4' || raw === 'F4' ? raw : 'F4';
  } catch {
    return 'F4';
  }
}

export function savePaperSize(paperSize: PaperSize): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PAPER_SIZE_KEY, paperSize);
  } catch {
    // ignore
  }
}

export function loadCredentialProof(kontak: string): string | undefined {
  const norm = kontak.trim().toLowerCase().replace(/\s+/g, '');
  if (!norm) return undefined;
  const map = readJsonStorage<Record<string, string>>(CREDENTIAL_PROOF_MAP_KEY, {});
  return map[norm];
}

export function saveCredentialProof(kontak: string, proof: string): void {
  const norm = kontak.trim().toLowerCase().replace(/\s+/g, '');
  if (!norm || !proof) return;
  const map = readJsonStorage<Record<string, string>>(CREDENTIAL_PROOF_MAP_KEY, {});
  map[norm] = proof;
  writeJsonStorage(CREDENTIAL_PROOF_MAP_KEY, map);
}

export function loadDocReceiptsMap(): Record<string, VerifiedPaymentReceipt> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(DOC_RECEIPTS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VerifiedPaymentReceipt>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDocReceiptsForIds(
  docIds: string[],
  receipt: VerifiedPaymentReceipt
): Record<string, VerifiedPaymentReceipt> {
  const current = loadDocReceiptsMap();
  for (const id of docIds) {
    if (id) {
      current[id] = receipt;
    }
  }
  const trimmedEntries = Object.entries(current).slice(-60);
  const nextMap = Object.fromEntries(trimmedEntries);
  writeJsonStorage(DOC_RECEIPTS_MAP_KEY, nextMap);
  return nextMap;
}

export function removeDocReceiptForId(docId: string): Record<string, VerifiedPaymentReceipt> {
  const current = loadDocReceiptsMap();
  if (docId in current) {
    delete current[docId];
    writeJsonStorage(DOC_RECEIPTS_MAP_KEY, current);
  }
  return current;
}

export function loadSchoolSubscriptions(): VerifiedPaymentReceipt[] {
  const list = readJsonStorage<VerifiedPaymentReceipt[]>(SCHOOL_SUBSCRIPTIONS_KEY, []);
  return list.filter((sub) => sub && isSubscriptionSku(sub.sku) && Boolean(sub.receiptToken));
}

export function saveSchoolSubscriptions(subs: VerifiedPaymentReceipt[]): void {
  writeJsonStorage(
    SCHOOL_SUBSCRIPTIONS_KEY,
    subs.filter((sub) => sub && isSubscriptionSku(sub.sku) && Boolean(sub.receiptToken))
  );
}

export function loadAuthSession(): StoredAuthSessionPayload | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthSessionPayload>;
    if (!parsed?.user?.userId || !parsed.user.namaLengkap) return null;
    return {
      user: parsed.user,
      sessionToken: typeof parsed.sessionToken === 'string' ? parsed.sessionToken : '',
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: StoredAuthSessionPayload | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (!session) {
      window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function loadWorkspaceState(): StoredWorkspaceState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { role: null, section: 'docs' };
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STATE_STORAGE_KEY);
    if (!raw) return { role: null, section: 'docs' };
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceState>;
    const validRole =
      parsed.role === 'principal' ||
      parsed.role === 'teacher' ||
      parsed.role === 'operator' ||
      parsed.role === 'siapbos'
        ? parsed.role
        : null;
    const validSection =
      parsed.section === 'docs' ||
      parsed.section === 'ppdb' ||
      parsed.section === 'kokurikuler' ||
      parsed.section === 'ekstrakurikuler' ||
      parsed.section === 'surat' ||
      parsed.section === 'siapbos'
        ? parsed.section
        : 'docs';
    return { role: validRole, section: validSection };
  } catch {
    return { role: null, section: 'docs' };
  }
}

export function saveWorkspaceState(state: StoredWorkspaceState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(WORKSPACE_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function buildQuickWorkspaceSession(
  primaryRole: UserRole,
  schoolSettings: SchoolSettings
): StoredAuthSessionPayload {
  const existing = loadAuthSession();
  if (existing) {
    return existing;
  }
  const idSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  const displayName =
    schoolSettings.namaKepalaSekolah.trim() ||
    schoolSettings.namaSekolah.trim() ||
    'Pengguna Sekolah SIPADU';
  return {
    user: {
      userId: `USR-${idSuffix}`,
      namaLengkap: displayName,
      kontak: schoolSettings.npsn
        ? `npsn-${schoolSettings.npsn}@sipadu.my.id`
        : 'akses@sipadu.my.id',
      primaryRole,
      npsn: schoolSettings.npsn || '',
      createdAt: new Date().toISOString(),
    },
    sessionToken: '',
  };
}
