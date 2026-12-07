import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEEP_LEARNING_STAGES,
  DELAPAN_DIMENSI_PROFIL_LULUSAN,
  PENDIDIKAN_AGAMA_SUBJECTS,
  getDimensiProfilList,
  getFlatSubjectOptions,
  getSubjectOptionsByJenjangAndFase,
  resolveKepka046SubjectProfile,
} from './kepka046.ts';

test('DELAPAN_DIMENSI_PROFIL_LULUSAN berisi tepat 8 dimensi resmi Kepka 046/H/KR/2025', () => {
  assert.equal(DELAPAN_DIMENSI_PROFIL_LULUSAN.length, 8);
  assert.deepEqual([...DELAPAN_DIMENSI_PROFIL_LULUSAN], [
    'Keimanan dan Ketakwaan terhadap Tuhan YME',
    'Kewargaan',
    'Penalaran Kritis',
    'Kreativitas',
    'Kolaborasi',
    'Kemandirian',
    'Kesehatan',
    'Komunikasi',
  ]);
  assert.deepEqual([...DEEP_LEARNING_STAGES], ['Memahami', 'Mengaplikasi', 'Merefleksi']);
});

test('resolveKepka046SubjectProfile memetakan elemen PAI, Pancasila, Bahasa, Matematika, dan Informatika', () => {
  const pai = resolveKepka046SubjectProfile('Pendidikan Agama Islam', 'SMP', 'Fase D');
  assert.deepEqual(pai.elemenResmi, [
    'Al-Qur’an dan Hadis',
    'Akidah',
    'Akhlak',
    'Fikih',
    'Sejarah Peradaban Islam',
  ]);

  const ppkn = resolveKepka046SubjectProfile('Pendidikan Pancasila', 'SD', 'Fase B');
  assert.equal(ppkn.elemenResmi.includes('Bhinneka Tunggal Ika'), true);
  assert.equal(ppkn.elemenResmi.length, 4);

  const bindo = resolveKepka046SubjectProfile('Bahasa Indonesia', 'SMA', 'Fase E');
  assert.match(bindo.pendekatanKhusus, /Pedagogi Genre/i);

  const bing = resolveKepka046SubjectProfile('Bahasa Inggris', 'SMP', 'Fase D');
  assert.match(bing.pendekatanKhusus, /BKoF.*MoT.*JCoT.*ICoT/i);

  const mtkLanjut = resolveKepka046SubjectProfile('Matematika Tingkat Lanjut', 'SMA', 'Fase F');
  assert.equal(mtkLanjut.elemenResmi.includes('Kalkulus'), true);

  const info = resolveKepka046SubjectProfile('Informatika', 'SMA', 'Fase E');
  assert.deepEqual(info.elemenResmi, [
    'Berpikir Komputasional',
    'Literasi Digital',
    'Analisis Data',
    'Algoritma dan Pemrograman',
  ]);
});

test('resolveKepka046SubjectProfile mewajibkan integrasi Keterampilan Proses untuk IPA, IPAS, Fisika, Kimia, Biologi, dan IPS', () => {
  const subjects = [
    resolveKepka046SubjectProfile('IPAS', 'SD', 'Fase B'),
    resolveKepka046SubjectProfile('IPA Terpadu', 'SMP', 'Fase D'),
    resolveKepka046SubjectProfile('Fisika', 'SMA', 'Fase F'),
    resolveKepka046SubjectProfile('Kimia', 'SMA', 'Fase F'),
    resolveKepka046SubjectProfile('Biologi (IPA)', 'SMA', 'Fase E'),
    resolveKepka046SubjectProfile('IPS', 'SMP', 'Fase D'),
    resolveKepka046SubjectProfile('Ekonomi', 'SMA', 'Fase F'),
    resolveKepka046SubjectProfile('Sejarah', 'SMA', 'Fase F'),
  ];

  for (const profile of subjects) {
    assert.equal(profile.integrasiKeterampilanProses, true, `${profile.mapelResmi} harus integrasi Keterampilan Proses`);
    assert.equal(profile.elemenResmi.includes('Keterampilan Proses'), true);
  }
});

test('resolveKepka046SubjectProfile memetakan PJOK, Seni, dan PAUD Fase Fondasi', () => {
  const pjok = resolveKepka046SubjectProfile('PJOK', 'SD', 'Fase C');
  assert.equal(pjok.elemenResmi.includes('Terampil Bergerak'), true);

  const seni = resolveKepka046SubjectProfile('Seni Musik', 'SMP', 'Fase D');
  assert.equal(seni.elemenResmi.length, 5);

  const paud = resolveKepka046SubjectProfile('Tematik Anak Usia Dini', 'PAUD', 'Fase Fondasi');
  assert.equal(paud.elemenResmi.includes('Jati Diri'), true);
});

test('getDimensiProfilList mendukung data baru dimensiProfilLulusan maupun arsip lama profilPelajarPancasila', () => {
  assert.deepEqual(
    getDimensiProfilList({ dimensiProfilLulusan: ['Penalaran Kritis', 'Kolaborasi'] }),
    ['Penalaran Kritis', 'Kolaborasi']
  );
  assert.deepEqual(
    getDimensiProfilList({ profilPelajarPancasila: ['Bernalar Kritis'] }),
    ['Bernalar Kritis']
  );
  assert.deepEqual(getDimensiProfilList(undefined), []);
});

test('getSubjectOptionsByJenjangAndFase menghasilkan daftar mapel dinamis sesuai Kepka 046/H/KR/2025', () => {
  const paud = getFlatSubjectOptions('PAUD', 'Fase Fondasi');
  assert.equal(paud.length, 1);
  assert.match(paud[0], /Pembelajaran Intrakurikuler PAUD Terpadu/);

  const sdA = getFlatSubjectOptions('SD', 'Fase A');
  assert.equal(sdA.includes('Pendidikan Agama Islam dan Budi Pekerti'), true);
  assert.equal(sdA.includes('Ilmu Pengetahuan Alam dan Sosial (IPAS)'), false);
  assert.equal(sdA.includes('Bahasa Inggris'), false);

  const sdB = getFlatSubjectOptions('SD', 'Fase B');
  assert.equal(sdB.includes('Ilmu Pengetahuan Alam dan Sosial (IPAS)'), true);
  assert.equal(sdB.includes('Bahasa Inggris'), true);
  assert.equal(sdB.includes('Koding dan Kecerdasan Artifisial (Pilihan)'), true);

  const smp = getFlatSubjectOptions('SMP', 'Fase D');
  assert.equal(smp.includes('Ilmu Pengetahuan Alam (IPA)'), true);
  assert.equal(smp.includes('Prakarya (Budidaya / Kerajinan / Pengolahan / Rekayasa)'), true);

  const smaE = getFlatSubjectOptions('SMA', 'Fase E');
  assert.equal(smaE.includes('Ilmu Pengetahuan Alam (IPA Terpadu: Fisika, Kimia, Biologi)'), true);
  assert.equal(smaE.includes('Biologi'), false);

  const smaFGroups = getSubjectOptionsByJenjangAndFase('SMA', 'Fase F');
  assert.equal(smaFGroups.length, 2);
  assert.equal(smaFGroups[0].groupLabel, 'Kelompok Wajib');
  assert.equal(smaFGroups[1].groupLabel, 'Kelompok Pilihan');
  const smaF = getFlatSubjectOptions('SMA', 'Fase F');
  assert.equal(smaF.includes('Matematika Tingkat Lanjut'), true);
  assert.equal(smaF.includes('Bahasa Jepang'), true);

  const smkGroups = getSubjectOptionsByJenjangAndFase('SMK', 'Fase E');
  assert.equal(smkGroups.length, 2);
  assert.equal(smkGroups[0].groupLabel, 'Kelompok Umum');
  assert.equal(smkGroups[1].groupLabel, 'Kelompok Kejuruan');
  const smk = getFlatSubjectOptions('SMK', 'Fase E');
  assert.equal(smk.includes('Projek Ilmu Pengetahuan Alam dan Sosial (Projek IPAS)'), true);
  assert.equal(smk.includes('Konsentrasi Keahlian'), true);
});

test('resolveKepka046SubjectProfile akurat untuk IPA Terpadu, IPS Terpadu, Projek IPAS, Koding KA, Bahasa Arab, dan SKI', () => {
  const ipaTerpadu = resolveKepka046SubjectProfile(
    'Ilmu Pengetahuan Alam (IPA Terpadu: Fisika, Kimia, Biologi)',
    'SMA',
    'Fase E'
  );
  assert.deepEqual(ipaTerpadu.elemenResmi, ['Pemahaman IPA', 'Keterampilan Proses']);
  assert.equal(ipaTerpadu.integrasiKeterampilanProses, true);

  const ipsTerpadu = resolveKepka046SubjectProfile(
    'Ilmu Pengetahuan Sosial (IPS Terpadu: Sejarah, Geografi, Ekonomi, Sosiologi)',
    'SMA',
    'Fase E'
  );
  assert.deepEqual(ipsTerpadu.elemenResmi, ['Pemahaman Konsep', 'Keterampilan Proses']);
  assert.equal(ipsTerpadu.integrasiKeterampilanProses, true);

  const koding = resolveKepka046SubjectProfile(
    'Koding dan Kecerdasan Artifisial (Pilihan)',
    'SD',
    'Fase C'
  );
  assert.equal(koding.mapelResmi, 'Koding dan Kecerdasan Artifisial');
  assert.equal(
    koding.elemenResmi.includes('Literasi dan Etika Kecerdasan Artifisial'),
    true
  );

  const ski = resolveKepka046SubjectProfile('SKI', 'SMP', 'Fase D');
  assert.equal(ski.mapelResmi, 'Sejarah Kebudayaan Islam (SKI)');

  const arab = resolveKepka046SubjectProfile('Bahasa Arab', 'SMA', 'Fase F');
  assert.equal(arab.mapelResmi, 'Bahasa Arab');
  assert.deepEqual(arab.elemenResmi, ['Menyimak', 'Berbicara', 'Membaca', 'Menulis']);
});

test('Madrasah MI, MTs, dan MA menggunakan rujukan KMA Nomor 1503 Tahun 2025 dan Moderasi Beragama / P5RA', () => {
  const miGroups = getSubjectOptionsByJenjangAndFase('MI', 'Fase B');
  assert.equal(miGroups.length, 2);
  assert.match(miGroups[0].groupLabel ?? '', /KMA 1503/i);
  assert.equal(miGroups[0].options.includes("Al-Qur'an Hadis"), true);
  assert.equal(miGroups[0].options.includes('Fikih'), true);
  assert.equal(miGroups[1].options.includes('Ilmu Pengetahuan Alam dan Sosial (IPAS)'), true);

  const maF = getFlatSubjectOptions('MA', 'Fase F');
  assert.equal(maF.includes('Ilmu Tafsir'), true);
  assert.equal(maF.includes('Ushul Fikih'), true);

  const fikihMts = resolveKepka046SubjectProfile('Fikih', 'MTs', 'Fase D');
  assert.equal(fikihMts.isMadrasah, true);
  assert.match(fikihMts.rujukanRegulasi, /KMA.*1503 Tahun 2025/i);
  assert.match(fikihMts.catatanKhusus, /Moderasi Beragama|P5RA/i);

  // Mata pelajaran umum di madrasah (misal Matematika di MTs) juga wajib memakai KMA 1503/2025
  const mtkMts = resolveKepka046SubjectProfile('Matematika', 'MTs', 'Fase D');
  assert.equal(mtkMts.isMadrasah, true);
  assert.match(mtkMts.rujukanRegulasi, /KMA.*1503 Tahun 2025/i);
  assert.match(mtkMts.catatanKhusus, /Moderasi Beragama|P5RA/i);

  // Mata pelajaran di SMP umum tetap memakai Kepka BSKAP 046/H/KR/2025
  const mtkSmp = resolveKepka046SubjectProfile('Matematika', 'SMP', 'Fase D');
  assert.equal(mtkSmp.isMadrasah, false);
  assert.match(mtkSmp.rujukanRegulasi, /046\/H\/KR\/2025/i);
});

test('Pendidikan Agama dipisahkan menjadi 6 opsi per agama di seluruh fase (Fase A s.d. Fase F, termasuk Fase E)', () => {
  assert.equal(PENDIDIKAN_AGAMA_SUBJECTS.length, 6);

  const combinations: Array<[Parameters<typeof getFlatSubjectOptions>[0], string]> = [
    ['SD', 'Fase A'],
    ['SD', 'Fase B'],
    ['SD', 'Fase C'],
    ['SMP', 'Fase D'],
    ['SMA', 'Fase E'],
    ['SMA', 'Fase F'],
    ['SMK', 'Fase E'],
    ['SMK', 'Fase F'],
  ];

  for (const [jenjang, fase] of combinations) {
    const options = getFlatSubjectOptions(jenjang, fase);
    for (const religionSubject of PENDIDIKAN_AGAMA_SUBJECTS) {
      assert.equal(
        options.includes(religionSubject),
        true,
        `${jenjang} ${fase} harus memiliki opsi terpisah "${religionSubject}"`
      );
    }
    const hasMergedOption = options.some(
      (opt) => opt.includes('Islam / Kristen') || opt === 'Pendidikan Agama dan Budi Pekerti'
    );
    assert.equal(
      hasMergedOption,
      false,
      `${jenjang} ${fase} tidak boleh lagi menggabungkan semua agama dalam 1 opsi`
    );
  }

  const kristenE = resolveKepka046SubjectProfile(
    'Pendidikan Agama Kristen dan Budi Pekerti',
    'SMA',
    'Fase E'
  );
  assert.equal(kristenE.mapelResmi, 'Pendidikan Agama Kristen dan Budi Pekerti');
  assert.equal(kristenE.elemenResmi.includes('Allah Berkarya'), true);

  const hinduE = resolveKepka046SubjectProfile(
    'Pendidikan Agama Hindu dan Budi Pekerti',
    'SMA',
    'Fase E'
  );
  assert.equal(hinduE.mapelResmi, 'Pendidikan Agama Hindu dan Budi Pekerti');
  assert.equal(hinduE.elemenResmi.includes('Kitab Suci Weda'), true);

  const khonghucuD = resolveKepka046SubjectProfile(
    'Pendidikan Agama Khonghucu dan Budi Pekerti',
    'SMP',
    'Fase D'
  );
  assert.equal(khonghucuD.mapelResmi, 'Pendidikan Agama Khonghucu dan Budi Pekerti');
  assert.equal(khonghucuD.elemenResmi.includes('Perilaku Junzi'), true);
});


