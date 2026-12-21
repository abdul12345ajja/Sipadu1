import type { Jenjang, Semester } from './perangkatAjar.ts';

export type UserRole = 'principal' | 'teacher' | 'operator' | 'siapbos';

export type TeacherType = 'wali_kelas' | 'bidang_studi';

export type PaperSize = 'F4' | 'A4';

export type DocumentTier =
  | 'FREE'
  | 'TIER_2K'
  | 'TIER_3K'
  | 'TIER_4K'
  | 'TIER_8K'
  | 'TIER_15K'
  | 'TIER_35K'
  | 'TIER_100K';

export type PaymentSku =
  | Exclude<DocumentTier, 'FREE'>
  | 'BUNDLE_MAPEL_TEACHER'
  | 'TEACHER_YEARLY'
  | 'BUNDLE_KEPSEK'
  | 'SCHOOL_ALL_IN_ONE';

export type DocumentCategory =
  | 'all'
  | 'ks_perencanaan'
  | 'ks_manajerial'
  | 'ks_supervisi'
  | 'gr_perencanaan'
  | 'gr_pelaksanaan'
  | 'gr_asesmen'
  | 'gr_walikelas';

export interface AuthUserSession {
  userId: string;
  namaLengkap: string;
  kontak: string;
  primaryRole: UserRole;
  npsn: string;
  createdAt: string;
}

export type SchoolLocationType =
  | ''
  | 'perkotaan'
  | 'semi_perkotaan'
  | 'pedesaan'
  | 'jalan_raya'
  | 'pesisir_terpencil';

export interface SchoolSettings {
  namaSekolah: string;
  npsn: string;
  jenjang: Jenjang;
  alamatSekolah: string;
  desaKelurahan: string;
  kecamatan: string;
  kotaTempatCetak: string;
  provinsi: string;
  tanggalCetak: string; // YYYY-MM-DD
  tahunAjaran: string;
  semester: Semester;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  statusAkreditasi: string;
  jumlahSiswa: number;
  jumlahRombel?: number;
  satuanBiayaBos?: number;
  lokasiSekolah?: SchoolLocationType;
  catatanLokasiSekolah?: string;
}

export interface KopSuratConfig {
  mode: 'text' | 'image';
  headerLine1: string; // e.g. PEMERINTAH KABUPATEN/KOTA ... / YAYASAN ...
  headerLine2: string; // e.g. DINAS PENDIDIKAN / KEMENTERIAN AGAMA
  headerLine3: string; // e.g. Kode Pos / Alamat Singkat
  emailWebsite: string; // e.g. Telp / Email / Website Sekolah
  logoKiriDataUrl: string; // Logo Kab/Kota / Yayasan
  logoKananDataUrl: string; // Logo Sekolah
  bannerImageDataUrl: string; // Full uploaded letterhead banner
  nomorSurat: string; // Custom user-entered Nomor Surat
  includeRegulationRef: boolean; // Optional toggle
  customRegulationLabel: string;
}

export interface TeacherMasterEntry {
  id: string;
  kodeGuru?: string;
  namaGuru: string;
  nikNip: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  mataPelajaran: string;
  tugasTambahan?: string;
  jtm?: number;
  teacherType?: TeacherType;
  pangkatGolongan?: string;
  statusKepegawaian?: string;
}

export interface StudentMasterEntry {
  id: string;
  nisn: string;
  nis?: string;
  namaSiswa: string;
  jenisKelamin: 'L' | 'P';
  kelasRombel: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  namaOrangTua?: string;
  alamat?: string;
}

export interface TeacherRoleInput {
  teacherType: TeacherType;
  namaGuru: string;
  nikNip: string;
  jenjang: Jenjang;
  fase: string;
  kelas: string;
  semester: Semester;
  tahunAjaran: string;
  mataPelajaran: string;
  alokasiWaktuJp: number;
  jpPerMinggu: number;
  materiPokok: string;
  tujuanPembelajaran: string;
}

// ===== PRINCIPAL DOCUMENT STRUCTURED INPUTS =====
export interface RkasItemRow {
  id: string;
  kodeRekening: string;
  uraianKegiatan: string;
  volume: number;
  satuan: string;
  hargaSatuan: number;
}

export interface KospProfileInput {
  karakteristik: string;
  visi: string;
  misi: string;
  tujuanSekolah: string;
  intrakurikuler: string;
  kokurikuler: string;
  ekstrakurikuler: string;
  perencanaanPembelajaran: string;
  evaluasiPendampingan: string;
  kodePos?: string;
  swotStrength?: string;
  swotWeakness?: string;
  swotOpportunity?: string;
  swotThreat?: string;
  raporPendidikanCatatan?: string;
  pembiasaanProgram?: string;
  pengembanganDiri?: string;
  timPengembangKurikulum?: string;
  tanggalRapatKsp?: string;
  pengawasCatatanValidasi?: string;
  komiteNama?: string;
  dinasPengesahNama?: string;
  dinasPengesahNip?: string;
}

export interface TeacherAttendanceRow {
  id: string;
  namaGuru: string;
  nikNip: string;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
}

export interface StudentMutationRow {
  id: string;
  kelas: string;
  awalL: number;
  awalP: number;
  masukL: number;
  masukP: number;
  keluarL: number;
  keluarP: number;
}

export interface KaldikEventRow {
  id: string;
  bulan: string;
  hariEfektif: number;
  liburNasional: number;
  kegiatanSekolah: string;
}

export interface MasterScheduleRow {
  id: string;
  hari: string;
  jamKe: string;
  waktu: string;
  kelas: string;
  mataPelajaran: string;
  kodeGuru: string;
}

export interface SupervisiScoreRow {
  id: string;
  tahap: 'Pra-Observasi' | 'Observasi Pelaksanaan' | 'Pasca-Observasi';
  indikator: string;
  skor: number; // 0 = belum dinilai, 1 - 4
  catatan: string;
}

export interface PrincipalDocsInput {
  periodeRkjm: string;
  rkjmRingkasan: string;
  rktRingkasan: string;
  paguBosTahunan: number;
  rkasItems: RkasItemRow[];
  kosp: KospProfileInput;
  bulanRekapKehadiran: string;
  teacherAttendance: TeacherAttendanceRow[];
  studentMutations: StudentMutationRow[];
  kaldikEvents: KaldikEventRow[];
  masterSchedule: MasterScheduleRow[];
  supervisiNamaGuru: string;
  supervisiMapelKelas: string;
  supervisiScores: SupervisiScoreRow[];
  pengawasJabatan: string;
  pengawasNama: string;
  pengawasNip: string;
}

// ===== TEACHER DOCUMENT STRUCTURED INPUTS =====
export interface BabUnitEntry {
  id: string;
  babLabel: string;
  judulBab: string;
  elemenCp: string;
  subMateri: string;
  tujuanPembelajaran: string;
  jp: number;
  kegiatanPendahuluan: string;
  kegiatanInti: string;
  kegiatanPenutup: string;
  diferensiasi: string;
  rubrikAsesmen: string;
}

export interface PromesRowInput {
  id: string;
  babLabel: string;
  tujuanPembelajaran: string;
  jp: number;
  // 6 months x 5 weeks = 30 cells; value: '' | 'JP' | 'STS' | 'SAS' | 'LIBUR'
  cells: string[];
}

export interface ProtaMonthConfig {
  id: string;
  bulan: string;
  jumlahMinggu: number;
  mingguTidakEfektif: number;
  keteranganTidakEfektif: string;
}

export interface TeacherScheduleRow {
  id: string;
  hari: string;
  jamKe: string;
  waktu: string;
  mataPelajaran: string;
  kelasRombel: string;
}

export interface ExamQuestionItem {
  id: string;
  nomor: string;
  babTp: string;
  indikatorSoal: string;
  levelKognitif: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';
  bentukSoal: 'Pilihan Ganda' | 'Uraian';
  naskahSoal: string;
  kunciJawaban: string;
  skorMaksimal: number;
}

export interface InventoryItemRow {
  id: string;
  namaBarang: string;
  jumlah: number;
  kondisi: 'Baik' | 'Rusak Ringan' | 'Rusak Berat';
  keterangan: string;
}

export interface BkRecordRow {
  id: string;
  tanggal: string;
  namaSiswa: string;
  permasalahan: string;
  tindakLanjut: string;
}

export interface TeacherDocsInput {
  babUnits: BabUnitEntry[];
  protaMonthsGanjil: ProtaMonthConfig[];
  protaMonthsGenap: ProtaMonthConfig[];
  promesRows: PromesRowInput[];
  teacherSchedules: TeacherScheduleRow[];
  examQuestions: ExamQuestionItem[];
  seatingRows: number;
  seatingCols: number;
  seatingSeats: string[];
  inventoryItems: InventoryItemRow[];
  bkRecords: BkRecordRow[];
}

// ===== PPDB (PENERIMAAN PESERTA DIDIK BARU) =====
export type PpdbJalur = 'Zonasi' | 'Afirmasi' | 'Prestasi' | 'Mutasi';
export type PpdbStatus = 'Proses' | 'Diterima' | 'Cadangan';

export interface PpdbAttachmentItem {
  id: string;
  jenisBerkas: string;
  namaFile: string;
  ukuranKb: number;
}

export interface PpdbApplicant {
  id: string;
  nomorPendaftaran: string;
  tanggalDaftar: string;
  namaLengkap: string;
  nik: string;
  nisn: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'L' | 'P';
  asalSekolah: string;
  jalurPendaftaran: PpdbJalur;
  namaOrangTua: string;
  noHpOrangTua: string;
  alamatLengkap: string;
  statusSeleksi: PpdbStatus;
  berkas: PpdbAttachmentItem[];
  catatanPanitia?: string;
}

export interface KeyValueRow {
  label: string;
  value: string;
}

export interface SeatingRow {
  baris: string;
  cells: string[];
}

export interface PromesMatrixMonth {
  label: string;
  weeks: string[]; // ['1','2','3','4','5']
}

export interface PromesMatrixRow {
  no: string;
  uraian: string;
  jp: string;
  cells: string[]; // 30 entries matching 6 months x 5 weeks
}

export interface ProseSubsection {
  heading?: string;
  paragraphs?: string[];
  numberedItems?: string[];
  bulletItems?: string[];
}

export interface TocEntryItem {
  label: string;
  page: string;
  indent?: number;
  bold?: boolean;
}

export interface ChapterHeaderLineItem {
  text: string;
  bold?: boolean;
  spaceAfter?: boolean;
}

export interface ChapterHeaderLines {
  line1: string;
  line2: string;
  extraCenteredLines?: ChapterHeaderLineItem[];
  subHeadingAfter?: string;
}

export type AdminDocumentBlock =
  | {
      id: string;
      kind: 'keyvalue';
      title: string;
      headerLines?: ChapterHeaderLines;
      rows: KeyValueRow[];
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'table';
      title: string;
      headerLines?: ChapterHeaderLines;
      columns: string[];
      columnWidths?: string[];
      rows: string[][];
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'prose';
      title: string;
      headerLines?: ChapterHeaderLines;
      showKopSurat?: boolean;
      centeredTitle?: boolean;
      paragraphs: string[];
      subsections?: ProseSubsection[];
      signOff?: {
        locationDate?: string;
        roleLabel?: string;
        name?: string;
        nipLine?: string;
      };
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'toc';
      title: string;
      entries: TocEntryItem[];
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'seating';
      title: string;
      colHeaders: string[];
      rows: SeatingRow[];
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'promes_matrix';
      title: string;
      months: PromesMatrixMonth[];
      rows: PromesMatrixRow[];
      pageBreakBefore?: boolean;
      pageBreakAfter?: boolean;
    }
  | {
      id: string;
      kind: 'cover';
      title: string;
      documentLabel: string;
      schoolName: string;
      tahunAjaran: string;
      npsn: string;
      alamat: string;
      kodePos: string;
      instansiInduk: string;
    }
  | {
      id: string;
      kind: 'pengesahan';
      title: string;
      statement: string;
      cityDateLine: string;
      komiteJabatan: string;
      komiteNama: string;
      kepalaJabatan: string;
      kepalaNama: string;
      kepalaNip: string;
      pengawasJabatan: string;
      pengawasNama: string;
      pengawasNip: string;
      dinasJabatan: string;
      dinasNama: string;
      dinasNip: string;
    };

export interface AdminDocumentTemplateMeta {
  id: string;
  ownerScope: 'principal' | 'teacher';
  category: Exclude<DocumentCategory, 'all'>;
  categoryLabel: string;
  code: string;
  title: string;
  summary: string;
  tier: DocumentTier;
  signerMode: 'principal' | 'teacher' | 'both';
}

export interface HydratedAdminDocument extends AdminDocumentTemplateMeta {
  scopedDocumentId: string;
  documentNumber: string;
  statusLabel: 'Siap Cetak' | 'Lengkapi Data Sekolah';
  regulationLabel: string;
  includeRegulationRef: boolean;
  kotaCetak: string;
  tanggalCetakFormatted: string;
  kopSurat: KopSuratConfig;
  signerSchoolName: string;
  signerSchoolNpsn: string;
  signerSchoolAddress: string;
  signerSchoolLocationLine: string;
  signerKepalaSekolah: string;
  signerNipKepalaSekolah: string;
  signerKepalaLabel: string;
  signerPengawasJabatan: string;
  signerPengawasNama: string;
  signerPengawasNip: string;
  signerGuruName: string;
  signerGuruNikNip: string;
  tahunAjaran: string;
  semester: Semester;
  jenjang: Jenjang;
  fase?: string;
  kelas?: string;
  mataPelajaran?: string;
  alokasiWaktuJp?: number;
  blocks: AdminDocumentBlock[];
}

export interface ActiveSchoolPrintContext {
  schoolName: string;
  npsn: string;
  alamatSekolah: string;
  desaKelurahan?: string;
  kecamatan?: string;
  kotaCetak: string;
  provinsi?: string;
  tanggalCetak: string;
  tahunAjaran: string;
  semester: Semester;
  jenjang: Jenjang;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
  statusAkreditasi: string;
  jumlahGuru: number;
  jumlahSiswa: number;
  jumlahRombel?: number;
  satuanBiayaBos?: number;
  lokasiSekolah?: SchoolLocationType;
  catatanLokasiSekolah?: string;
  kopSurat: KopSuratConfig;
  activeTeacher: TeacherMasterEntry;
  teacherType: TeacherType;
  masterTeachers: TeacherMasterEntry[];
  masterStudents: StudentMasterEntry[];
  alokasiWaktuJp?: number;
  jpPerMinggu?: number;
  materiPokok?: string;
  tujuanPembelajaran?: string;
  principalDocs: PrincipalDocsInput;
  teacherDocs: TeacherDocsInput;
}

export interface LockedFieldsSnapshot {
  schoolName?: string;
  npsn?: string;
  namaKepalaSekolah?: string;
  namaGuru?: string;
  teacherType?: TeacherType;
  mataPelajaran?: string;
  tahunAjaran?: string;
}

export interface VerifiedPaymentReceipt {
  merchantOrderId: string;
  sku: PaymentSku;
  documentId: string;
  unlockedDocumentIds: string[];
  schoolKey?: string;
  lockedFieldsSnapshot?: LockedFieldsSnapshot;
  amount: number;
  paidAt: string;
  subscriptionExpiresAt?: string;
  reference: string;
  receiptToken: string;
}
