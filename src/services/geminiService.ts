import type {
  ATPRow,
  AdministrasiPelengkapData,
  EkstrakurikulerInput,
  EkstrakurikulerOutput,
  KokurikulerInput,
  KokurikulerOutput,
  ModulAjarData,
  PenilaianRaporData,
  Stage1Output,
  TeacherInput,
} from '../types/perangkatAjar.ts';
import { postJsonWithRetry } from '../utils/apiClient.ts';
import {
  cleanAndParseJson,
  getCandidateModelList,
  resetGeminiModelPreferenceForTest,
  toClientFriendlyError,
  type RetryObserver,
} from '../utils/geminiHelpers.ts';
import {
  assembleStage2AndStage3,
  type Stage3BankSoalPgResult,
  type Stage3IsianUraianResult,
  type Stage3MetaResult,
  type Stage3RaporRefleksiResult,
  type UnitEvaluasiMandiriResult,
  type UnitMateriLkpdCoreResult,
  type UnitMateriLkpdResult,
  type UnitPackageResult,
} from '../utils/stageAssembler.ts';

export {
  assembleStage2AndStage3,
  cleanAndParseJson,
  getCandidateModelList,
  resetGeminiModelPreferenceForTest,
  toClientFriendlyError,
  type RetryObserver,
  type Stage3BankSoalPgResult,
  type Stage3IsianUraianResult,
  type Stage3MetaResult,
  type Stage3RaporRefleksiResult,
  type UnitEvaluasiMandiriResult,
  type UnitMateriLkpdCoreResult,
  type UnitMateriLkpdResult,
  type UnitPackageResult,
};

export type KokurikulerStage1Result = {
  judulModulProjek: string;
  saranaPrasarana: string[];
  targetPesertaDidik: string;
  relevansiTemaUntukSekolah: string;
  deskripsiSingkatProjek: string;
  pemetaanDimensi: KokurikulerOutput['komponenInti']['pemetaanDimensi'];
  pertanyaanPemantik: string[];
  alurKegiatanProjek: KokurikulerOutput['komponenInti']['alurKegiatanProjek'];
};

export type KokurikulerStage2Result = {
  asesmen: KokurikulerOutput['komponenInti']['asesmen'];
  refleksi: KokurikulerOutput['komponenInti']['refleksi'];
  lampiranProjek: KokurikulerOutput['lampiranProjek'];
};

export type EkstrakurikulerStage1Result = {
  kataPengantar: string;
  bab1Pendahuluan: EkstrakurikulerOutput['bab1Pendahuluan'];
  bab2StrukturDanMateri: {
    pelatihPendamping: string;
    pengurusSiswa: EkstrakurikulerOutput['bab2StrukturDanMateri']['strukturKepengurusan']['pengurusSiswa'];
    silabusMateri: EkstrakurikulerOutput['bab2StrukturDanMateri']['silabusMateri'];
    metodePelaksanaan: string[];
  };
};

export type EkstrakurikulerStage2Result = {
  programKerjaList: EkstrakurikulerOutput['bab3ProgramDanJadwal']['programKerjaList'];
  matriksJadwalTahunan: EkstrakurikulerOutput['bab3ProgramDanJadwal']['matriksJadwalTahunan'];
  inventarisSarpras: EkstrakurikulerOutput['bab4SarprasRabEvaluasi']['inventarisSarpras'];
  rencanaAnggaranBiaya: EkstrakurikulerOutput['bab4SarprasRabEvaluasi']['rencanaAnggaranBiaya'];
  sistemEvaluasiDeskripsi: string;
  rubrikPenilaianRapor: EkstrakurikulerOutput['bab4SarprasRabEvaluasi']['rubrikPenilaianRapor'];
  penutupDanLampiran: EkstrakurikulerOutput['penutupDanLampiran'];
};

const DEFAULT_CLIENT_RETRIES = 2;

export async function runStage1(
  input: TeacherInput,
  onRetry?: RetryObserver
): Promise<Stage1Output> {
  return postJsonWithRetry<Stage1Output>(
    '/api/gemini/stage1',
    { input },
    { maxRetries: DEFAULT_CLIENT_RETRIES, onRetry }
  );
}

export async function runUnitModulAjar(
  params: {
    input: TeacherInput;
    tp: ATPRow;
    unitIndex: number;
    totalUnits: number;
  },
  onRetry?: RetryObserver
): Promise<ModulAjarData> {
  return postJsonWithRetry<ModulAjarData>('/api/gemini/unit-modul', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runUnitMateriLkpdCore(
  params: {
    input: TeacherInput;
    tp: ATPRow;
    unitIndex: number;
    totalUnits: number;
  },
  onRetry?: RetryObserver
): Promise<UnitMateriLkpdCoreResult> {
  return postJsonWithRetry<UnitMateriLkpdCoreResult>('/api/gemini/unit-materi-lkpd', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runUnitEvaluasiMandiri(
  params: {
    input: TeacherInput;
    tp: ATPRow;
    unitIndex: number;
    totalUnits: number;
  },
  onRetry?: RetryObserver
): Promise<UnitEvaluasiMandiriResult> {
  return postJsonWithRetry<UnitEvaluasiMandiriResult>('/api/gemini/unit-evaluasi', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runStage3Meta(
  params: {
    input: TeacherInput;
    stage1: Stage1Output;
    unitResults: UnitPackageResult[];
  },
  onRetry?: RetryObserver
): Promise<Stage3MetaResult> {
  return postJsonWithRetry<Stage3MetaResult>('/api/gemini/stage3-meta', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runStage3BankSoalPg(
  params: {
    input: TeacherInput;
    stage1: Stage1Output;
    unitResults: UnitPackageResult[];
  },
  onRetry?: RetryObserver
): Promise<Stage3BankSoalPgResult> {
  return postJsonWithRetry<Stage3BankSoalPgResult>('/api/gemini/stage3-pg', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runStage3IsianUraian(
  params: {
    input: TeacherInput;
    stage1: Stage1Output;
    unitResults: UnitPackageResult[];
  },
  onRetry?: RetryObserver
): Promise<Stage3IsianUraianResult> {
  return postJsonWithRetry<Stage3IsianUraianResult>('/api/gemini/stage3-isian-uraian', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runStage3RaporDanRefleksi(
  params: {
    input: TeacherInput;
    stage1: Stage1Output;
    unitResults: UnitPackageResult[];
  },
  onRetry?: RetryObserver
): Promise<Stage3RaporRefleksiResult> {
  return postJsonWithRetry<Stage3RaporRefleksiResult>('/api/gemini/stage3-rapor', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function extractCpFromUploadedFile(params: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
  mataPelajaran?: string;
  jenjang?: string;
  fase?: string;
}): Promise<string> {
  return postJsonWithRetry<string>('/api/gemini/extract-cp', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
  });
}

export async function runStage4AdministrasiPelengkap(
  params: {
    input: TeacherInput;
    stage1: Stage1Output;
    penilaianRapor: PenilaianRaporData;
  },
  onRetry?: RetryObserver
): Promise<AdministrasiPelengkapData> {
  return postJsonWithRetry<AdministrasiPelengkapData>('/api/gemini/stage4-administrasi', params, {
    maxRetries: DEFAULT_CLIENT_RETRIES,
    onRetry,
  });
}

export async function runKokurikulerStage1(
  input: KokurikulerInput,
  onRetry?: RetryObserver
): Promise<KokurikulerStage1Result> {
  return postJsonWithRetry<KokurikulerStage1Result>(
    '/api/gemini/kokurikuler-stage1',
    { input },
    { maxRetries: DEFAULT_CLIENT_RETRIES, onRetry }
  );
}

export async function runKokurikulerStage2(
  input: KokurikulerInput,
  stage1: KokurikulerStage1Result,
  onRetry?: RetryObserver
): Promise<KokurikulerStage2Result> {
  return postJsonWithRetry<KokurikulerStage2Result>(
    '/api/gemini/kokurikuler-stage2',
    { input, stage1 },
    { maxRetries: DEFAULT_CLIENT_RETRIES, onRetry }
  );
}

export function assembleKokurikulerOutput(
  input: KokurikulerInput,
  s1: KokurikulerStage1Result,
  s2: KokurikulerStage2Result
): KokurikulerOutput {
  const mapelList = input.mapelKolaborasi
    .split(/[,;]+/)
    .map((m) => m.trim())
    .filter(Boolean);

  return {
    informasiUmum: {
      judulModulProjek: s1.judulModulProjek || `Modul Projek ${input.temaProjek}: ${input.topikProjek}`,
      identitas: {
        penyusun: input.namaKoordinator,
        timFasilitator: input.timFasilitator || input.mapelKolaborasi,
        satuanPendidikan: input.satuanPendidikan,
        tahunAjaran: input.tahunAjaran,
        jenjangFaseKelas: `${input.jenjang} / ${input.fase} / ${input.kelas}`,
        totalAlokasiJP: `${input.totalJPProjek} JP`,
        mapelTerintegrasi: mapelList.length > 0 ? mapelList : [input.mapelKolaborasi],
      },
      temaUtama: input.temaProjek,
      topikSpesifik: input.topikProjek,
      saranaPrasarana: s1.saranaPrasarana ?? [],
      targetPesertaDidik: s1.targetPesertaDidik,
      relevansiTemaUntukSekolah: s1.relevansiTemaUntukSekolah,
    },
    komponenInti: {
      deskripsiSingkatProjek: s1.deskripsiSingkatProjek,
      pemetaanDimensi: s1.pemetaanDimensi ?? [],
      pertanyaanPemantik: s1.pertanyaanPemantik ?? [],
      alurKegiatanProjek: s1.alurKegiatanProjek ?? [],
      asesmen: s2.asesmen,
      refleksi: s2.refleksi,
    },
    lampiranProjek: s2.lampiranProjek,
  };
}

export async function runEkstrakurikulerStage1(
  input: EkstrakurikulerInput,
  onRetry?: RetryObserver
): Promise<EkstrakurikulerStage1Result> {
  return postJsonWithRetry<EkstrakurikulerStage1Result>(
    '/api/gemini/ekstrakurikuler-stage1',
    { input },
    { maxRetries: DEFAULT_CLIENT_RETRIES, onRetry }
  );
}

export async function runEkstrakurikulerStage2(
  input: EkstrakurikulerInput,
  s1: EkstrakurikulerStage1Result,
  onRetry?: RetryObserver
): Promise<EkstrakurikulerStage2Result> {
  return postJsonWithRetry<EkstrakurikulerStage2Result>(
    '/api/gemini/ekstrakurikuler-stage2',
    { input, stage1: s1 },
    { maxRetries: DEFAULT_CLIENT_RETRIES, onRetry }
  );
}

export function assembleEkstrakurikulerOutput(
  input: EkstrakurikulerInput,
  s1: EkstrakurikulerStage1Result,
  s2: EkstrakurikulerStage2Result
): EkstrakurikulerOutput {
  return {
    halamanDepan: {
      judulProgram: `PROGRAM KERJA TAHUNAN EKSTRAKURIKULER ${input.namaEkstrakurikuler.toUpperCase()}`,
      subjudulSekolah: `${input.satuanPendidikan} · Tahun Pelajaran ${input.tahunAjaran}`,
      kataPengantar: s1.kataPengantar,
      daftarIsi: [
        { bagian: 'Halaman Depan', judulBab: 'Sampul, Lembar Pengesahan, Kata Pengantar & Daftar Isi' },
        { bagian: 'BAB I', judulBab: 'Pendahuluan (Latar Belakang, Landasan Hukum, Tujuan & Sasaran)' },
        { bagian: 'BAB II', judulBab: 'Struktur Organisasi, Silabus Materi & Metode Pelaksanaan' },
        { bagian: 'BAB III', judulBab: 'Program Kerja & Matriks Jadwal Pelaksanaan (Juli – Juni)' },
        { bagian: 'BAB IV', judulBab: 'Sarana Prasarana, Rencana Anggaran Biaya (RAB) & Evaluasi' },
        { bagian: 'Penutup & Lampiran', judulBab: 'Penutup, Daftar Hadir, Jurnal Pembina, Tata Tertib & Dokumentasi' },
      ],
    },
    bab1Pendahuluan: s1.bab1Pendahuluan,
    bab2StrukturDanMateri: {
      strukturKepengurusan: {
        penanggungJawab: input.namaKepalaSekolah?.trim() || 'Kepala Sekolah / Madrasah',
        koordinatorKesiswaan: input.namaWakaKesiswaan,
        pembina: input.namaPembina,
        pelatihPendamping: s1.bab2StrukturDanMateri.pelatihPendamping,
        pengurusSiswa: s1.bab2StrukturDanMateri.pengurusSiswa ?? [],
      },
      silabusMateri: s1.bab2StrukturDanMateri.silabusMateri ?? [],
      metodePelaksanaan: s1.bab2StrukturDanMateri.metodePelaksanaan ?? [],
    },
    bab3ProgramDanJadwal: {
      programKerjaList: s2.programKerjaList ?? [],
      matriksJadwalTahunan: s2.matriksJadwalTahunan ?? [],
    },
    bab4SarprasRabEvaluasi: {
      inventarisSarpras: s2.inventarisSarpras ?? [],
      rencanaAnggaranBiaya: s2.rencanaAnggaranBiaya ?? [],
      sistemEvaluasiDeskripsi: s2.sistemEvaluasiDeskripsi,
      rubrikPenilaianRapor: s2.rubrikPenilaianRapor ?? [],
    },
    penutupDanLampiran: s2.penutupDanLampiran,
  };
}
