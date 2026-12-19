import { GoogleGenAI, ThinkingLevel, type Schema } from '@google/genai';
import type {
  ATPRow,
  AdministrasiPelengkapData,
  EkstrakurikulerInput,
  EkstrakurikulerOutput,
  JurnalSikapRow,
  KKTPTPRow,
  KisiKisiRow,
  KokurikulerInput,
  KokurikulerOutput,
  ModulAjarData,
  PenilaianRaporData,
  ProtaRow,
  RemedialPengayaanRow,
  SoalPG,
  Stage1Output,
  TeacherInput,
} from '../src/types/perangkatAjar.ts';
import { FriendlyApiError, sleep } from '../src/utils/apiClient.ts';
import {
  balanceActiveSemesterAtpJP,
  buildAnalisisButirFromSiswaAndKKTP,
  buildDefaultKktpDetailRows,
  buildJurnalMengajarFromPromes,
  buildNormalizedFullCalendarPromes,
  buildPresensiFromDaftarSiswa,
  calculateProtaTotals,
  getActiveSemesterAtp,
} from '../src/utils/curriculum.ts';
import {
  cleanAndParseJson,
  getCandidateModelList,
  markModel404,
  markPreferredModel,
  toClientFriendlyError,
} from '../src/utils/geminiHelpers.ts';
import {
  DEEP_LEARNING_STAGES,
  DELAPAN_DIMENSI_PROFIL_LULUSAN,
  KEPKA_046_REGULATION,
  KMA_1503_REGULATION,
  NILAI_MODERASI_RAHMATAN_LIL_ALAMIN,
  getDimensiProfilList,
  isMadrasahJenjang,
  resolveKepka046SubjectProfile,
} from '../src/utils/kepka046.ts';
import type {
  Stage3BankSoalPgResult,
  Stage3IsianUraianResult,
  Stage3MetaResult,
  Stage3RaporRefleksiResult,
  UnitEvaluasiMandiriResult,
  UnitMateriLkpdCoreResult,
  UnitPackageResult,
} from '../src/utils/stageAssembler.ts';
import {
  ekstrakurikulerStage1Schema,
  ekstrakurikulerStage2Schema,
  kokurikulerStage1Schema,
  kokurikulerStage2Schema,
  stage1ResponseSchema,
  stage23UnitEvaluasiSchema,
  stage23UnitMateriLkpdCoreSchema,
  stage2ModulAjarSchema,
  stage3BankSoalIsianUraianSchema,
  stage3BankSoalPgSchema,
  stage3PackageMetaSchema,
  stage3RaporDanRefleksiSchema,
  stage4AdministrasiSchema,
} from './geminiSchemas.ts';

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

const REQUEST_TIMEOUT_MS = 25000;
const MAX_OUTPUT_TOKENS = 8192;
const MAX_SERVER_RETRIES = 2;

function resolveBackendGeminiKey(): string {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.API_KEY,
    process.env.VITE_GEMINI_API_KEY,
    process.env.NEXT_PUBLIC_GEMINI_API_KEY,
  ];
  for (const raw of candidates) {
    const trimmed = String(raw ?? '')
      .trim()
      .replace(/^(['"])(.*)\1$/, '$2')
      .trim();
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (
      upper === 'MY_GEMINI_API_KEY' ||
      upper === 'YOUR_API_KEY' ||
      upper === 'REPLACE_ME' ||
      upper === 'UNDEFINED' ||
      upper === 'NULL'
    ) {
      continue;
    }
    return trimmed;
  }
  return '';
}

function getClient(): GoogleGenAI {
  const apiKey = resolveBackendGeminiKey();
  if (!apiKey) {
    throw new FriendlyApiError(
      'API Key Gemini belum diisi (kosong). Pastikan GEMINI_API_KEY atau API_KEY sudah diatur pada Environment Variables / Secrets server.',
      401,
      false,
      'API_KEY_EMPTY',
      '[API_KEY_EMPTY] Variabel server GEMINI_API_KEY / GOOGLE_API_KEY / API_KEY belum terisi.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getThinkingConfigForModel(modelName: string): { thinkingLevel: ThinkingLevel } | undefined {
  if (modelName === 'gemini-4-hydrogen') {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  if (modelName === 'gemini-3.1-flash-lite') {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  return undefined;
}

function assertObject(value: unknown, fieldName: string): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FriendlyApiError(
      `Data ${fieldName} tidak lengkap atau format tidak valid.`,
      400,
      false,
      'VALIDATION_400'
    );
  }
}

async function generateStructuredJSON<T>(
  systemInstruction: string,
  prompt: string,
  responseSchema: Schema
): Promise<T> {
  const ai = getClient();
  let lastFriendly: FriendlyApiError | null = null;

  for (let round = 0; round <= MAX_SERVER_RETRIES; round += 1) {
    const models = getCandidateModelList();

    for (let mIdx = 0; mIdx < models.length; mIdx += 1) {
      const modelName = models[mIdx];
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

      try {
        const thinkingConfig = getThinkingConfigForModel(modelName);
        const generatePromise = ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutHandle = globalThis.setTimeout(
            () =>
              reject(
                new Error(
                  `[TIMEOUT] Batas waktu ${REQUEST_TIMEOUT_MS}ms tercapai pada model ${modelName}.`
                )
              ),
            REQUEST_TIMEOUT_MS
          );
        });

        const response = await Promise.race([generatePromise, timeoutPromise]);
        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error(`[JSON_PARSE_ERROR] Model ${modelName} mengembalikan respons kosong.`);
        }

        const parsed = cleanAndParseJson<T>(rawText);
        markPreferredModel(modelName);
        return parsed;
      } catch (err) {
        const friendly = toClientFriendlyError(err);
        lastFriendly = friendly;

        if (friendly.errorType === 'API_KEY_EMPTY' || friendly.errorType === 'API_KEY_INVALID') {
          console.error('[Gemini Server API Error]', {
            model: modelName,
            errorType: friendly.errorType,
            technicalDetail: friendly.technicalDetail,
          });
          throw friendly;
        }

        if (friendly.errorType === 'MODEL_404') {
          markModel404(modelName);
        }

        const nextModel = models[mIdx + 1];
        if (nextModel) {
          await sleep(450);
          continue;
        }
      } finally {
        if (timeoutHandle) {
          globalThis.clearTimeout(timeoutHandle);
        }
      }
    }

    if (round < MAX_SERVER_RETRIES && lastFriendly?.isRetryable) {
      await sleep(1200 + round * 1000);
    } else {
      break;
    }
  }

  const finalErr =
    lastFriendly ??
    new FriendlyApiError(
      'Gagal menghasilkan data dari Gemini AI setelah mencoba model utama & cadangan.',
      500,
      true,
      'ALL_MODELS_FAILED'
    );
  console.error('[Gemini Server Generation Failed]', {
    errorType: finalErr.errorType,
    technicalDetail: finalErr.technicalDetail,
  });
  throw finalErr;
}

const EYD_V_STANDARD_INSTRUCTION =
  'Gunakan 100% Bahasa Indonesia baku sesuai EYD V / PUEBI dan Tata Naskah Dinas Resmi: kalimat lengkap, lugas, santun, dan tidak ambigu; DILARANG menggunakan singkatan tidak resmi (seperti yg, utk, dgn, dll., dkk., dsb., tgl., s.d.) atau bahasa gaul/informal.';

function getSystemInstructionForInput(input: TeacherInput): string {
  const madrasah = isMadrasahJenjang(input.jenjang);
  const regulation = madrasah ? KMA_1503_REGULATION : KEPKA_046_REGULATION;
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);
  const madrasahBlock = madrasah
    ? `\n4. KHUSUS MADRASAH (${input.jenjang} — ${KMA_1503_REGULATION}): Integrasikan nilai Moderasi Beragama dan Rahmatan lil 'Alamin (P5RA: ${NILAI_MODERASI_RAHMATAN_LIL_ALAMIN.slice(0, 5).join(', ')}) ke dalam TP, aktivitas, dan contoh.`
    : '';
  const religionBlock = kepkaProfile.mapelResmi.startsWith('Pendidikan Agama ')
    ? `\n5. KHUSUS MAPEL AGAMA (${kepkaProfile.mapelResmi}): Seluruh materi, kitab suci, dalil/kutipan, praktik ibadah, istilah keagamaan, LKPD, dan soal evaluasi WAJIB 100% spesifik untuk ${kepkaProfile.mapelResmi} (elemen: ${kepkaProfile.elemenResmi.join(', ')}). DILARANG mencampur ajaran agama lain.`
    : '';

  return `Anda adalah Ahli Kurikulum Merdeka Republik Indonesia yang menyusun Perangkat Ajar resmi, sinkron, padat, operasional, dan sesuai regulasi: ${regulation}.
ATURAN WAJIB:
1. Gunakan istilah resmi "8 Dimensi Profil Lulusan" (${DELAPAN_DIMENSI_PROFIL_LULUSAN.join(', ')}). JANGAN menggunakan "Profil Pelajar Pancasila" atau "P3/PPP".
2. Terapkan kerangka Pembelajaran Mendalam: ${DEEP_LEARNING_STAGES.join(', ')}.
3. ${EYD_V_STANDARD_INSTRUCTION} Valid JSON tanpa elipsis ("dst.") atau pemotongan array.${madrasahBlock}${religionBlock}`;
}

export async function runStage1Server(input: TeacherInput): Promise<Stage1Output> {
  assertObject(input, 'input');
  const systemInstruction = getSystemInstructionForInput(input);
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);

  const uploadedCpText = (input.cpUtama ?? '').trim();
  const optionalCpContext = uploadedCpText
    ? `\nDOKUMEN CP UNGGAHAN GURU (${input.cpFileName || 'File CP'}):\n"""\n${uploadedCpText.slice(0, 10000)}\n"""`
    : '';

  const tpInstruction = (input.tpOpsional ?? '').trim()
    ? `Gunakan TP pilihan guru berikut untuk semester ${input.semester} dan lengkapi TP semester pasangannya agar mencakup 1 tahun ajaran penuh:\n${input.tpOpsional?.trim()}`
    : `Susun alur materi **1 Tahun Ajaran Penuh**: **Semester 1 (Ganjil)** (4 bab/TP: TP.1.1 s.d. TP.1.4) dan **Semester 2 (Genap)** (4 bab/TP: TP.2.1 s.d. TP.2.4).
Setiap TP memuat Kompetensi terukur, Lingkup Materi esensial, variasi Pembelajaran Mendalam (${DEEP_LEARNING_STAGES.join(', ')}), dan 2–3 IKTP ringkas serta 'dimensiProfilLulusan' dari 8 Dimensi Profil Lulusan.`;

  const processSkillRule = kepkaProfile.integrasiKeterampilanProses
    ? `\nINTEGRASI KETERAMPILAN PROSES (${kepkaProfile.mapelResmi}): ${kepkaProfile.catatanKhusus}`
    : `\nCATATAN MAPEL (${kepkaProfile.mapelResmi}): ${kepkaProfile.catatanKhusus}`;

  const religionRule = kepkaProfile.mapelResmi.startsWith('Pendidikan Agama ')
    ? `\nKHUSUS MAPEL AGAMA (${kepkaProfile.mapelResmi}): Seluruh CP, Pemetaan Elemen, ATP, lingkup materi, dan ayat/kitab suci/praktik ibadah WAJIB 100% spesifik untuk ${kepkaProfile.mapelResmi}. DILARANG mencampur ajaran atau istilah agama lain.`
    : '';

  const prompt = `Susun TAHAP 1 (CP, Pemetaan CP, ATP 1 Tahun, dan Ringkasan Minggu Efektif) sesuai ${kepkaProfile.rujukanRegulasi}:
- Guru: ${input.namaGuru} | Sekolah: ${input.satuanPendidikan} | TA: ${input.tahunAjaran} | Semester Aktif: ${input.semester}
- Jenjang/Fase/Kelas: ${input.jenjang} / ${input.fase} / ${input.kelas}
- Mapel: ${input.mataPelajaran} (${kepkaProfile.mapelResmi})
- Elemen Resmi: ${kepkaProfile.elemenResmi.join(' | ')}
- Pendekatan Mapel: ${kepkaProfile.pendekatanKhusus}
- Alokasi: ${input.totalJP} JP per Semester (${input.menitPerJP} menit/JP) | Model: ${input.modelPembelajaran}
- Kondisi Kelas: ${input.kondisiKelas || 'Reguler standar sekolah.'}${optionalCpContext}

ATURAN ATP & CP:
${tpInstruction}${processSkillRule}${religionRule}
1. cpUtuh: Teks Capaian Pembelajaran resmi ringkas-padat (${kepkaProfile.rujukanRegulasi}).
2. pemetaanCP: Tabel per Elemen Resmi (${kepkaProfile.elemenResmi.join(', ')}).
3. atp: Tepat 4 TP Ganjil (TP.1.1..TP.1.4, jumlah JP = ${input.totalJP}) + 4 TP Genap (TP.2.1..TP.2.4, jumlah JP = ${input.totalJP}).
4. protaRingkasan: Estimasi minggu efektif 1 tahun ajaran (Ganjil ~18 mg, Genap ~18 mg, total ~36 mg) dan jamPerMinggu.`;

  const raw = await generateStructuredJSON<{
    cpUtuh: string;
    pemetaanCP: Stage1Output['pemetaanCP'];
    atp: Stage1Output['atp'];
    protaRingkasan: Stage1Output['prota']['ringkasanMingguEfektif'];
  }>(systemInstruction, prompt, stage1ResponseSchema);

  const safeAtp: ATPRow[] = (Array.isArray(raw.atp) ? raw.atp : []).map((row, idx) => ({
    kodeTP: row.kodeTP || `TP.${idx + 1}`,
    rumusanTP: row.rumusanTP || row.lingkupMateri || `Tujuan Pembelajaran ${idx + 1}`,
    iktp: Array.isArray(row.iktp) && row.iktp.length > 0 ? row.iktp : ['Memahami konsep utama'],
    lingkupMateri: row.lingkupMateri || `Materi Bab ${idx + 1}`,
    alokasiJP: Number.isFinite(row.alokasiJP) && row.alokasiJP > 0 ? Math.round(row.alokasiJP) : 4,
    dimensiProfilLulusan: getDimensiProfilList(row),
    semester: row.semester === 'Genap' ? 'Genap' : 'Ganjil',
  }));

  const sortedAtp = [...safeAtp].sort((a, b) => {
    if (a.semester === b.semester) return 0;
    return a.semester === 'Ganjil' ? -1 : 1;
  });

  let ganjilCounter = 0;
  let genapCounter = 0;
  const generatedProtaRows: ProtaRow[] = sortedAtp.map((tp) => {
    const no = tp.semester === 'Ganjil' ? (ganjilCounter += 1) : (genapCounter += 1);
    return {
      semester: tp.semester,
      no,
      kodeTP: tp.kodeTP,
      tujuanPembelajaran: tp.rumusanTP,
      materiPokok: tp.lingkupMateri,
      alokasiJP: tp.alokasiJP,
      keterangan: `Semester ${tp.semester} — ${getDimensiProfilList(tp).slice(0, 2).join(', ')}`,
    };
  });

  const balanced = balanceActiveSemesterAtpJP(
    sortedAtp,
    generatedProtaRows,
    input.semester,
    input.totalJP
  );
  const activeAtp = getActiveSemesterAtp({ atp: balanced.atp }, input.semester);

  const normalizedPromes = buildNormalizedFullCalendarPromes(
    activeAtp,
    input.semester,
    input.totalJP
  );

  const protaTotals = calculateProtaTotals(balanced.protaRows);
  const defaultJpPerMinggu = Math.max(2, Math.round(input.totalJP / 18));
  const ringkasan = raw.protaRingkasan ?? {
    semesterGanjilMinggu: 18,
    semesterGenapMinggu: 18,
    totalMingguEfektif: 36,
    jamPerMinggu: defaultJpPerMinggu,
    catatanKalender:
      'Diselaraskan dengan kalender pendidikan nasional (36 minggu efektif per tahun).',
  };

  return {
    cpUtuh:
      raw.cpUtuh ||
      input.cpUtama ||
      `Capaian Pembelajaran ${input.mataPelajaran} ${input.fase} (${input.kelas})`,
    pemetaanCP: Array.isArray(raw.pemetaanCP) ? raw.pemetaanCP : [],
    atp: balanced.atp,
    prota: {
      ringkasanMingguEfektif: ringkasan,
      rows: balanced.protaRows,
      totalJPGanjil: protaTotals.ganjil,
      totalJPGenap: protaTotals.genap,
      totalJPTahunan: protaTotals.tahunan,
    },
    promes: normalizedPromes,
  };
}

export async function runUnitModulAjarServer(params: {
  input: TeacherInput;
  tp: ATPRow;
  unitIndex: number;
  totalUnits: number;
}): Promise<ModulAjarData> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.tp, 'tp');

  const { input, tp, unitIndex, totalUnits } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);
  const durasiMenitUnit = tp.alokasiJP * input.menitPerJP;
  const jumlahPertemuan = tp.alokasiJP >= 8 ? 2 : 1;

  const modulPrompt = `Susun SATU MODUL AJAR LENGKAP Bab ${unitIndex + 1}/${totalUnits} (${kepkaProfile.rujukanRegulasi}) secara ringkas, padat, dan operasional (maksimal 1-2 kalimat per poin agar respons cepat <15 detik & JSON lengkap):
- Penyusun: ${input.namaGuru} | Institusi: ${input.satuanPendidikan} | TA: ${input.tahunAjaran} | Semester: ${input.semester}
- Jenjang/Fase/Kelas: ${input.jenjang} / ${input.fase} / ${input.kelas}
- Mapel: ${input.mataPelajaran} (${kepkaProfile.mapelResmi}) | Elemen: ${kepkaProfile.elemenResmi.join(', ')} | Model: ${input.modelPembelajaran}
- Alokasi: ${tp.alokasiJP} JP (${durasiMenitUnit} Menit @ ${input.menitPerJP} mnt)
- Kondisi Kelas: ${input.kondisiKelas || 'Reguler standar sekolah.'}

UNIT TP:
- Kode TP: ${tp.kodeTP}
- Rumusan TP: ${tp.rumusanTP}
- Lingkup Materi: ${tp.lingkupMateri}
- IKTP: ${(tp.iktp ?? []).join(' | ')}
- 8 Dimensi Profil Lulusan: ${getDimensiProfilList(tp).join(', ')}

KETENTUAN:
1. Informasi Umum: judulModul "Modul Ajar Bab ${unitIndex + 1}: ${tp.lingkupMateri}", unitTPKode "${tp.kodeTP}", dimensiProfilLulusan hanya dari 8 Dimensi Profil Lulusan resmi.
2. Komponen Inti: ${jumlahPertemuan} pertemuan (total ${tp.alokasiJP} JP), sintaks ${input.modelPembelajaran} berlabel [Memahami], [Mengaplikasi], [Merefleksi] + diferensiasi. Sertakan asesmen + rubrik 4 level, modulPengayaan & modulRemedial ringkas operasional, serta refleksi.
3. Lampiran: ringkasanLKPD, bahanBacaanRingkas, glosarium (3-4 istilah), daftarPustaka (cantumkan ${kepkaProfile.rujukanRegulasi}).`;

  const modulRes = await generateStructuredJSON<{ modulAjar: ModulAjarData }>(
    systemInstruction,
    modulPrompt,
    stage2ModulAjarSchema
  );

  return {
    ...modulRes.modulAjar,
    informasiUmum: {
      ...modulRes.modulAjar.informasiUmum,
      identitasModul: {
        ...modulRes.modulAjar.informasiUmum.identitasModul,
        judulModul:
          modulRes.modulAjar.informasiUmum.identitasModul.judulModul ||
          `Modul Ajar Bab ${unitIndex + 1}: ${tp.lingkupMateri}`,
        unitTPKode: tp.kodeTP,
        modulNumber: unitIndex + 1,
        totalModul: totalUnits,
        penyusun: input.namaGuru,
        institusi: input.satuanPendidikan,
        tahunPenyusunan: input.tahunAjaran,
        jenjangSekolah: input.jenjang,
        faseKelas: `${input.fase} / ${input.kelas}`,
        mataPelajaran: input.mataPelajaran,
      },
    },
  };
}

export async function runUnitMateriLkpdCoreServer(params: {
  input: TeacherInput;
  tp: ATPRow;
  unitIndex: number;
  totalUnits: number;
}): Promise<UnitMateriLkpdCoreResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.tp, 'tp');

  const { input, tp, unitIndex, totalUnits } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);

  const prompt = `Susun MATERI AJAR + LKPD DISKUSI Bab ${unitIndex + 1}/${totalUnits} (${tp.kodeTP}: ${tp.lingkupMateri}) sesuai ${kepkaProfile.rujukanRegulasi} secara padat dan jelas:
- Jenjang/Fase/Kelas: ${input.jenjang} / ${input.fase} / ${input.kelas} (Semester ${input.semester})
- Mapel: ${input.mataPelajaran} (${kepkaProfile.mapelResmi}) | Model: ${input.modelPembelajaran}
- Elemen & Fokus Mapel: ${kepkaProfile.elemenResmi.join(', ')} — ${kepkaProfile.catatanKhusus}
- Rumusan TP: ${tp.rumusanTP}
- IKTP: ${(tp.iktp ?? []).join(' | ')}

KETENTUAN (padat & berkualitas, maks 2-3 kalimat per paragraf):
1. babMateri: kodeTPTerkait "${tp.kodeTP}", judulSubbab "Bab ${unitIndex + 1}: ${tp.lingkupMateri}", ringkasanKonsep, uraianMendalam (2 paragraf fokus sesuai ${kepkaProfile.mapelResmi}), contohKontekstual${kepkaProfile.isMadrasah ? ' bermuatan nilai Moderasi Beragama/Rahmatan lil Alamin' : ''}, poinPentingSiswa (3-4 poin).
2. glosariumBab (3 istilah kunci) & daftarPustakaBab (2 sumber).
3. lkpdSection: kodeTPTerkait "${tp.kodeTP}", judulLKPD "LKPD Bab ${unitIndex + 1}: ${tp.lingkupMateri}", tujuanKegiatan, petunjukKerja (3-4 langkah), studiKasusPemantik, langkahKegiatan (4 langkah), tabelPengamatan (3 kolom & 2 baris contoh), pertanyaanAnalisis (3 pertanyaan), kesimpulanPrompt.`;

  const res = await generateStructuredJSON<UnitMateriLkpdCoreResult>(
    systemInstruction,
    prompt,
    stage23UnitMateriLkpdCoreSchema
  );

  return {
    babMateri: {
      ...res.babMateri,
      kodeTPTerkait: tp.kodeTP,
    },
    glosariumBab: res.glosariumBab ?? [],
    daftarPustakaBab: res.daftarPustakaBab ?? [],
    lkpdSection: {
      ...res.lkpdSection,
      kodeTPTerkait: tp.kodeTP,
    },
  };
}

export async function runUnitEvaluasiMandiriServer(params: {
  input: TeacherInput;
  tp: ATPRow;
  unitIndex: number;
  totalUnits: number;
}): Promise<UnitEvaluasiMandiriResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.tp, 'tp');

  const { input, tp, unitIndex, totalUnits } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const isLimaOpsi = input.jenjang === 'SMA' || input.jenjang === 'MA' || input.jenjang === 'SMK';
  const opsiRule = isLimaOpsi
    ? 'Setiap soal PG WAJIB memiliki 5 opsi (opsiA..opsiE).'
    : 'Setiap soal PG memiliki 4 opsi (opsiA..opsiD).';

  const prompt = `Susun EVALUASI MANDIRI BAB ${unitIndex + 1}/${totalUnits} (${tp.kodeTP}: ${tp.lingkupMateri}) untuk ${input.mataPelajaran} ${input.jenjang} ${input.kelas}:
- Rumusan TP: ${tp.rumusanTP}
- IKTP: ${(tp.iktp ?? []).join(' | ')}

KETENTUAN WAJIB (TULIS PENUH 10 PG + 5 URAIAN, KALIMAT SINGKAT-PADAT AGAR TIDAK TERPOTONG):
1. petunjukPengerjaan: 1 kalimat petunjuk pengerjaan.
2. soalPilihanGanda: TEPAT 10 butir bernomor no: 1..10, kodeTP: "${tp.kodeTP}", ${opsiRule} Pertanyaan, opsi, kunciJawaban, dan pembahasan (maks 1 kalimat padat).
3. soalUraian: TEPAT 5 butir bernomor no: 1..5, kodeTP: "${tp.kodeTP}", lengkap dengan kunciJawabanRingkas, pedomanPenskoran (1 kalimat), dan skorMaksimal.`;

  const evalRes = await generateStructuredJSON<UnitEvaluasiMandiriResult>(
    systemInstruction,
    prompt,
    stage23UnitEvaluasiSchema
  );

  return {
    petunjukPengerjaan:
      evalRes.petunjukPengerjaan || 'Kerjakan soal pilihan ganda dan uraian berikut secara mandiri.',
    soalPilihanGanda: (evalRes.soalPilihanGanda ?? []).map((s, idx) => ({
      ...s,
      no: idx + 1,
      kodeTP: s.kodeTP || tp.kodeTP,
    })),
    soalUraian: (evalRes.soalUraian ?? []).map((s, idx) => ({
      ...s,
      no: idx + 1,
      kodeTP: s.kodeTP || tp.kodeTP,
    })),
  };
}

function buildStage3Context(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
}) {
  const { input, stage1, unitResults } = params;
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);
  const orderedUnits = [...(unitResults ?? [])].sort((a, b) => a.unitIndex - b.unitIndex);
  const activeSemesterAtp = getActiveSemesterAtp(stage1, input.semester);

  const atpRingkas = activeSemesterAtp
    .map(
      (tp) => `- ${tp.kodeTP} (${tp.alokasiJP} JP): ${tp.rumusanTP} | Materi: ${tp.lingkupMateri}`
    )
    .join('\n');

  const topikModul =
    orderedUnits.length > 0
      ? orderedUnits.map((u) => `${u.babMateri.kodeTPTerkait}: ${u.babMateri.judulSubbab}`).join(' | ')
      : activeSemesterAtp.map((t) => `${t.kodeTP}: ${t.lingkupMateri}`).join(' | ');

  const isLimaOpsi = input.jenjang === 'SMA' || input.jenjang === 'MA' || input.jenjang === 'SMK';
  const opsiRule = isLimaOpsi
    ? 'Setiap soal PG WAJIB memiliki 5 opsi (opsiA..opsiE).'
    : 'Setiap soal PG memiliki 4 opsi (opsiA..opsiD).';

  return { kepkaProfile, orderedUnits, activeSemesterAtp, atpRingkas, topikModul, opsiRule };
}

export async function runStage3MetaServer(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
}): Promise<Stage3MetaResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.stage1, 'stage1');

  const { input } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const { kepkaProfile, orderedUnits, topikModul } = buildStage3Context(params);

  const metaPrompt = `Susun pengantar Bahan Ajar & template Rubrik Diskusi LKPD untuk Semester ${input.semester} (${orderedUnits.length} Bab):
- Sekolah: ${input.satuanPendidikan} | Mapel: ${input.mataPelajaran} (${input.jenjang} ${input.kelas})
- Regulasi: ${kepkaProfile.rujukanRegulasi}
- Daftar Bab: ${topikModul}

Hasilkan secara ringkas-padat:
1. materiAjarMeta: judulBahanAjar, pengantarGuruDanSiswa, petaKonsepTeks.
2. lkpdMeta: identitasKelompokTemplate & rubrikDiskusiKelompok (4 skala skor 1–4).`;

  return generateStructuredJSON<Stage3MetaResult>(
    systemInstruction,
    metaPrompt,
    stage3PackageMetaSchema
  );
}

export async function runStage3BankSoalPgServer(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
}): Promise<Stage3BankSoalPgResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.stage1, 'stage1');

  const { input } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const { kepkaProfile, atpRingkas, topikModul, opsiRule } = buildStage3Context(params);

  const bankSoalPgPrompt = `Susun BAGIAN I BANK SOAL STS (Pilihan Ganda 1–20) untuk ${input.mataPelajaran} (${input.jenjang} ${input.kelas}, Semester ${input.semester}, ${kepkaProfile.rujukanRegulasi}):
TP ACUAN:
${atpRingkas}
TOPIK BAB:
${topikModul}

KETENTUAN WAJIB (TULIS LENGKAP 20 SOAL, KALIMAT SINGKAT-PADAT AGAR MUAT DALAM 8192 TOKEN):
1. judulEvaluasi: "Paket Evaluasi Bab & Sumatif Tengah Semester (STS) — ${input.mataPelajaran} ${input.kelas}".
2. kisiKisiPG: TEPAT 20 baris (no: 1..20, bentukSoal: "Pilihan Ganda", noSoal: "1".."20") terdistribusi ke semua Kode TP dan level LOTS/MOTS/HOTS.
3. soalPilihanGanda: TEPAT 20 soal (no: 1..20). ${opsiRule} Pembahasan maksimal 1 kalimat ringkas per soal.`;

  return generateStructuredJSON<{
    judulEvaluasi: string;
    petunjukUmum: string;
    kisiKisiPG: KisiKisiRow[];
    soalPilihanGanda: SoalPG[];
  }>(systemInstruction, bankSoalPgPrompt, stage3BankSoalPgSchema);
}

export async function runStage3IsianUraianServer(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
}): Promise<Stage3IsianUraianResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.stage1, 'stage1');

  const { input } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const { atpRingkas, topikModul } = buildStage3Context(params);

  const bankSoalIsianUraianPrompt = `Susun BAGIAN II & III BANK SOAL STS (10 Isian Singkat + 5 Uraian HOTS + Pedoman) untuk ${input.mataPelajaran} (${input.jenjang} ${input.kelas}, Semester ${input.semester}):
TP ACUAN:
${atpRingkas}
TOPIK BAB:
${topikModul}

KETENTUAN WAJIB (RINGKAS-PADAT, TANPA DISINGKAT):
1. kisiKisiIsianUraian: TEPAT 15 baris: 10 Isian Singkat (no: 21..30, noSoal: "Isian 1".."Isian 10") + 5 Uraian HOTS (no: 31..35, noSoal: "Uraian 1".."Uraian 5", levelKognitif: "HOTS (C4-C6)").
2. soalIsianSingkat: TEPAT 10 butir (no: 1..10) dengan kunciJawaban, pedomanPenskoran, skorMaksimal.
3. soalUraian: TEPAT 5 butir HOTS (no: 1..5) dengan kunciJawabanRingkas, pedomanPenskoran, skorMaksimal.
4. pedomanPenskoranAkhir: bobotPG + bobotIsianSingkat + bobotUraian = 100 beserta rumusNilaiAkhir.`;

  return generateStructuredJSON<Stage3IsianUraianResult>(
    systemInstruction,
    bankSoalIsianUraianPrompt,
    stage3BankSoalIsianUraianSchema
  );
}

export async function runStage3RaporDanRefleksiServer(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
}): Promise<Stage3RaporRefleksiResult> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.stage1, 'stage1');

  const { input } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const { kepkaProfile, activeSemesterAtp, atpRingkas } = buildStage3Context(params);

  const raporDanRefleksiPrompt = `Susun DOKUMEN 08 (KKTP & Deskripsi Rapor) dan DOKUMEN 09 (Rapor Pendidikan & IRB) Semester ${input.semester} (${kepkaProfile.rujukanRegulasi}):
- Sekolah: ${input.satuanPendidikan} | Mapel: ${input.mataPelajaran} (${input.jenjang} ${input.kelas}) | Model: ${input.modelPembelajaran}
TP ACUAN:
${atpRingkas}

DOKUMEN 08:
1. kktpInfo: batas tuntas (75) + 4 skala interval & tindak lanjut.
2. contohRekapSiswa: 5 siswa Indonesia dengan nilai formatif setiap Kode TP (${activeSemesterAtp.map((t) => t.kodeTP).join(', ')}), sumatif LM & SAS (62–96).
3. bankDeskripsiRapor untuk setiap Kode TP ("Menunjukkan penguasaan yang sangat baik dalam..." & "Perlu pendampingan dan bimbingan lebih lanjut dalam...").

DOKUMEN 09:
1. ringkasanKontribusi singkat.
2. pemetaanIndikator: Literasi (A.1), Numerasi (A.2), Karakter / 8 Dimensi Profil Lulusan (A.3), Kualitas Pembelajaran Mendalam (D.1).
3. rencanaIRB: 4 baris (indikatorRaporPendidikan, akarMasalah, inspirasiBenahi, implementasiDiKelas).`;

  return generateStructuredJSON<Stage3RaporRefleksiResult>(
    systemInstruction,
    raporDanRefleksiPrompt,
    stage3RaporDanRefleksiSchema
  );
}

export async function extractCpFromUploadedFileServer(params: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
  mataPelajaran?: string;
  jenjang?: string;
  fase?: string;
}): Promise<string> {
  assertObject(params, 'params');
  const { mimeType, base64Data, textContent, mataPelajaran, jenjang, fase } = params;

  if (mimeType === 'text/plain') {
    const cleaned = (textContent || '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
    if (!cleaned) {
      throw new FriendlyApiError(
        'File teks (.txt) kosong atau tidak berisi rumusan Capaian Pembelajaran.',
        400,
        false,
        'VALIDATION_400'
      );
    }
    return cleaned.slice(0, 15000);
  }

  if (mimeType !== 'application/pdf' || !base64Data) {
    throw new FriendlyApiError(
      'Format file tidak didukung. Gunakan file PDF (.pdf) atau Teks (.txt).',
      400,
      false,
      'VALIDATION_400'
    );
  }

  if (base64Data.length > 8_500_000) {
    throw new FriendlyApiError(
      'Ukuran file PDF melebihi batas maksimal 5 MB.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const ai = getClient();
  const contextFilter = [
    mataPelajaran ? `Mata Pelajaran: ${mataPelajaran}` : '',
    jenjang ? `Jenjang: ${jenjang}` : '',
    fase ? `Fase: ${fase}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const extractionPrompt = contextFilter
    ? `Ekstrak secara utuh dan akurat teks Capaian Pembelajaran (CP) dari dokumen PDF terlampir (prioritaskan bagian untuk ${contextFilter} jika dokumen memuat banyak mapel/fase; jika hanya ada satu CP, ekstrak seluruh isi CP dan elemennya). Tampilkan dalam bahasa Indonesia yang rapi tanpa markup markdown berlebih.`
    : 'Ekstrak secara utuh dan akurat seluruh teks Capaian Pembelajaran (CP) beserta elemen-elemennya dari dokumen PDF terlampir dalam bahasa Indonesia yang bersih dan terstruktur.';

  const models = getCandidateModelList();
  let lastError: unknown;

  for (const modelName of models) {
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const thinkingConfig = getThinkingConfigForModel(modelName);
      const generatePromise = ai.models.generateContent({
        model: modelName,
        contents: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Data,
            },
          },
          { text: extractionPrompt },
        ],
        config: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          ...(thinkingConfig ? { thinkingConfig } : {}),
        },
      });
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = globalThis.setTimeout(
          () =>
            reject(
              new Error(
                `[TIMEOUT] Menunggu ekstraksi PDF melebihi ${REQUEST_TIMEOUT_MS}ms pada model ${modelName}.`
              )
            ),
          REQUEST_TIMEOUT_MS
        );
      });
      const response = await Promise.race([generatePromise, timeoutPromise]);
      const extracted = (response.text ?? '').trim();
      if (extracted) {
        markPreferredModel(modelName);
        return extracted.slice(0, 15000);
      }
    } catch (err) {
      lastError = err;
      const friendly = toClientFriendlyError(err);
      if (friendly.errorType === 'API_KEY_EMPTY' || friendly.errorType === 'API_KEY_INVALID') {
        throw friendly;
      }
      if (friendly.errorType === 'MODEL_404') {
        markModel404(modelName);
      }
    } finally {
      if (timeoutHandle) {
        globalThis.clearTimeout(timeoutHandle);
      }
    }
  }

  throw toClientFriendlyError(
    lastError ?? new Error('Gagal mengekstrak teks Capaian Pembelajaran dari file PDF.')
  );
}

export async function runStage4AdministrasiPelengkapServer(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  penilaianRapor: PenilaianRaporData;
}): Promise<AdministrasiPelengkapData> {
  assertObject(params, 'params');
  assertObject(params.input, 'input');
  assertObject(params.stage1, 'stage1');
  assertObject(params.penilaianRapor, 'penilaianRapor');

  const { input, stage1, penilaianRapor } = params;
  const systemInstruction = getSystemInstructionForInput(input);
  const activeAtp = getActiveSemesterAtp(stage1, input.semester);
  const atpListSummary = (stage1.atp ?? [])
    .map((tp) => `- ${tp.kodeTP} (${tp.semester}): ${tp.rumusanTP} | Materi: ${tp.lingkupMateri}`)
    .join('\n');

  const sampleStudents = (
    input.daftarSiswa && input.daftarSiswa.length > 0
      ? input.daftarSiswa
      : penilaianRapor.contohRekapSiswa ?? []
  )
    .slice(0, 6)
    .map((s) => s.namaSiswa)
    .join(', ');

  const prompt = `Susun DOKUMEN ADMINISTRASI PELENGKAP (Tab 10 KKTP, Tab 11 Ringkasan Jurnal, Tab 12 Jurnal Sikap, Tab 13 Remedial & Pengayaan) untuk ${input.mataPelajaran} (${input.jenjang} ${input.kelas}, Semester ${input.semester}):
TP 1 TAHUN ACUAN:
${atpListSummary}

NAMA SISWA SAMPEL: ${sampleStudents || 'Ahmad Fauzan, Aulia Rahmawati, Bagus Saputra, Citra Dewi, Dimas Aditya'}

KETENTUAN RINGKAS-PADAT:
1. kktpDetailList: Untuk setiap kodeTP di atas, buat indikatorKetercapaian serta deskripsi khusus untuk 4 interval nilai resmi:
   - interval0_60 (0%-60%: Belum Mencapai Ketuntasan, Remedial di seluruh bagian)
   - interval61_75 (61%-75%: Belum Mencapai Ketuntasan, Remedial di bagian yang diperlukan)
   - interval76_88 (76%-88%: Sudah Mencapai Ketuntasan, Tidak perlu remedial)
   - interval89_100 (89%-100%: Sudah Mencapai Ketuntasan, Perlu pengayaan atau tantangan lebih)
2. jurnalSummariesPerTP: Untuk setiap TP semester aktif (${activeAtp.map((t) => t.kodeTP).join(', ')}), tulis 1 kalimat ringkasanKegiatan Pembelajaran Mendalam & 1 kalimat catatanRefleksiKelas.
3. jurnalSikapList: 5 catatan observasi sikap siswa (gabungan Positif & Perlu Pembinaan) menggunakan nama siswa sampel, terhubung ke 8 Dimensi Profil Lulusan${isMadrasahJenjang(input.jenjang) ? ' / Nilai Rahmatan lil Alamin' : ''}.
4. butirPerluPerbaikan: 1 paragraf analisis butir soal STS mana yang perlu penekanan ulang.
5. programRemedialPengayaan: 4 baris rencana tindak lanjut (2 baris Remedial: pembelajaran ulang / bimbingan perorangan / tutor sebaya; 2 baris Pengayaan: proyek mandiri / tantangan HOTS).`;

  const raw = await generateStructuredJSON<{
    kktpDetailList: Array<{
      kodeTP: string;
      indikatorKetercapaian: string;
      interval0_60: string;
      interval61_75: string;
      interval76_88: string;
      interval89_100: string;
    }>;
    jurnalSummariesPerTP: Array<{
      kodeTP: string;
      ringkasanKegiatan: string;
      catatanRefleksiKelas: string;
    }>;
    jurnalSikapList: JurnalSikapRow[];
    butirPerluPerbaikan: string;
    programRemedialPengayaan: RemedialPengayaanRow[];
  }>(systemInstruction, prompt, stage4AdministrasiSchema);

  const aiKktpByKode = new Map(
    (raw.kktpDetailList ?? []).map((item) => [item.kodeTP.trim().toLowerCase(), item])
  );
  const fallbackKktp = buildDefaultKktpDetailRows(stage1.atp);
  const kktpDetailList: KKTPTPRow[] = fallbackKktp.map((fb) => {
    const matched = aiKktpByKode.get(fb.kodeTP.trim().toLowerCase());
    if (!matched) return fb;
    return {
      ...fb,
      indikatorKetercapaian: matched.indikatorKetercapaian || fb.indikatorKetercapaian,
      interval0_60: matched.interval0_60 || fb.interval0_60,
      interval61_75: matched.interval61_75 || fb.interval61_75,
      interval76_88: matched.interval76_88 || fb.interval76_88,
      interval89_100: matched.interval89_100 || fb.interval89_100,
    };
  });

  const jurnalMengajarList = buildJurnalMengajarFromPromes(
    stage1,
    input.semester,
    raw.jurnalSummariesPerTP
  );

  const jumlahPertemuan = Math.max(10, Math.min(18, jurnalMengajarList.length));
  const daftarPresensiSiswa = buildPresensiFromDaftarSiswa(
    input.daftarSiswa,
    penilaianRapor.contohRekapSiswa,
    jumlahPertemuan
  );

  const analisisCalc = buildAnalisisButirFromSiswaAndKKTP(
    input.daftarSiswa,
    penilaianRapor.contohRekapSiswa,
    10,
    76
  );

  return {
    kktpDetailList,
    jurnalMengajarList,
    presensiSemester: {
      jumlahPertemuan,
      daftarPresensiSiswa,
    },
    jurnalSikapList: (raw.jurnalSikapList ?? []).map((row, idx) => ({
      ...row,
      no: idx + 1,
    })),
    analisisEvaluasi: {
      judulPenilaian: `Analisis Butir Soal & Daya Serap STS ${input.mataPelajaran} (${input.kelas})`,
      jumlahSoal: 10,
      skorMaksimalTotal: 100,
      batasKKTPPersen: 76,
      rekapSiswa: analisisCalc.rekapSiswa,
      ketuntasanKlasikalPersen: analisisCalc.ketuntasanKlasikalPersen,
      dayaSerapRataRataPersen: analisisCalc.dayaSerapRataRataPersen,
      butirPerluPerbaikan:
        raw.butirPerluPerbaikan ||
        'Butir soal berkategori HOTS (C4–C6) memerlukan penguatan penalaran kontekstual melalui latihan terstruktur.',
    },
    programRemedialPengayaan: (raw.programRemedialPengayaan ?? []).map((row, idx) => ({
      ...row,
      no: idx + 1,
    })),
  };
}

export async function runKokurikulerStage1Server(
  input: KokurikulerInput
): Promise<KokurikulerStage1Result> {
  assertObject(input, 'input');
  const madrasah = isMadrasahJenjang(input.jenjang);
  const regulation = madrasah ? KMA_1503_REGULATION : KEPKA_046_REGULATION;
  const systemInstruction = `Anda adalah Koordinator & Ahli Projek Penguatan Profil Lulusan (P5 / P5RA) Kurikulum Merdeka (${regulation}).
Gunakan 8 Dimensi Profil Lulusan (${DELAPAN_DIMENSI_PROFIL_LULUSAN.join(', ')})${madrasah ? ` serta Nilai Rahmatan lil 'Alamin (${NILAI_MODERASI_RAHMATAN_LIL_ALAMIN.slice(0, 6).join(', ')})` : ''}.
${EYD_V_STANDARD_INSTRUCTION} Valid JSON.`;

  const prompt = `Susun BAGIAN 1 MODUL PROJEK KOKURIKULER (${madrasah ? 'P5RA Madrasah' : 'P5 Sekolah Umum'}):
- Satuan Pendidikan: ${input.satuanPendidikan} (${input.jenjang} / ${input.fase} / ${input.kelas})
- Koordinator: ${input.namaKoordinator} | Tim Fasilitator: ${input.timFasilitator || input.mapelKolaborasi}
- Tema Utama: ${input.temaProjek}
- Topik Spesifik: ${input.topikProjek}
- Mata Pelajaran Terintegrasi: ${input.mapelKolaborasi}
- Total Alokasi Waktu: ${input.totalJPProjek} JP (Semester ${input.semester} TA ${input.tahunAjaran})
- Kondisi Sekolah: ${input.kondisiSekolah || 'Standar satuan pendidikan reguler.'}

KETENTUAN WAJIB:
1. judulModulProjek, saranaPrasarana (4-5 item), targetPesertaDidik, relevansiTemaUntukSekolah, deskripsiSingkatProjek (hingga Panen Karya/Aksi Nyata).
2. pemetaanDimensi: 3-4 baris pemetaan Dimensi, Elemen, Sub-elemen, targetAkhirFase${madrasah ? ', dan nilaiRahmatanLilAlamin wajib diisi' : ''}.
3. pertanyaanPemantik: 3-4 pertanyaan pemantik.
4. alurKegiatanProjek: TEPAT 5 tahap berurutan sesuai total ${input.totalJPProjek} JP:
   - "1. Pengenalan"
   - "2. Kontekstualisasi"
   - "3. Aksi"
   - "4. Refleksi"
   - "5. Tindak Lanjut"
   Setiap tahap memuat pertemuanKe, judulKegiatan, alokasiJP (jumlah ke-5 tahap = ${input.totalJPProjek}), tujuanTahap, rincianAktivitas (3-4 poin operasional), peranFasilitator.`;

  return generateStructuredJSON<KokurikulerStage1Result>(
    systemInstruction,
    prompt,
    kokurikulerStage1Schema
  );
}

export async function runKokurikulerStage2Server(
  input: KokurikulerInput,
  stage1: KokurikulerStage1Result
): Promise<KokurikulerStage2Result> {
  assertObject(input, 'input');
  assertObject(stage1, 'stage1');

  const madrasah = isMadrasahJenjang(input.jenjang);
  const regulation = madrasah ? KMA_1503_REGULATION : KEPKA_046_REGULATION;
  const systemInstruction = `Anda adalah Ahli Asesmen Projek P5/P5RA Kurikulum Merdeka (${regulation}). Susun instrumen asesmen, refleksi, dan LKPD Projek 5 tahap yang praktis & valid JSON. ${EYD_V_STANDARD_INSTRUCTION}`;

  const dimensiRingkas = (stage1.pemetaanDimensi ?? [])
    .map((d) => `${d.dimensi} (${d.subElemen})`)
    .join(' | ');

  const prompt = `Susun BAGIAN 2 MODUL PROJEK KOKURIKULER untuk "${stage1.judulModulProjek}" (Tema: ${input.temaProjek}, Topik: ${input.topikProjek}, ${input.jenjang} ${input.fase}):
DIMENSI TERPETA: ${dimensiRingkas}

KETENTUAN WAJIB (RINGKAS-PADAT):
1. asesmen.diagnostik: tujuan, instrumenPertanyaan (4 pertanyaan pemetaan minat/kemampuan awal), pemetaanKesiapan.
2. asesmen.formatif: jurnalPendidikTemplate (3 baris aspek observasi) & lembarObservasiProses (4 indikator).
3. asesmen.sumatif: bentukAksiNyataPanenKarya & rubrikPenilaian (3-4 baris dimensi dengan 4 level persis: mulaiBerkembang [MB], sedangBerkembang [SB], berkembangSesuaiHarapan [BSH], sangatBerkembang [SAB]).
4. refleksi: refleksiPesertaDidik (3 pertanyaan) & refleksiPendidik (3 pertanyaan).
5. lampiranProjek:
   - lkpdPerTahap: 5 LKPD ringkas sesuai 5 tahap (1. Pengenalan s.d. 5. Tindak Lanjut).
   - bahanBacaanPendukung: 2 bahan bacaan ringkas.
   - glosarium: 4 istilah kunci & daftarPustaka (3 rujukan termasuk ${regulation}).`;

  return generateStructuredJSON<KokurikulerStage2Result>(
    systemInstruction,
    prompt,
    kokurikulerStage2Schema
  );
}

export async function runEkstrakurikulerStage1Server(
  input: EkstrakurikulerInput
): Promise<EkstrakurikulerStage1Result> {
  assertObject(input, 'input');
  const madrasah = isMadrasahJenjang(input.jenjang);
  const regulation = madrasah ? KMA_1503_REGULATION : KEPKA_046_REGULATION;
  const systemInstruction = `Anda adalah Pembina & Ahli Manajemen Ekstrakurikuler Sekolah/Madrasah Indonesia (${regulation}). Susun dokumen Program Tahunan Ekstrakurikuler yang resmi, terstruktur, operasional, dan valid JSON. ${EYD_V_STANDARD_INSTRUCTION}`;

  const prompt = `Susun BAGIAN 1 PROGRAM TAHUNAN EKSTRAKURIKULER (Kata Pengantar, Bab I Pendahuluan, Bab II Struktur & Silabus):
- Satuan Pendidikan: ${input.satuanPendidikan} (Jenjang ${input.jenjang})
- Nama Ekstrakurikuler: ${input.namaEkstrakurikuler} (Jenis: ${input.jenisEkstrakurikuler})
- Tahun Ajaran: ${input.tahunAjaran} | Pembina: ${input.namaPembina} | Waka Kesiswaan: ${input.namaWakaKesiswaan}
- Jadwal Latihan: ${input.jadwalLatihan} | Target Peserta: ${input.targetPeserta} (~${input.estimasiAnggota} anggota)

KETENTUAN WAJIB:
1. kataPengantar: 1 paragraf resmi pengantar dokumen Program Kerja Ekstrakurikuler ${input.namaEkstrakurikuler}.
2. bab1Pendahuluan:
   - latarBelakang (2-3 paragraf alasan pembinaan minat, bakat, karakter 8 Dimensi Profil Lulusan).
   - landasanHukum (cantumkan UU Sisdiknas No. 20/2003, Permendikbud No. 62/2014 tentang Ekstrakurikuler, ${regulation}, dan RKJM/Program Kerja ${input.satuanPendidikan}).
   - tujuanUmum & tujuanKhusus (4-5 poin), serta sasaranPeserta.
3. bab2StrukturDanMateri:
   - pelatihPendamping: nama atau peran pelatih pendamping.
   - pengurusSiswa: 5 jabatan pengurus siswa (Ketua, Wakil Ketua, Sekretaris, Bendahara, Seksi Perlengkapan/Dokumentasi) + tugasPokok.
   - silabusMateri: 6 materi terstruktur (2 tingkat Dasar, 2 Menengah, 2 Lanjutan / Prestasi).
   - metodePelaksanaan: 4 metode (latihan rutin, praktik lapangan, simulasi/sparring, studi banding/lomba).`;

  return generateStructuredJSON<EkstrakurikulerStage1Result>(
    systemInstruction,
    prompt,
    ekstrakurikulerStage1Schema
  );
}

export async function runEkstrakurikulerStage2Server(
  input: EkstrakurikulerInput,
  s1: EkstrakurikulerStage1Result
): Promise<EkstrakurikulerStage2Result> {
  assertObject(input, 'input');
  assertObject(s1, 'stage1');

  const madrasah = isMadrasahJenjang(input.jenjang);
  const systemInstruction = `Anda adalah Pembina Ekstrakurikuler berpengalaman. Susun Program Kerja, Time Schedule 1 Tahun (Juli–Juni), Inventaris, RAB realistis dalam Rupiah, Rubrik Rapor, dan Lampiran dalam JSON valid. ${EYD_V_STANDARD_INSTRUCTION}`;

  const silabusRingkas = (s1.bab2StrukturDanMateri?.silabusMateri ?? [])
    .map((m) => `${m.no}. [${m.tingkat}] ${m.materiPokok}`)
    .join(' | ');

  const prompt = `Susun BAGIAN 2 PROGRAM TAHUNAN EKSTRAKURIKULER "${input.namaEkstrakurikuler}" (${input.satuanPendidikan}, TA ${input.tahunAjaran}, ${madrasah ? 'Madrasah' : 'Sekolah'}):
SILABUS ACUAN: ${silabusRingkas}

KETENTUAN WAJIB (RINGKAS-PADAT):
1. programKerjaList: 6 program kerja mencakup Jangka Pendek (Mingguan), Jangka Menengah (Bulanan / Semester), dan Jangka Panjang (Tahunan / Prestasi).
2. matriksJadwalTahunan: 8 baris kegiatan utama dari Juli s.d. Juni (Semester Ganjil Jul–Des & Genap Jan–Jun) dengan bulanAktif boolean akurat.
3. inventarisSarpras: 5 item alat/bahan pendukung kegiatan.
4. rencanaAnggaranBiaya: 5 baris RAB realistis (Operasional Latihan, Konsumsi & Lomba, Pengadaan Alat, Honor Pelatih / Narasumber) dengan hargaSatuan dan jumlahBiaya = perkalian volume yang logis (dalam integer Rupiah).
5. sistemEvaluasiDeskripsi & rubrikPenilaianRapor: TEPAT 3 baris predikat ("Sangat Baik", "Baik", "Cukup") lengkap dengan contohDeskripsiRapor.
6. penutupDanLampiran: kesimpulan, saran (3 poin), tataTertibAnggota (5 poin), formatJurnalPembinaContoh (2 baris contoh), panduanDokumentasiKegiatan (3 poin).`;

  return generateStructuredJSON<EkstrakurikulerStage2Result>(
    systemInstruction,
    prompt,
    ekstrakurikulerStage2Schema
  );
}
