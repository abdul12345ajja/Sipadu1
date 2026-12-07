import test from 'node:test';
import assert from 'node:assert/strict';
import {
  balanceActiveSemesterAtpJP,
  buildAnalisisButirFromSiswaAndKKTP,
  buildDefaultKktpDetailRows,
  buildJurnalMengajarFromPromes,
  buildNormalizedFullCalendarPromes,
  buildPresensiFromDaftarSiswa,
  calculateNilaiRapor,
  calculatePromesRowDistributionSum,
  calculateProtaTotals,
  determineKKTPPredicate,
  enforcePromesEffectiveWeeks,
  formatKepalaSekolahDisplay,
  formatNipLine,
  formatTanggalIndonesia,
  formatTempatTanggal,
  generateStudentTemplateCsv,
  getActiveSemesterAtp,
  getBulanBySemester,
  getDefaultMenitPerJP,
  getModulAjarList,
  INITIAL_EKSTRAKURIKULER_INPUT,
  INITIAL_KOKURIKULER_INPUT,
  mergeDaftarSiswaIntoRekap,
  parseStudentCsv,
  resolveFaseDanKelas,
  SAMPLE_EKSTRAKURIKULER_INPUT,
  SAMPLE_KOKURIKULER_INPUT,
  SAMPLE_TEACHER_INPUT,
  validateEkstrakurikulerInput,
  validateKokurikulerInput,
  validateTeacherInput,
} from './curriculum';

test('resolveFaseDanKelas adapts automatically when jenjang changes', () => {
  assert.deepEqual(resolveFaseDanKelas('SD'), { fase: 'Fase A', kelas: 'Kelas 1' });
  assert.deepEqual(resolveFaseDanKelas('SD', 'Fase C', 'Kelas 6'), {
    fase: 'Fase C',
    kelas: 'Kelas 6',
  });
  assert.deepEqual(resolveFaseDanKelas('SMP', 'Fase A', 'Kelas 1'), {
    fase: 'Fase D',
    kelas: 'Kelas 7',
  });
  assert.deepEqual(resolveFaseDanKelas('SMA', 'Fase F', 'Kelas 12'), {
    fase: 'Fase F',
    kelas: 'Kelas 12',
  });
});

test('getBulanBySemester returns exact 6 Indonesian academic months', () => {
  assert.deepEqual(getBulanBySemester('Ganjil'), [
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ]);
  assert.deepEqual(getBulanBySemester('Genap'), [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
  ]);
});

test('getDefaultMenitPerJP matches Kemendikdasmen and Madrasah standards', () => {
  assert.equal(getDefaultMenitPerJP('PAUD'), 30);
  assert.equal(getDefaultMenitPerJP('SD'), 35);
  assert.equal(getDefaultMenitPerJP('MI'), 35);
  assert.equal(getDefaultMenitPerJP('SMP'), 40);
  assert.equal(getDefaultMenitPerJP('MTs'), 40);
  assert.equal(getDefaultMenitPerJP('SMA'), 45);
  assert.equal(getDefaultMenitPerJP('MA'), 45);
  assert.equal(getDefaultMenitPerJP('SMK'), 45);
  assert.deepEqual(resolveFaseDanKelas('MTs'), { fase: 'Fase D', kelas: 'Kelas 7' });
  assert.deepEqual(resolveFaseDanKelas('MA', 'Fase F', 'Kelas 12'), {
    fase: 'Fase F',
    kelas: 'Kelas 12',
  });
});

test('validateTeacherInput works without CP/TP inputs and checks core required fields', () => {
  const emptyCheck = validateTeacherInput({
    ...SAMPLE_TEACHER_INPUT,
    namaGuru: '',
    mataPelajaran: '',
  });
  assert.equal(emptyCheck.valid, false);
  assert.ok(emptyCheck.errors.namaGuru);
  assert.ok(emptyCheck.errors.mataPelajaran);

  const validCheck = validateTeacherInput({
    ...SAMPLE_TEACHER_INPUT,
    cpUtama: '',
    tpOpsional: '',
  });
  assert.equal(validCheck.valid, true);
  assert.deepEqual(validCheck.errors, {});
});

test('calculateProtaTotals sums Ganjil, Genap, and Tahunan JP accurately', () => {
  const totals = calculateProtaTotals([
    {
      semester: 'Ganjil',
      no: 1,
      kodeTP: 'TP.10.1',
      tujuanPembelajaran: 'A',
      materiPokok: 'M1',
      alokasiJP: 12,
      keterangan: '-',
    },
    {
      semester: 'Ganjil',
      no: 2,
      kodeTP: 'TP.10.2',
      tujuanPembelajaran: 'B',
      materiPokok: 'M2',
      alokasiJP: 24,
      keterangan: '-',
    },
    {
      semester: 'Genap',
      no: 3,
      kodeTP: 'TP.10.3',
      tujuanPembelajaran: 'C',
      materiPokok: 'M3',
      alokasiJP: 36,
      keterangan: '-',
    },
  ]);

  assert.deepEqual(totals, { ganjil: 36, genap: 36, tahunan: 72 });
});

test('calculatePromesRowDistributionSum aggregates weekly JP across months', () => {
  const total = calculatePromesRowDistributionSum({
    kodeTP: 'TP.10.1',
    tpDanMateri: 'Keanekaragaman Hayati',
    alokasiJP: 12,
    distribusiBulan: [
      { bulan: 'Juli', minggu1: 0, minggu2: 3, minggu3: 3, minggu4: 3, minggu5: 0 },
      { bulan: 'Agustus', minggu1: 3, minggu2: 0, minggu3: 0, minggu4: 0, minggu5: 0 },
    ],
  });
  assert.equal(total, 12);
});

test('calculateNilaiRapor and determineKKTPPredicate compute weighted grades correctly', () => {
  const nilai = calculateNilaiRapor({ 'TP.10.1': 80, 'TP.10.2': 90 }, 85, 85);
  assert.equal(nilai, 85);
  assert.equal(determineKKTPPredicate(92, 75), 'Sangat Berkembang (A)');
  assert.equal(determineKKTPPredicate(85, 75), 'Tuntas / Berkembang Sesuai Harapan (B)');
  assert.equal(determineKKTPPredicate(68, 75), 'Cukup / Perlu Pendampingan (C)');
  assert.equal(determineKKTPPredicate(50, 75), 'Perlu Bimbingan Khusus (D)');
});

test('formatNipLine, formatKepalaSekolahDisplay, and formatTempatTanggal format signatures cleanly', () => {
  assert.equal(formatNipLine('19800412 200604 2 015'), 'NIP. 19800412 200604 2 015');
  assert.equal(formatNipLine('  '), 'NIP. ........................................');
  assert.equal(formatNipLine(undefined), 'NIP. ........................................');
  assert.equal(formatKepalaSekolahDisplay('Dr. H. Ahmad Fauzi, M.Pd.'), 'Dr. H. Ahmad Fauzi, M.Pd.');
  assert.equal(formatKepalaSekolahDisplay(''), '........................................');
  assert.equal(formatTanggalIndonesia('2026-12-02'), '2 Desember 2026');
  assert.equal(formatTempatTanggal('Bandung', '2026-12-02'), 'Bandung, 2 Desember 2026');
  assert.equal(formatTempatTanggal('', ''), '...................., .................... 2026');
});

test('generateStudentTemplateCsv and parseStudentCsv parse comma and semicolon CSVs safely', () => {
  const template = generateStudentTemplateCsv();
  const parsedTemplate = parseStudentCsv('\uFEFF' + template);
  assert.equal(parsedTemplate.warnings.length, 0);
  assert.equal(parsedTemplate.students.length, 5);
  assert.equal(parsedTemplate.students[0].namaSiswa, 'Ahmad Fauzan Pratama');
  assert.equal(parsedTemplate.students[0].nisn, '0081234501');
  assert.equal(parsedTemplate.students[0].jenisKelamin, 'L');

  const semicolonCsv = 'No;NISN;Nama Siswa;Jenis Kelamin\n1;0091;=Budi Santoso;L\n2;0092;"Siti, S.Pd";P';
  const parsedSemi = parseStudentCsv(semicolonCsv);
  assert.equal(parsedSemi.students.length, 2);
  assert.equal(parsedSemi.students[0].namaSiswa, 'Budi Santoso');
  assert.equal(parsedSemi.students[1].namaSiswa, 'Siti, S.Pd');
});

test('mergeDaftarSiswaIntoRekap populates Tab 8 rekap rows for custom student roster', () => {
  const merged = mergeDaftarSiswaIntoRekap(
    [
      {
        no: 1,
        namaSiswa: 'Contoh AI',
        nilaiFormatifPerTP: { 'TP.10.1': 84, 'TP.10.2': 86 },
        sumatifLingkupMateri: 85,
        sumatifAkhirSemester: 88,
        nilaiRapor: 86,
        predikatKKTP: 'Tuntas / Berkembang Sesuai Harapan (B)',
      },
    ],
    [
      { no: 1, nisn: '1001', namaSiswa: 'Rina Marlina', jenisKelamin: 'P' },
      { no: 2, nisn: '1002', namaSiswa: 'Taufik Hidayat', jenisKelamin: 'L' },
    ],
    ['TP.10.1', 'TP.10.2'],
    75
  );
  assert.equal(merged.length, 2);
  assert.equal(merged[0].namaSiswa, 'Rina Marlina');
  assert.equal(merged[0].nisn, '1001');
  assert.equal(merged[1].namaSiswa, 'Taufik Hidayat');
  assert.equal(merged[1].jenisKelamin, 'L');
});

test('getActiveSemesterAtp filters full-year ATP to active semester with safe fallback', () => {
  const fullYearAtp = [
    {
      kodeTP: 'TP.1.1',
      rumusanTP: 'Ganjil 1',
      iktp: ['A'],
      lingkupMateri: 'M1',
      alokasiJP: 18,
      semester: 'Ganjil' as const,
    },
    {
      kodeTP: 'TP.2.1',
      rumusanTP: 'Genap 1',
      iktp: ['B'],
      lingkupMateri: 'M2',
      alokasiJP: 18,
      semester: 'Genap' as const,
    },
  ];
  assert.deepEqual(
    getActiveSemesterAtp({ atp: fullYearAtp }, 'Ganjil').map((t) => t.kodeTP),
    ['TP.1.1']
  );
  assert.deepEqual(
    getActiveSemesterAtp({ atp: fullYearAtp }, 'Genap').map((t) => t.kodeTP),
    ['TP.2.1']
  );
  assert.deepEqual(
    getActiveSemesterAtp({ atp: [fullYearAtp[0]] }, 'Genap').map((t) => t.kodeTP),
    ['TP.1.1']
  );
});

test('getModulAjarList supports both multi-modul and legacy single-modul outputs', () => {
  const dummyModul = {
    informasiUmum: {
      identitasModul: {
        penyusun: 'Guru',
        institusi: 'Sekolah',
        tahunPenyusunan: '2025/2026',
        jenjangSekolah: 'SMA',
        faseKelas: 'Fase E / Kelas 10',
        mataPelajaran: 'Biologi',
        alokasiWaktu: '6 JP',
      },
      kompetensiAwal: '-',
      saranaPrasarana: [],
      targetPesertaDidik: { reguler: '-', kesulitanBelajar: '-', pencapaianTinggi: '-' },
      modelPembelajaran: 'PBL',
    },
    komponenInti: {
      tujuanPembelajaran: [],
      pemahamanBermakna: '-',
      pertanyaanPemantik: [],
      persiapanPembelajaran: [],
      kegiatanPembelajaran: [],
      asesmen: { diagnostik: '-', formatif: '-', sumatif: '-', rubrik: [] },
      pengayaanDanRemedial: { pengayaan: '-', remedial: '-' },
      refleksi: { refleksiSiswa: [], refleksiGuru: [] },
    },
    lampiran: { ringkasanLKPD: '-', bahanBacaanRingkas: '-', glosarium: [], daftarPustaka: [] },
  };
  assert.equal(getModulAjarList({ modulAjar: dummyModul }).length, 1);
  assert.equal(
    getModulAjarList({ modulAjar: dummyModul, modulAjarList: [dummyModul, dummyModul] }).length,
    2
  );
});

test('enforcePromesEffectiveWeeks clears blocked holiday/exam weeks and preserves total JP', () => {
  const bulanList = getBulanBySemester('Ganjil');
  const enforced = enforcePromesEffectiveWeeks(
    [
      {
        kodeTP: 'TP.1.1',
        tpDanMateri: 'Materi 1',
        alokasiJP: 12,
        distribusiBulan: [
          { bulan: 'September', minggu1: 4, minggu2: 4, minggu3: 4, minggu4: 0, minggu5: 0 },
        ],
      },
    ],
    bulanList,
    [{ bulan: 'September', mingguKe: 3, kodeLabel: 'STS', keterangan: 'Sumatif Tengah Semester' }]
  );
  const sep = enforced[0].distribusiBulan.find((d) => d.bulan === 'September');
  assert.equal(sep?.minggu3, 0);
  assert.equal(calculatePromesRowDistributionSum(enforced[0]), 12);
});

test('balanceActiveSemesterAtpJP dan buildNormalizedFullCalendarPromes mengisi seluruh 30 kolom minggu tanpa kosong dan jumlah JP presisi', () => {
  const rawAtp = [
    {
      kodeTP: 'TP.7.1',
      rumusanTP: 'Memahami taharah',
      iktp: ['A'],
      lingkupMateri: 'Taharah',
      alokasiJP: 10,
      semester: 'Genap' as const,
    },
    {
      kodeTP: 'TP.7.2',
      rumusanTP: 'Mempraktikkan salat berjamaah',
      iktp: ['B'],
      lingkupMateri: 'Salat Berjamaah',
      alokasiJP: 14,
      semester: 'Genap' as const,
    },
    {
      kodeTP: 'TP.7.3',
      rumusanTP: 'Memahami puasa wajib dan sunnah',
      iktp: ['C'],
      lingkupMateri: 'Puasa',
      alokasiJP: 18,
      semester: 'Genap' as const,
    },
    {
      kodeTP: 'TP.7.4',
      rumusanTP: 'Memahami zakat fitrah dan mal',
      iktp: ['D'],
      lingkupMateri: 'Zakat',
      alokasiJP: 12,
      semester: 'Genap' as const,
    },
  ];
  const balanced = balanceActiveSemesterAtpJP(rawAtp, [], 'Genap', 72);
  const sumBalanced = balanced.atp.reduce((acc, r) => acc + r.alokasiJP, 0);
  assert.equal(sumBalanced, 72);

  const promes = buildNormalizedFullCalendarPromes(balanced.atp, 'Genap', 72);
  assert.equal(promes.bulanList.length, 6);
  assert.equal(promes.perhitunganMinggu.totalJPEfektif, 72);
  assert.equal(
    promes.perhitunganMinggu.mingguEfektif + promes.perhitunganMinggu.mingguTidakEfektif,
    30
  );

  const totalDistributed = promes.rows.reduce(
    (acc, row) => acc + calculatePromesRowDistributionSum(row),
    0
  );
  assert.equal(totalDistributed, 72);

  // Every TP row has uhMinggu marker
  for (const row of promes.rows) {
    assert.ok(row.uhMinggu?.bulan);
    assert.ok(row.uhMinggu?.mingguKe);
  }

  // Every single one of the 30 columns (6 bulan x 5 minggu) is either blocked or carries > 0 JP
  const blockedSet = new Set(
    (promes.mingguTerblokir ?? []).map((b) => `${b.bulan}::${b.mingguKe}`)
  );
  const weekKeys = ['minggu1', 'minggu2', 'minggu3', 'minggu4', 'minggu5'] as const;
  for (const bulan of promes.bulanList) {
    weekKeys.forEach((wkKey, idx) => {
      const key = `${bulan}::${idx + 1}`;
      const colTotalJP = promes.rows.reduce((sum, r) => {
        const d = r.distribusiBulan.find((m) => m.bulan === bulan);
        return sum + (d ? d[wkKey] : 0);
      }, 0);
      assert.equal(
        blockedSet.has(key) || colTotalJP > 0,
        true,
        `Kolom ${key} tidak boleh kosong!`
      );
    });
  }

  // Semester Genap includes Libur Puasa, Libur Raya, UTS, UAS, Rapor, Libur Smt
  const labels = new Set((promes.mingguTerblokir ?? []).map((b) => b.kodeLabel));
  assert.equal(labels.has('Libur Puasa'), true);
  assert.equal(labels.has('Libur Raya'), true);
  assert.equal(labels.has('UTS'), true);
  assert.equal(labels.has('UAS'), true);
  assert.equal(labels.has('Rapor'), true);
  assert.equal(labels.has('Libur Smt'), true);
});

test('Mode 1 Tabs 10-13 deterministic sync helpers build KKTP, Jurnal Mengajar, Presensi, and Analisis', () => {
  const sampleAtp = [
    {
      kodeTP: 'TP.1',
      rumusanTP: 'Menganalisis keanekaragaman hayati',
      iktp: ['Mengidentifikasi tingkat keanekaragaman'],
      lingkupMateri: 'Keanekaragaman Hayati',
      alokasiJP: 18,
      semester: 'Ganjil' as const,
    },
    {
      kodeTP: 'TP.2',
      rumusanTP: 'Menganalisis interaksi ekosistem',
      iktp: ['Menjelaskan jaring-jaring makanan'],
      lingkupMateri: 'Ekosistem',
      alokasiJP: 18,
      semester: 'Ganjil' as const,
    },
  ];
  const promes = buildNormalizedFullCalendarPromes(sampleAtp, 'Ganjil', 36);

  const kktpRows = buildDefaultKktpDetailRows(sampleAtp);
  assert.equal(kktpRows.length, 2);
  assert.ok(kktpRows[0].interval0_60.length > 0);
  assert.ok(kktpRows[0].interval89_100.length > 0);

  const jurnalRows = buildJurnalMengajarFromPromes({ atp: sampleAtp, promes }, 'Ganjil', [
    {
      kodeTP: 'TP.1',
      ringkasanKegiatan: 'Diskusi eksplorasi keanekaragaman tingkat gen dan jenis.',
      catatanRefleksiKelas: 'Siswa antusias.',
    },
  ]);
  assert.ok(jurnalRows.length >= 2);
  assert.equal(jurnalRows[0].pertemuanKe, 1);

  const presensiRows = buildPresensiFromDaftarSiswa(SAMPLE_TEACHER_INPUT.daftarSiswa, [], 14);
  assert.equal(presensiRows.length, SAMPLE_TEACHER_INPUT.daftarSiswa!.length);
  assert.equal(
    presensiRows[0].hadirCount +
      presensiRows[0].sakitCount +
      presensiRows[0].izinCount +
      presensiRows[0].alpaCount,
    14
  );

  const analisis = buildAnalisisButirFromSiswaAndKKTP(SAMPLE_TEACHER_INPUT.daftarSiswa, [], 10, 76);
  assert.equal(analisis.rekapSiswa.length, SAMPLE_TEACHER_INPUT.daftarSiswa!.length);
  assert.ok(analisis.ketuntasanKlasikalPersen >= 0 && analisis.ketuntasanKlasikalPersen <= 100);
});

test('validateKokurikulerInput and validateEkstrakurikulerInput enforce required fields cleanly', () => {
  const emptyKoku = validateKokurikulerInput(INITIAL_KOKURIKULER_INPUT);
  assert.equal(emptyKoku.valid, false);
  assert.ok(emptyKoku.errors.namaKoordinator);
  assert.ok(emptyKoku.errors.topikProjek);

  const validKoku = validateKokurikulerInput(SAMPLE_KOKURIKULER_INPUT);
  assert.equal(validKoku.valid, true);

  const emptyEkstra = validateEkstrakurikulerInput(INITIAL_EKSTRAKURIKULER_INPUT);
  assert.equal(emptyEkstra.valid, false);
  assert.ok(emptyEkstra.errors.namaPembina);
  assert.ok(emptyEkstra.errors.namaWakaKesiswaan);

  const validEkstra = validateEkstrakurikulerInput(SAMPLE_EKSTRAKURIKULER_INPUT);
  assert.equal(validEkstra.valid, true);
});



