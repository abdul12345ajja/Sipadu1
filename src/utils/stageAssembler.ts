import type {
  BankSoalData,
  KisiKisiRow,
  LKPDData,
  LKPDSection,
  MateriBab,
  ModulAjarData,
  RaporPendidikanData,
  RekapSiswaRow,
  RubrikDiskusiRow,
  SoalIsianSingkat,
  SoalPG,
  SoalUraian,
  Stage1Output,
  Stage2Output,
  Stage3Output,
  TeacherInput,
} from '../types/perangkatAjar.ts';
import {
  calculateNilaiRapor,
  determineKKTPPredicate,
  getActiveSemesterAtp,
  mergeDaftarSiswaIntoRekap,
} from './curriculum.ts';
import { resolveKepka046SubjectProfile } from './kepka046.ts';

export interface UnitPackageResult {
  unitIndex: number;
  kodeTP: string;
  modulAjar: ModulAjarData;
  babMateri: MateriBab;
  glosariumBab: { istilah: string; definisi: string }[];
  daftarPustakaBab: string[];
  lkpdSection: LKPDSection;
}

export interface UnitMateriLkpdResult {
  babMateri: MateriBab;
  glosariumBab: { istilah: string; definisi: string }[];
  daftarPustakaBab: string[];
  lkpdSection: LKPDSection;
}

export type UnitMateriLkpdCoreResult = UnitMateriLkpdResult;

export type UnitEvaluasiMandiriResult = NonNullable<LKPDSection['evaluasiMandiri']>;

export interface Stage3MetaResult {
  materiAjarMeta: {
    judulBahanAjar: string;
    pengantarGuruDanSiswa: string;
    petaKonsepTeks: string[];
  };
  lkpdMeta: {
    identitasKelompokTemplate: LKPDData['identitasKelompokTemplate'];
    rubrikDiskusiKelompok: RubrikDiskusiRow[];
  };
}

export interface Stage3BankSoalPgResult {
  judulEvaluasi: string;
  petunjukUmum: string;
  kisiKisiPG: KisiKisiRow[];
  soalPilihanGanda: SoalPG[];
}

export interface Stage3IsianUraianResult {
  kisiKisiIsianUraian: KisiKisiRow[];
  soalIsianSingkat: SoalIsianSingkat[];
  soalUraian: SoalUraian[];
  pedomanPenskoranAkhir: BankSoalData['pedomanPenskoranAkhir'];
}

export interface Stage3RaporRefleksiResult {
  penilaianRapor: {
    kktpInfo: Stage3Output['penilaianRapor']['kktpInfo'];
    contohRekapSiswa: {
      no: number;
      namaSiswa: string;
      nilaiFormatifList: { kodeTP: string; nilai: number }[];
      sumatifLingkupMateri: number;
      sumatifAkhirSemester: number;
    }[];
    bankDeskripsiRapor: Stage3Output['penilaianRapor']['bankDeskripsiRapor'];
  };
  raporPendidikan: RaporPendidikanData;
}

export function assembleStage2AndStage3(params: {
  input: TeacherInput;
  stage1: Stage1Output;
  unitResults: UnitPackageResult[];
  metaRes: Stage3MetaResult;
  bankPgRes: Stage3BankSoalPgResult;
  bankIsianUraianRes: Stage3IsianUraianResult;
  raporRes: Stage3RaporRefleksiResult;
}): { stage2: Stage2Output; stage3: Stage3Output } {
  const { input, stage1, unitResults, metaRes, bankPgRes, bankIsianUraianRes, raporRes } = params;
  const kepkaProfile = resolveKepka046SubjectProfile(input.mataPelajaran, input.jenjang, input.fase);
  const orderedUnits = [...unitResults].sort((a, b) => a.unitIndex - b.unitIndex);
  const activeSemesterAtp = getActiveSemesterAtp(stage1, input.semester);

  const glosariumMap = new Map<string, { istilah: string; definisi: string }>();
  const pustakaSet = new Set<string>();
  pustakaSet.add(kepkaProfile.rujukanRegulasi);
  orderedUnits.forEach((u) => {
    (u.glosariumBab ?? []).forEach((g) => {
      const key = (g.istilah || '').trim().toLowerCase();
      if (key && !glosariumMap.has(key)) {
        glosariumMap.set(key, g);
      }
    });
    (u.daftarPustakaBab ?? []).forEach((p) => {
      if ((p || '').trim()) pustakaSet.add(p.trim());
    });
  });

  const modulAjarList = orderedUnits.map((u) => u.modulAjar);
  const babMateri = orderedUnits.map((u) => u.babMateri);
  const lembarKerjaList = orderedUnits.map((u) => u.lkpdSection);

  const stage2: Stage2Output = {
    modulAjar: modulAjarList[0],
    modulAjarList,
    materiAjar: {
      judulBahanAjar:
        metaRes.materiAjarMeta?.judulBahanAjar ||
        `Bahan Ajar ${input.mataPelajaran} ${input.kelas} Semester ${input.semester}`,
      pengantarGuruDanSiswa: metaRes.materiAjarMeta?.pengantarGuruDanSiswa ?? '',
      petaKonsepTeks: metaRes.materiAjarMeta?.petaKonsepTeks ?? [],
      babMateri,
      glosarium: Array.from(glosariumMap.values()),
      daftarPustaka: Array.from(pustakaSet),
    },
  };

  const combinedKisiKisi: KisiKisiRow[] = [
    ...(bankPgRes.kisiKisiPG ?? []),
    ...(bankIsianUraianRes.kisiKisiIsianUraian ?? []),
  ].map((row, idx) => ({
    ...row,
    no: idx + 1,
  }));

  const normalizedPG = (bankPgRes.soalPilihanGanda ?? []).map((s, idx) => ({ ...s, no: idx + 1 }));
  const normalizedIsian = (bankIsianUraianRes.soalIsianSingkat ?? []).map((s, idx) => ({
    ...s,
    no: idx + 1,
  }));
  const normalizedUraian = (bankIsianUraianRes.soalUraian ?? []).map((s, idx) => ({
    ...s,
    no: idx + 1,
  }));

  const kodeTPHeaders = activeSemesterAtp.map((tp) => tp.kodeTP);
  const batasTuntas = raporRes.penilaianRapor?.kktpInfo?.batasTuntasMinimal || 75;

  const baseRekapSiswa: RekapSiswaRow[] = (raporRes.penilaianRapor?.contohRekapSiswa ?? []).map(
    (row) => {
      const nilaiFormatifPerTP: Record<string, number> = {};
      for (const kode of kodeTPHeaders) {
        const found = (row.nilaiFormatifList ?? []).find((x) => x.kodeTP === kode);
        nilaiFormatifPerTP[kode] = found ? found.nilai : row.sumatifLingkupMateri;
      }
      const nilaiRapor = calculateNilaiRapor(
        nilaiFormatifPerTP,
        row.sumatifLingkupMateri,
        row.sumatifAkhirSemester
      );
      const predikatKKTP = determineKKTPPredicate(nilaiRapor, batasTuntas);

      return {
        no: row.no,
        namaSiswa: row.namaSiswa,
        nilaiFormatifPerTP,
        sumatifLingkupMateri: row.sumatifLingkupMateri,
        sumatifAkhirSemester: row.sumatifAkhirSemester,
        nilaiRapor,
        predikatKKTP,
      };
    }
  );

  const contohRekapSiswa = mergeDaftarSiswaIntoRekap(
    baseRekapSiswa,
    input.daftarSiswa,
    kodeTPHeaders,
    batasTuntas
  );

  const descByKode = new Map(
    (raporRes.penilaianRapor?.bankDeskripsiRapor ?? []).map((d) => [d.kodeTP.trim(), d])
  );
  const completeBankDeskripsi = activeSemesterAtp.map((tp) => {
    const existing = descByKode.get(tp.kodeTP.trim());
    if (existing) return existing;
    return {
      kodeTP: tp.kodeTP,
      rumusanTP: tp.rumusanTP,
      deskripsiCapaianTertinggi: `Menunjukkan penguasaan yang sangat baik dalam ${tp.lingkupMateri.toLowerCase()} dan mampu mengaplikasikan pemahaman secara mandiri.`,
      deskripsiPerluBimbingan: `Perlu pendampingan dan bimbingan lebih lanjut dalam memahami konsep inti serta penerapan ${tp.lingkupMateri.toLowerCase()}.`,
    };
  });

  const stage3: Stage3Output = {
    lkpd: {
      identitasKelompokTemplate: metaRes.lkpdMeta?.identitasKelompokTemplate ?? {
        namaKelompok: 'Kelompok ......',
        anggota: ['Siswa 1', 'Siswa 2', 'Siswa 3', 'Siswa 4'],
        kelas: input.kelas,
        tanggal: '',
      },
      lembarKerjaList,
      rubrikDiskusiKelompok: metaRes.lkpdMeta?.rubrikDiskusiKelompok ?? [],
      evaluasiMandiri: lembarKerjaList[0]?.evaluasiMandiri,
    },
    bankSoal: {
      judulEvaluasi: bankPgRes.judulEvaluasi,
      petunjukUmum: bankPgRes.petunjukUmum,
      kisiKisi: combinedKisiKisi,
      soalPilihanGanda: normalizedPG,
      soalIsianSingkat: normalizedIsian,
      soalUraian: normalizedUraian,
      pedomanPenskoranAkhir: bankIsianUraianRes.pedomanPenskoranAkhir,
    },
    penilaianRapor: {
      kktpInfo: raporRes.penilaianRapor.kktpInfo,
      kodeTPHeaders,
      contohRekapSiswa,
      bankDeskripsiRapor: completeBankDeskripsi,
    },
    raporPendidikan: raporRes.raporPendidikan,
  };

  return { stage2, stage3 };
}
