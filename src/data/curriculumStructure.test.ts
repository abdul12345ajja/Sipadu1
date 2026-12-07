import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProportionalExamQuestions,
  buildSemesterBabSet,
  buildSyncedPromesRows,
  getActiveSemesterRichBabs,
  getCurriculumBabCatalog,
} from './curriculumCatalog.ts';
import {
  EFFECTIVE_WEEKS_PER_SEMESTER,
  EFFECTIVE_WEEKS_PER_YEAR,
  resolveCurriculumAllocation,
} from './curriculumStructure.ts';
import { buildEkstrakurikulerOutput, buildKokurikulerOutput } from './kokurikulerEkskulBuilder.ts';
import {
  INITIAL_EKSTRAKURIKULER_INPUT,
  INITIAL_KOKURIKULER_INPUT,
  validateEkstrakurikulerInput,
} from '../utils/curriculum.ts';
import {
  getGuruKelasSubjectsForClass,
  SEMESTER_DROPDOWN_OPTIONS,
  supportsWakasek,
  TAHUN_PELAJARAN_OPTIONS,
} from '../utils/schoolGovernance.ts';
import { DEFAULT_PROTA_GANJIL, DEFAULT_PROTA_GENAP } from '../utils/schoolStorage.ts';

test('resolveCurriculumAllocation enforces official Kemendikdasmen & Kemenag JP/minggu rules', () => {
  const sdIndo1 = resolveCurriculumAllocation('SD', 'Fase A', 'Kelas 1', 'Bahasa Indonesia');
  assert.equal(sdIndo1.jpPerMinggu, 6);
  assert.equal(sdIndo1.semesterJp, 6 * EFFECTIVE_WEEKS_PER_SEMESTER);
  assert.equal(sdIndo1.annualJp, 6 * EFFECTIVE_WEEKS_PER_YEAR);

  const sdMtk4 = resolveCurriculumAllocation('SD', 'Fase B', 'Kelas 4', 'Matematika');
  assert.equal(sdMtk4.jpPerMinggu, 5);
  assert.equal(sdMtk4.semesterJp, 90);
  assert.equal(sdMtk4.annualJp, 180);

  const miFikih = resolveCurriculumAllocation('MI', 'Fase B', 'Kelas 3', 'Fikih');
  assert.equal(miFikih.jpPerMinggu, 2);
  assert.match(miFikih.regulationRef, /KMA/i);

  const smpIpa = resolveCurriculumAllocation('SMP', 'Fase D', 'Kelas 8', 'Ilmu Pengetahuan Alam (IPA)');
  assert.equal(smpIpa.jpPerMinggu, 4);
  assert.equal(smpIpa.annualJp, 144);

  const smaBio = resolveCurriculumAllocation('SMA', 'Fase F', 'Kelas 11', 'Biologi');
  assert.equal(smaBio.jpPerMinggu, 5);

  const smkKejuruan = resolveCurriculumAllocation('SMK', 'Fase F', 'Kelas 11', 'Konsentrasi Keahlian');
  assert.equal(smkKejuruan.jpPerMinggu, 18);
});

test('DEFAULT_PROTA_GANJIL and DEFAULT_PROTA_GENAP sum to exact 18 effective weeks each (36/year)', () => {
  const ganjilEff = DEFAULT_PROTA_GANJIL.reduce(
    (sum, m) => sum + (m.jumlahMinggu - m.mingguTidakEfektif),
    0
  );
  const genapEff = DEFAULT_PROTA_GENAP.reduce(
    (sum, m) => sum + (m.jumlahMinggu - m.mingguTidakEfektif),
    0
  );
  assert.equal(ganjilEff, 18);
  assert.equal(genapEff, 18);
  assert.equal(ganjilEff + genapEff, 36);
});

test('getCurriculumBabCatalog and buildSyncedPromesRows maintain 100% Prota-Promes parity', () => {
  const alloc = resolveCurriculumAllocation('SD', 'Fase B', 'Kelas 4', 'Matematika');
  const fullCatalog = getCurriculumBabCatalog('SD', 'Fase B', 'Kelas 4', 'Matematika');
  assert.ok(fullCatalog.length >= 8);

  const ganjilBabs = getActiveSemesterRichBabs('SD', 'Fase B', 'Kelas 4', 'Matematika', 'Ganjil');
  const genapBabs = getActiveSemesterRichBabs('SD', 'Fase B', 'Kelas 4', 'Matematika', 'Genap');
  assert.ok(ganjilBabs.length >= 4);
  assert.ok(genapBabs.length >= 4);

  ganjilBabs.forEach((b) => {
    assert.ok(b.bahanBacaan.uraianMendalam.length >= 3);
    assert.ok(b.bahanBacaan.glosarium.length >= 2);
    assert.ok(b.pertemuanList.length >= 1);
  });

  const promesRows = buildSyncedPromesRows(ganjilBabs, DEFAULT_PROTA_GANJIL, alloc.jpPerMinggu);
  assert.equal(promesRows.length, ganjilBabs.length);

  const totalPromesJp = promesRows.reduce((s, r) => s + r.jpNumber, 0);
  assert.equal(totalPromesJp, alloc.jpPerMinggu * 18);

  promesRows.forEach((row) => {
    const activeSlots = row.cells.filter((c) => c === 'JP').length;
    assert.ok(activeSlots >= 1);
  });
});

test('buildProportionalExamQuestions covers every active Bab proportionally with PG & Uraian', () => {
  const activeBabs = getActiveSemesterRichBabs('SMP', 'Fase D', 'Kelas 7', 'Bahasa Indonesia', 'Ganjil');
  const questions = buildProportionalExamQuestions(activeBabs, 'Bahasa Indonesia', 'Kelas 7');

  const pgCount = questions.filter((q) => q.bentukSoal === 'Pilihan Ganda').length;
  const uraianCount = questions.filter((q) => q.bentukSoal === 'Uraian').length;
  assert.equal(pgCount, activeBabs.length * 2);
  assert.equal(uraianCount, activeBabs.length);

  activeBabs.forEach((b) => {
    const matched = questions.filter((q) => q.babTp.startsWith(b.babLabel));
    assert.equal(matched.length, 3);
  });
});

test('Guru Kelas SD/MI opens all 5 class subjects automatically and excludes specialist subjects', () => {
  const k1 = getGuruKelasSubjectsForClass('SD', 'Kelas 1');
  assert.equal(k1.length, 5);
  assert.ok(k1.includes('Pendidikan Pancasila'));
  assert.ok(k1.includes('Bahasa Indonesia'));
  assert.ok(k1.includes('Matematika'));
  assert.ok(k1.some((s) => s.includes('IPAS')));
  assert.ok(k1.includes('Seni Budaya'));
  assert.ok(!k1.some((s) => s.includes('Agama') || s.includes('PJOK') || s.includes('Inggris')));

  const k4 = getGuruKelasSubjectsForClass('MI', 'Kelas 4');
  assert.equal(k4.length, 5);
  assert.ok(k4.some((s) => s.includes('IPAS')));
  assert.ok(!k4.some((s) => s.includes('Fikih') || s.includes('PJOK') || s.includes('Inggris')));

  assert.deepEqual([...TAHUN_PELAJARAN_OPTIONS], [
    '2024/2025',
    '2025/2026',
    '2026/2027',
    '2027/2028',
    '2028/2029',
  ]);
  assert.equal(SEMESTER_DROPDOWN_OPTIONS.length, 2);
});

test('buildSemesterBabSet builds 10 distinct Bab units with full reading materials and exact JP parity', () => {
  const babs10 = buildSemesterBabSet('SD', 'Fase B', 'Kelas 4', 'IPAS', 'Ganjil', 10, 5, 90);
  assert.equal(babs10.length, 10);
  assert.equal(babs10.reduce((s, b) => s + b.jp, 0), 90);

  const uniqueCoreConcepts = new Set(babs10.map((b) => b.bahanBacaan.konsepInti));
  assert.equal(uniqueCoreConcepts.size, 10);
  babs10.forEach((b, idx) => {
    assert.equal(b.babLabel, `Bab ${idx + 1}`);
    assert.ok(b.bahanBacaan.uraianMendalam.length >= 3);
    assert.ok(b.pertemuanList.length >= 1);
  });

  const promesRows = buildSyncedPromesRows(babs10, DEFAULT_PROTA_GANJIL, 5);
  assert.equal(promesRows.length, 10);
  assert.equal(promesRows.reduce((s, r) => s + r.jpNumber, 0), 90);

  const qs = buildProportionalExamQuestions(babs10, 'IPAS', 'Kelas 4');
  assert.equal(qs.length, 30);
  assert.equal(qs.filter((q) => q.bentukSoal === 'Pilihan Ganda').length, 20);
  assert.equal(qs.filter((q) => q.bentukSoal === 'Uraian').length, 10);
});

test('Kokurikuler & Ekstrakurikuler builders and SD/MI Wakasek validation work accurately', () => {
  const kokuOutput = buildKokurikulerOutput({
    ...INITIAL_KOKURIKULER_INPUT,
    jenjang: 'MI',
    satuanPendidikan: 'MIN 1 Nusantara',
    namaKoordinator: 'Ahmad Yusuf, S.Pd.I',
    topikProjek: 'Madrasah Hijau & Zero Waste',
    mapelKolaborasi: 'Akidah Akhlak, IPAS, Bahasa Indonesia',
    totalJPProjek: 80,
  });
  assert.match(kokuOutput.informasiUmum.judulModulProjek, /P5RA/);
  const sumTahapJp = kokuOutput.komponenInti.alurKegiatanProjek.reduce((s, t) => s + t.alokasiJP, 0);
  assert.equal(sumTahapJp, 80);

  const sdEkskul = {
    ...INITIAL_EKSTRAKURIKULER_INPUT,
    jenjang: 'SD' as const,
    satuanPendidikan: 'SDN 1 Harapan',
    namaPembina: 'Siti Rahma, S.Pd.',
    namaWakaKesiswaan: '',
  };
  assert.equal(supportsWakasek('SD'), false);
  const sdValid = validateEkstrakurikulerInput(sdEkskul);
  assert.equal(sdValid.valid, true);

  const ekskulOutput = buildEkstrakurikulerOutput(sdEkskul);
  assert.equal(ekskulOutput.bab2StrukturDanMateri.silabusMateri.length, 5);
  assert.equal(ekskulOutput.bab3ProgramDanJadwal.matriksJadwalTahunan.length, 6);
  assert.doesNotMatch(ekskulOutput.halamanDepan.kataPengantar, /Wakasek Bidang Kesiswaan/);
});
