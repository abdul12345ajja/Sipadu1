import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActiveSchoolPrintContext, VerifiedPaymentReceipt } from '../types/schoolAdmin.ts';
import {
  SERDANG_BEDAGAI_LOGO_DATA_URL,
  resolveEffectiveLogos,
  shouldAutoUseSerdangBedagaiLogo,
} from '../utils/regionalLogos.ts';
import {
  getAllowedJobTitlesForJenjang,
  getInstitutionalTerminology,
  getPermittedClassesForTeacher,
  getPermittedTeacherTypes,
  isMadrasahJenjang,
  isTeacherSubjectRestricted,
  sanitizeTugasTambahanForJenjang,
  supportsWakasek,
} from '../utils/schoolGovernance.ts';
import {
  SUBSCRIPTION_SKUS,
  TIER_INFO,
  buildLockedFieldsSnapshotForSku,
  computeActiveFieldLocks,
  doesSubscriptionCoverScope,
} from '../utils/schoolPricing.ts';
import {
  EMPTY_KOP_SURAT,
  EMPTY_PRINCIPAL_DOCS_INPUT,
  EMPTY_SCHOOL_SETTINGS,
  EMPTY_TEACHER_DOCS_INPUT,
} from '../utils/schoolStorage.ts';
import { buildSemesterBabSet } from './curriculumCatalog.ts';
import {
  DOCUMENT_TEMPLATES,
  getCategoriesForRole,
  hydrateAllDocuments,
} from './schoolTemplates.ts';

function hydrateDoc(id: string, ctx: ActiveSchoolPrintContext) {
  const all = [...hydrateAllDocuments('principal', ctx), ...hydrateAllDocuments('teacher', ctx)];
  const found = all.find((d) => d.id === id);
  if (!found) {
    throw new Error(`Dokumen ${id} tidak ditemukan`);
  }
  return found;
}

function createContext(overrides?: Partial<ActiveSchoolPrintContext>): ActiveSchoolPrintContext {
  return {
    schoolName: 'SDN 1 Harapan',
    npsn: '20219845',
    alamatSekolah: 'Jl. Pendidikan No. 10',
    desaKelurahan: 'Mekar',
    kecamatan: 'Sukamaju',
    kotaCetak: 'Bandung',
    provinsi: 'Jawa Barat',
    tanggalCetak: '2026-07-15',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    jenjang: 'SD',
    teacherType: 'bidang_studi',
    namaKepalaSekolah: 'Dra. Siti Aminah, M.Pd.',
    nipKepalaSekolah: '197001011995122001',
    statusAkreditasi: 'A',
    jumlahGuru: 1,
    jumlahSiswa: 28,
    kopSurat: { ...EMPTY_KOP_SURAT },
    activeTeacher: {
      id: 'G-TEST-1',
      kodeGuru: 'G-01',
      namaGuru: 'Ahmad Ridwan, S.Pd.',
      nikNip: '198804122015021001',
      jenjang: 'SD',
      fase: 'Fase B',
      kelas: 'Kelas 4',
      mataPelajaran: 'Matematika',
      tugasTambahan: 'Wali Kelas 4',
      jtm: 24,
    },
    masterTeachers: [
      {
        id: 'G-TEST-1',
        kodeGuru: 'G-01',
        namaGuru: 'Ahmad Ridwan, S.Pd.',
        nikNip: '198804122015021001',
        jenjang: 'SD',
        fase: 'Fase B',
        kelas: 'Kelas 4',
        mataPelajaran: 'Matematika',
        tugasTambahan: 'Wali Kelas 4',
        jtm: 24,
      },
    ],
    masterStudents: [
      { id: 'S1', nisn: '0089990001', namaSiswa: 'Zahra Putri', jenisKelamin: 'P', kelasRombel: 'Kelas 4' },
      { id: 'S2', nisn: '0089990002', namaSiswa: 'Rifqi Hidayat', jenisKelamin: 'L', kelasRombel: 'Kelas 4' },
    ],
    alokasiWaktuJp: 36,
    jpPerMinggu: 4,
    materiPokok: 'Bilangan Cacah sampai 10.000',
    tujuanPembelajaran: 'Membaca, menulis, dan membandingkan bilangan cacah dengan tepat.',
    principalDocs: { ...EMPTY_PRINCIPAL_DOCS_INPUT },
    teacherDocs: { ...EMPTY_TEACHER_DOCS_INPUT },
    ...overrides,
  };
}

test('Pemisahan peran ketat: Kepala Sekolah hanya melihat 9 dokumen KS, Guru hanya melihat 13 dokumen Guru', () => {
  const ctx = createContext();
  const principalDocs = hydrateAllDocuments('principal', ctx);
  const teacherDocs = hydrateAllDocuments('teacher', ctx);
  const operatorDocs = hydrateAllDocuments('operator', ctx);

  assert.equal(principalDocs.length, 9);
  assert.ok(principalDocs.every((d) => d.ownerScope === 'principal'));
  assert.ok(principalDocs.every((d) => d.signerMode === 'principal'));

  assert.equal(teacherDocs.length, 13);
  assert.ok(teacherDocs.every((d) => d.ownerScope === 'teacher'));
  assert.equal(DOCUMENT_TEMPLATES.length, 22);

  assert.equal(operatorDocs.length, 0);
  assert.ok(getCategoriesForRole('principal').length >= 4);
  assert.ok(getCategoriesForRole('teacher').length >= 5);
});

test('Keadaan kosong bebas data fiktif dan tanpa footer/referensi regulasi default', () => {
  assert.equal(EMPTY_SCHOOL_SETTINGS.namaSekolah, '');
  assert.equal(EMPTY_SCHOOL_SETTINGS.jumlahSiswa, 0);
  assert.equal(EMPTY_KOP_SURAT.includeRegulationRef, false);

  const emptyCtx = createContext({
    schoolName: '',
    npsn: '',
    namaKepalaSekolah: '',
    nipKepalaSekolah: '',
    masterTeachers: [],
    masterStudents: [],
  });
  const docs = hydrateAllDocuments('principal', emptyCtx);
  assert.equal(docs[0].statusLabel, 'Lengkapi Data Sekolah');
  assert.equal(docs[0].includeRegulationRef, false);
});

test('Pemetaan tarif eceran baru (Jadwal Mengajar GRATIS), tanpa bulanan, dan penguncian identitas 4 lisensi', () => {
  const ctx = createContext();
  const ksDocs = hydrateAllDocuments('principal', ctx);
  const grDocs = hydrateAllDocuments('teacher', ctx);

  for (const doc of [...ksDocs, ...grDocs]) {
    assert.ok(doc.tier in TIER_INFO);
    assert.ok(doc.blocks.length > 0, `${doc.id} harus memiliki blok konten`);
  }

  // Tarif Guru
  assert.equal(grDocs.find((d) => d.id === 'gr-jadwal-mengajar')?.tier, 'FREE');
  assert.equal(grDocs.find((d) => d.id === 'gr-cp')?.tier, 'TIER_2K');
  assert.equal(grDocs.find((d) => d.id === 'gr-tp')?.tier, 'TIER_3K');
  assert.equal(grDocs.find((d) => d.id === 'gr-prota')?.tier, 'TIER_3K');
  assert.equal(grDocs.find((d) => d.id === 'gr-promes')?.tier, 'TIER_3K');
  assert.equal(grDocs.find((d) => d.id === 'gr-absensi-nilai')?.tier, 'TIER_3K');
  assert.equal(grDocs.find((d) => d.id === 'gr-atp')?.tier, 'TIER_4K');
  assert.equal(grDocs.find((d) => d.id === 'gr-kktp')?.tier, 'TIER_8K');
  assert.equal(grDocs.find((d) => d.id === 'gr-jurnal-harian')?.tier, 'TIER_8K');
  assert.equal(grDocs.find((d) => d.id === 'gr-analisis-remedial')?.tier, 'TIER_8K');
  assert.equal(grDocs.find((d) => d.id === 'gr-walikelas-bk')?.tier, 'TIER_8K');
  assert.equal(grDocs.find((d) => d.id === 'gr-modul-ajar')?.tier, 'TIER_15K');
  assert.equal(grDocs.find((d) => d.id === 'gr-paket-soal')?.tier, 'TIER_15K');

  // Tarif Kepala Sekolah
  assert.equal(ksDocs.find((d) => d.id === 'ks-sk-struktur')?.tier, 'TIER_35K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-kehadiran-mutasi')?.tier, 'TIER_35K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-kaldik-jadwal')?.tier, 'TIER_35K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-supervisi-pkg')?.tier, 'TIER_35K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-rkjm')?.tier, 'TIER_100K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-rkt')?.tier, 'TIER_100K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-rkas-bos')?.tier, 'TIER_100K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-kosp')?.tier, 'TIER_100K');
  assert.equal(ksDocs.find((d) => d.id === 'ks-eds-rapor')?.tier, 'TIER_100K');

  // Pastikan hanya 4 paket lisensi resmi (tidak ada TEACHER_MONTHLY)
  assert.deepEqual(SUBSCRIPTION_SKUS, [
    'BUNDLE_MAPEL_TEACHER',
    'TEACHER_YEARLY',
    'BUNDLE_KEPSEK',
    'SCHOOL_ALL_IN_ONE',
  ]);
  assert.equal('TEACHER_MONTHLY' in TIER_INFO, false);

  const futureExp = new Date(Date.now() + 86_400_000).toISOString();

  // 1. Paket Guru 1 Mapel (permanen, tanpa expiry, terkunci mapel/guru/sekolah/TA)
  const mapelSub: VerifiedPaymentReceipt = {
    merchantOrderId: 'ORD-MAPEL-1',
    sku: 'BUNDLE_MAPEL_TEACHER',
    documentId: 'SUB-MAPEL-1',
    unlockedDocumentIds: ['SUB-MAPEL-1'],
    lockedFieldsSnapshot: buildLockedFieldsSnapshotForSku('BUNDLE_MAPEL_TEACHER', ctx),
    amount: 60000,
    paidAt: new Date().toISOString(),
    reference: 'REF-MAPEL-1',
    receiptToken: 'tok-mapel',
  };
  assert.equal(doesSubscriptionCoverScope(mapelSub, 'teacher', Date.now(), ctx), true);
  assert.equal(doesSubscriptionCoverScope(mapelSub, 'principal', Date.now(), ctx), false);
  // Mengganti mapel ke Bahasa Indonesia -> tidak dicover paket 1 mapel Matematika
  const changedMapelCtx = createContext({
    activeTeacher: { ...ctx.activeTeacher, mataPelajaran: 'Bahasa Indonesia' },
  });
  assert.equal(doesSubscriptionCoverScope(mapelSub, 'teacher', Date.now(), changedMapelCtx), false);
  // Mengganti nama guru -> tidak dicover
  const changedTeacherCtx = createContext({
    activeTeacher: { ...ctx.activeTeacher, namaGuru: 'Guru Lain, S.Pd.' },
  });
  assert.equal(doesSubscriptionCoverScope(mapelSub, 'teacher', Date.now(), changedTeacherCtx), false);

  // 2. Paket Guru Tahunan
  const teacherYearly: VerifiedPaymentReceipt = {
    merchantOrderId: 'ORD-TY-1',
    sku: 'TEACHER_YEARLY',
    documentId: 'SUB-TY-1',
    unlockedDocumentIds: ['SUB-TY-1'],
    lockedFieldsSnapshot: buildLockedFieldsSnapshotForSku('TEACHER_YEARLY', ctx),
    amount: 150000,
    paidAt: new Date().toISOString(),
    subscriptionExpiresAt: futureExp,
    reference: 'REF-TY-1',
    receiptToken: 'tok-ty',
  };
  assert.equal(doesSubscriptionCoverScope(teacherYearly, 'teacher', Date.now(), ctx), true);
  assert.equal(doesSubscriptionCoverScope(teacherYearly, 'principal', Date.now(), ctx), false);
  assert.equal(
    doesSubscriptionCoverScope(
      teacherYearly,
      'teacher',
      Date.now(),
      createContext({ schoolName: 'SDN 2 Sebelah' })
    ),
    false
  );

  // 3. Paket Bundling Kepala Sekolah
  const ksSub: VerifiedPaymentReceipt = {
    merchantOrderId: 'ORD-KS-1',
    sku: 'BUNDLE_KEPSEK',
    documentId: 'SUB-KS-1',
    unlockedDocumentIds: ['SUB-KS-1'],
    lockedFieldsSnapshot: buildLockedFieldsSnapshotForSku('BUNDLE_KEPSEK', ctx),
    amount: 170000,
    paidAt: new Date().toISOString(),
    subscriptionExpiresAt: futureExp,
    reference: 'REF-KS-1',
    receiptToken: 'tok-ks',
  };
  assert.equal(doesSubscriptionCoverScope(ksSub, 'principal', Date.now(), ctx), true);
  assert.equal(doesSubscriptionCoverScope(ksSub, 'teacher', Date.now(), ctx), false);
  assert.equal(
    doesSubscriptionCoverScope(
      ksSub,
      'principal',
      Date.now(),
      createContext({ namaKepalaSekolah: 'Kepala Sekolah Lain' })
    ),
    false
  );

  // 4. Paket Satu Sekolah All-in-One
  const allInOne: VerifiedPaymentReceipt = {
    merchantOrderId: 'ORD-ALL-1',
    sku: 'SCHOOL_ALL_IN_ONE',
    documentId: 'SUB-ALL-1',
    unlockedDocumentIds: ['SUB-ALL-1'],
    lockedFieldsSnapshot: buildLockedFieldsSnapshotForSku('SCHOOL_ALL_IN_ONE', ctx),
    amount: 2000000,
    paidAt: new Date().toISOString(),
    subscriptionExpiresAt: futureExp,
    reference: 'REF-ALL-1',
    receiptToken: 'tok-all',
  };
  assert.equal(doesSubscriptionCoverScope(allInOne, 'principal', Date.now(), ctx), true);
  assert.equal(doesSubscriptionCoverScope(allInOne, 'teacher', Date.now(), ctx), true);
  assert.equal(
    doesSubscriptionCoverScope(
      allInOne,
      'teacher',
      Date.now(),
      createContext({ npsn: '99999999' })
    ),
    false
  );

  const locks = computeActiveFieldLocks([mapelSub], 'teacher');
  assert.equal(locks.mataPelajaran, true);
  assert.equal(locks.namaGuru, true);
  assert.equal(locks.schoolName, true);
  assert.equal(locks.tahunAjaran, true);
  assert.equal(locks.npsn, false);
});

test('Aturan jabatan Wakasek/Wakamad: dihapus di SD/MI, aktif di SMP/MTs/SMA/MA/SMK', () => {
  assert.equal(supportsWakasek('SD'), false);
  assert.equal(supportsWakasek('MI'), false);
  assert.equal(supportsWakasek('PAUD'), false);
  assert.equal(supportsWakasek('SMP'), true);
  assert.equal(supportsWakasek('MTs'), true);
  assert.equal(supportsWakasek('SMA'), true);
  assert.equal(supportsWakasek('MA'), true);
  assert.equal(supportsWakasek('SMK'), true);

  assert.ok(getAllowedJobTitlesForJenjang('SD').every((j) => !/waka/i.test(j)));
  assert.ok(getAllowedJobTitlesForJenjang('MI').every((j) => !/waka/i.test(j)));
  assert.ok(getAllowedJobTitlesForJenjang('SMP').some((j) => j.includes('Wakasek Kurikulum')));
  assert.ok(getAllowedJobTitlesForJenjang('MTs').some((j) => j.includes('Wakamad Kurikulum')));

  assert.equal(
    sanitizeTugasTambahanForJenjang('Wakasek Kurikulum', 'SD'),
    'Koordinator Tim Pengembang Kurikulum'
  );
  assert.equal(
    sanitizeTugasTambahanForJenjang('Wakamad Kesiswaan', 'MI'),
    'Koordinator Tim Pengembang Kurikulum'
  );
  assert.equal(sanitizeTugasTambahanForJenjang('Wakasek Kurikulum', 'SMP'), 'Wakasek Kurikulum');

  // Hydrated SD docs tidak boleh mencantumkan Wakasek / Wakamad
  const sdCtx = createContext({
    jenjang: 'SD',
    masterTeachers: [
      {
        id: 'G1',
        kodeGuru: 'G-01',
        namaGuru: 'Budi Santoso, S.Pd.',
        nikNip: '198501012010011001',
        jenjang: 'SD',
        fase: 'Fase B',
        kelas: 'Kelas 4',
        mataPelajaran: 'Matematika',
        tugasTambahan: 'Wakasek Kurikulum',
        jtm: 24,
      },
    ],
  });
  for (const docId of ['ks-sk-struktur', 'ks-rkt', 'ks-kosp'] as const) {
    const doc = hydrateDoc(docId, sdCtx);
    const serialized = JSON.stringify(doc.blocks);
    assert.equal(/wakasek|wakamad/i.test(serialized), false, `${docId} di SD tidak boleh memuat Wakasek/Wakamad`);
  }

  // Hydrated SMP/MTs docs memunculkan Wakasek/Wakamad
  const smpSk = hydrateDoc(
    'ks-sk-struktur',
    createContext({ jenjang: 'SMP', schoolName: 'SMPN 1 Nusantara' })
  );
  assert.ok(JSON.stringify(smpSk.blocks).includes('Wakasek Kurikulum'));
});

test('Dukungan penuh Madrasah (MI, MTs, MA) & struktur lengkap Dokumen 1 KSP/KOM serta Nomor berdiri sendiri', () => {
  assert.equal(isMadrasahJenjang('MI'), true);
  assert.equal(isMadrasahJenjang('MTs'), true);
  assert.equal(isMadrasahJenjang('MA'), true);
  assert.equal(isMadrasahJenjang('SD'), false);

  const termMI = getInstitutionalTerminology('MI');
  assert.equal(termMI.kepalaLabel, 'Kepala Madrasah');
  assert.equal(termMI.sistemDataLabel, 'EMIS');
  assert.ok(termMI.instansiInduk.includes('Kementerian Agama'));

  const mtsCtx = createContext({
    jenjang: 'MTs',
    schoolName: 'MTsN 1 Kota Bandung',
    npsn: '20278899',
    activeTeacher: {
      id: 'G-MTS',
      kodeGuru: 'G-02',
      namaGuru: 'Ustadz Hasanuddin, S.Pd.I.',
      nikNip: '198702022015031002',
      jenjang: 'MTs',
      fase: 'Fase D',
      kelas: 'Kelas 8',
      mataPelajaran: 'Fikih',
      tugasTambahan: 'Wakamad Kurikulum',
      jtm: 24,
    },
  });

  const komDoc = hydrateDoc('ks-kosp', mtsCtx);
  assert.equal(komDoc.signerKepalaLabel, 'Kepala Madrasah');
  assert.equal(komDoc.signerSchoolNpsn, '20278899');
  assert.equal(komDoc.signerSchoolName, 'MTsN 1 Kota Bandung');
  assert.equal(komDoc.documentNumber.includes('Tahun Pelajaran'), false);

  const blockKinds = komDoc.blocks.map((b) => b.kind);
  assert.ok(blockKinds.includes('cover'));
  assert.ok(blockKinds.includes('pengesahan'));
  assert.ok(blockKinds.includes('toc'));

  const pengesahan = komDoc.blocks.find((b) => b.kind === 'pengesahan');
  assert.ok(pengesahan && pengesahan.kind === 'pengesahan');
  assert.equal(pengesahan.komiteJabatan, 'Ketua Komite Madrasah');
  assert.equal(pengesahan.kepalaJabatan, 'Kepala Madrasah');
  assert.equal(pengesahan.pengawasJabatan, 'Pengawas Madrasah');
  assert.equal(pengesahan.dinasJabatan, 'Kepala Kantor Kementerian Agama Kab./Kota');

  const komText = JSON.stringify(komDoc.blocks);
  assert.ok(komText.includes('KURIKULUM OPERASIONAL MADRASAH'));
  assert.ok(komText.includes('KATA PENGANTAR'));
  assert.ok(komText.includes('DAFTAR ISI'));
  assert.ok(komText.includes('BAB I'));
  assert.ok(komText.includes('BAB VII'));
  assert.ok(komText.includes('LAMPIRAN'));
  assert.ok(komText.includes('KMA'));
  assert.ok(komText.includes('P5RA'));
  assert.ok(komText.includes('Wakamad Kurikulum'));
});

test('Tata naskah dinas Dokumen 1 KSP: pemisahan halaman BAB I–VII, 4 blok pengesahan, parsing Visi-Misi, dan bebas Wakasek di SD/MI', () => {
  const kspCtx = createContext({
    jenjang: 'SD',
    schoolName: 'SDN 2 Merdeka',
    namaKepalaSekolah: 'Nama Kepala Sekolah',
    principalDocs: {
      ...EMPTY_PRINCIPAL_DOCS_INPUT,
      kosp: {
        ...EMPTY_PRINCIPAL_DOCS_INPUT.kosp,
        visi: 'Terwujudnya generasi cerdas, religius, dan berkarakter.',
        misi: '1. Membiasakan ibadah harian.\n2. Mengembangkan pembelajaran aktif.\n3. Menguatkan literasi sekolah.',
        komiteNama: 'H. Rahmat Hidayat',
        dinasPengesahNama: 'Dr. Budi Hartono, M.Pd.',
        dinasPengesahNip: '196905121994031004',
      },
    },
  });

  const kspDoc = hydrateDoc('ks-kosp', kspCtx);
  const serialized = JSON.stringify(kspDoc.blocks);
  assert.equal(/wakasek|wakamad/i.test(serialized), false);

  const miDoc = hydrateDoc('ks-kosp', createContext({ jenjang: 'MI', schoolName: 'MIN 1 Harapan' }));
  assert.equal(/wakasek|wakamad/i.test(JSON.stringify(miDoc.blocks)), false);

  const pengesahan = kspDoc.blocks.find((b) => b.kind === 'pengesahan');
  assert.ok(pengesahan && pengesahan.kind === 'pengesahan');
  assert.equal(pengesahan.komiteJabatan, 'Ketua Komite Sekolah');
  assert.equal(pengesahan.komiteNama, 'H. Rahmat Hidayat');
  assert.equal(pengesahan.kepalaJabatan, 'Kepala Sekolah');
  assert.equal(pengesahan.kepalaNama, 'Nama Kepala Sekolah');
  assert.equal(pengesahan.pengawasJabatan, 'Pengawas Pembina');
  assert.equal(pengesahan.dinasJabatan, 'Kepala Dinas Pendidikan Kab./Kota');
  assert.equal(pengesahan.dinasNama, 'Dr. Budi Hartono, M.Pd.');

  const kataPengantar = kspDoc.blocks.find((b) => b.id === 'kosp-kata-pengantar');
  assert.ok(kataPengantar && kataPengantar.kind === 'prose');
  assert.equal(kataPengantar.centeredTitle, true);
  assert.equal(kataPengantar.pageBreakBefore, true);
  assert.equal(kataPengantar.pageBreakAfter, true);

  const toc = kspDoc.blocks.find((b) => b.kind === 'toc');
  assert.ok(toc && toc.kind === 'toc');
  assert.equal(toc.pageBreakBefore, true);
  assert.equal(toc.pageBreakAfter, true);
  assert.ok(toc.entries.some((e) => e.label.includes('BAB VII')));

  const bab2 = kspDoc.blocks.find((b) => b.id === 'kosp-bab2');
  assert.ok(bab2 && bab2.kind === 'prose');
  assert.equal(bab2.pageBreakBefore, true);
  assert.equal(bab2.pageBreakAfter, true);
  const misiSub = bab2.subsections?.find((s) => s.heading?.startsWith('B. Misi'));
  assert.ok(misiSub);
  assert.deepEqual(misiSub.numberedItems, [
    'Membiasakan ibadah harian.',
    'Mengembangkan pembelajaran aktif.',
    'Menguatkan literasi sekolah.',
  ]);

  for (const babId of [
    'kosp-identitas',
    'kosp-bab2',
    'kosp-bab3-prose',
    'kosp-bab4-prose',
    'kosp-bab5-perencanaan',
    'kosp-bab6-evaluasi',
    'kosp-bab7-penutup',
  ]) {
    const blk = kspDoc.blocks.find((b) => b.id === babId);
    assert.ok(blk && 'pageBreakBefore' in blk && blk.pageBreakBefore === true, `${babId} wajib pageBreakBefore`);
  }
});

test('Aturan Tipe Guru (Wali Kelas vs Bidang Studi), filter kelas per jenjang, dan kunci mapel khusus', () => {
  assert.deepEqual(getPermittedTeacherTypes('SD'), ['wali_kelas', 'bidang_studi']);
  assert.deepEqual(getPermittedTeacherTypes('MI'), ['wali_kelas', 'bidang_studi']);
  assert.deepEqual(getPermittedTeacherTypes('SMP'), ['bidang_studi']);
  assert.deepEqual(getPermittedTeacherTypes('MA'), ['bidang_studi']);

  assert.equal(getPermittedClassesForTeacher('SD').length, 6);
  assert.deepEqual(getPermittedClassesForTeacher('MTs'), ['Kelas 7', 'Kelas 8', 'Kelas 9']);
  assert.deepEqual(getPermittedClassesForTeacher('SMK'), ['Kelas 10', 'Kelas 11', 'Kelas 12']);

  assert.equal(isTeacherSubjectRestricted('SD', 'wali_kelas', 'Pendidikan Agama Islam').restricted, true);
  assert.equal(isTeacherSubjectRestricted('SD', 'wali_kelas', 'PJOK').restricted, true);
  assert.equal(isTeacherSubjectRestricted('SD', 'wali_kelas', 'Bahasa Inggris').restricted, true);
  assert.equal(isTeacherSubjectRestricted('MI', 'wali_kelas', "Al-Qur'an Hadis").restricted, true);
  assert.equal(isTeacherSubjectRestricted('MI', 'wali_kelas', 'Bahasa Arab').restricted, true);
  assert.equal(isTeacherSubjectRestricted('SD', 'wali_kelas', 'Matematika').restricted, false);
  assert.equal(isTeacherSubjectRestricted('SD', 'bidang_studi', 'Pendidikan Agama Islam').restricted, false);
  assert.equal(isTeacherSubjectRestricted('SD', 'bidang_studi', 'PJOK').restricted, false);
});

test('10-Bab Modul Ajar & Paket Soal proporsional, CP lengkap, dan sinkronisasi 100% JP Prota vs Promes', () => {
  const babs10 = buildSemesterBabSet('SD', 'Fase B', 'Kelas 4', 'Matematika', 'Ganjil', 10, 5, 90);
  const ctx10 = createContext({
    alokasiWaktuJp: 90,
    jpPerMinggu: 5,
    teacherDocs: {
      ...EMPTY_TEACHER_DOCS_INPUT,
      babUnits: babs10,
      // Intentionally stale promesRows to verify template guard reconciles Prota === Promes JP
      promesRows: [
        {
          id: 'pr-stale',
          babLabel: 'Bab 1',
          tujuanPembelajaran: 'Stale row',
          jp: 12,
          cells: new Array(30).fill(''),
        },
      ],
    },
  });

  const cpDoc = hydrateDoc('gr-cp', ctx10);
  assert.ok(cpDoc.blocks.some((b) => b.id === 'cp-rasional'));

  const protaDoc = hydrateDoc('gr-prota', ctx10);
  const protaDist = protaDoc.blocks.find((b) => b.id === 'prota-dist-tbl');
  assert.ok(protaDist && protaDist.kind === 'table');
  const ganjilRows = protaDist.rows.filter((r) => r[0] === 'Ganjil');
  assert.equal(ganjilRows.length, 10);
  const protaGanjilJp = ganjilRows.reduce((sum, r) => sum + Number.parseInt(r[4], 10), 0);
  assert.equal(protaGanjilJp, 90);

  const promesDoc = hydrateDoc('gr-promes', ctx10);
  const promesMatrix = promesDoc.blocks.find((b) => b.kind === 'promes_matrix');
  assert.ok(promesMatrix && promesMatrix.kind === 'promes_matrix');
  assert.equal(promesMatrix.rows.length, 10);
  const promesJp = promesMatrix.rows.reduce((sum, r) => sum + Number.parseInt(r.jp, 10), 0);
  assert.equal(promesJp, protaGanjilJp);

  const modulDoc = hydrateDoc('gr-modul-ajar', ctx10);
  const modulHeadings = modulDoc.blocks.filter((b) => b.id.endsWith('-prose'));
  assert.equal(modulHeadings.length, 10);
  assert.equal(modulHeadings[0].kind === 'prose' && modulHeadings[0].pageBreakBefore, false);
  assert.equal(modulHeadings[1].kind === 'prose' && modulHeadings[1].pageBreakBefore, true);

  const soalDoc = hydrateDoc('gr-paket-soal', ctx10);
  const kisiTbl = soalDoc.blocks.find((b) => b.id === 'soal-kisi-tbl');
  assert.ok(kisiTbl && kisiTbl.kind === 'table');
  assert.equal(kisiTbl.rows.length, 30);
});

test('Otomatisasi Logo Kabupaten Serdang Bedagai (SD/SMP), default Nama Kepala Sekolah, serta pemisahan judul BAB & Lampiran KSP', () => {
  assert.equal(shouldAutoUseSerdangBedagaiLogo('Kabupaten Serdang Bedagai', 'SD'), true);
  assert.equal(shouldAutoUseSerdangBedagaiLogo('serdang bedagai', 'SMP'), true);
  assert.equal(shouldAutoUseSerdangBedagaiLogo('Kabupaten Serdang Bedagai', 'SMA'), false);
  assert.equal(shouldAutoUseSerdangBedagaiLogo('Kabupaten Deli Serdang', 'SD'), false);

  const autoRes = resolveEffectiveLogos(EMPTY_KOP_SURAT, 'Kabupaten Serdang Bedagai', 'SD');
  assert.equal(autoRes.isAutoSerdangBedagai, true);
  assert.equal(autoRes.kabupatenLogoUrl, SERDANG_BEDAGAI_LOGO_DATA_URL);

  const customRes = resolveEffectiveLogos(
    { ...EMPTY_KOP_SURAT, logoKiriDataUrl: 'data:image/png;base64,AAAA' },
    'Kabupaten Serdang Bedagai',
    'SD'
  );
  assert.equal(customRes.isAutoSerdangBedagai, false);
  assert.equal(customRes.kabupatenLogoUrl, 'data:image/png;base64,AAAA');

  const sergaiKsp = hydrateDoc(
    'ks-kosp',
    createContext({
      jenjang: 'SD',
      schoolName: 'SD NEGERI NUSANTARA',
      kotaCetak: 'Kabupaten Serdang Bedagai',
      namaKepalaSekolah: '',
      nipKepalaSekolah: '198001012005011001',
    })
  );

  assert.equal(sergaiKsp.kopSurat.logoKiriDataUrl, SERDANG_BEDAGAI_LOGO_DATA_URL);

  const pengesahan = sergaiKsp.blocks.find((b) => b.kind === 'pengesahan');
  assert.ok(pengesahan && pengesahan.kind === 'pengesahan');
  assert.equal(pengesahan.kepalaNama, 'Nama Kepala Sekolah');

  const bab1 = sergaiKsp.blocks.find((b) => b.id === 'kosp-identitas');
  assert.ok(bab1 && bab1.kind === 'keyvalue' && bab1.headerLines);
  assert.equal(bab1.headerLines.line1, 'BAB I.');
  assert.equal(bab1.headerLines.line2, 'PENDAHULUAN');
  assert.equal(bab1.headerLines.subHeadingAfter, 'IDENTITAS SEKOLAH');

  const bab2 = sergaiKsp.blocks.find((b) => b.id === 'kosp-bab2');
  assert.ok(bab2 && bab2.kind === 'prose' && bab2.headerLines);
  assert.equal(bab2.headerLines.line1, 'BAB II.');
  assert.equal(bab2.headerLines.line2, 'VISI, MISI, DAN TUJUAN SEKOLAH');
  assert.equal(bab2.headerLines.subHeadingAfter, 'IDENTITAS SEKOLAH');

  const lamp1 = sergaiKsp.blocks.find((b) => b.id === 'kosp-lamp1-sk');
  assert.ok(lamp1 && lamp1.kind === 'prose' && lamp1.headerLines);
  assert.equal(lamp1.showKopSurat, true);
  assert.equal(lamp1.headerLines.line1, 'LAMPIRAN 1:');
  assert.ok(lamp1.headerLines.line2.startsWith('SK PEMBERLAKUAN KSP TAHUN PELAJARAN'));
  assert.equal(
    lamp1.headerLines.extraCenteredLines?.[0].text,
    'KEPUTUSAN KEPALA SEKOLAH SD NEGERI NUSANTARA'
  );
  assert.equal(lamp1.headerLines.extraCenteredLines?.[0].bold, false);
  assert.equal(lamp1.headerLines.extraCenteredLines?.[2].spaceAfter, true);
  assert.equal(lamp1.signOff?.name, 'Nama Kepala Sekolah');
  assert.equal(lamp1.signOff?.nipLine, 'NIP. 198001012005011001');

  for (const [id, line1] of [
    ['kosp-bab3-prose', 'BAB III.'],
    ['kosp-bab4-prose', 'BAB IV.'],
    ['kosp-bab5-perencanaan', 'BAB V.'],
    ['kosp-bab6-evaluasi', 'BAB VI.'],
    ['kosp-bab7-penutup', 'BAB VII.'],
    ['kosp-lamp2-tpk', 'LAMPIRAN 2:'],
    ['kosp-lamp3-undangan', 'LAMPIRAN 3:'],
    ['kosp-lamp4-notulen', 'LAMPIRAN 4:'],
    ['kosp-lamp5-hadir', 'LAMPIRAN 5:'],
    ['kosp-lamp6-validasi', 'LAMPIRAN 6:'],
  ] as const) {
    const blk = sergaiKsp.blocks.find((b) => b.id === id);
    assert.ok(blk && 'headerLines' in blk && blk.headerLines, `${id} wajib memiliki headerLines`);
    assert.equal(blk.headerLines.line1, line1);
  }
});

test('Keadaan/Lokasi Sekolah, catatan singkat, jumlah murid/rombel & satuan biaya BOSP tersinkron ke seluruh dokumen kepala sekolah', () => {
  const lokasiKeys = [
    'perkotaan',
    'semi_perkotaan',
    'pedesaan',
    'jalan_raya',
    'pesisir_terpencil',
  ] as const;

  const kspSnippets = new Set<string>();
  const rkjmSnippets = new Set<string>();
  const rktSnippets = new Set<string>();
  const edsSnippets = new Set<string>();

  for (const lokasiSekolah of lokasiKeys) {
    const ctx = createContext({
      jenjang: 'SD',
      schoolName: 'SD NEGERI HARAPAN NUSANTARA',
      jumlahSiswa: 180,
      jumlahRombel: 6,
      satuanBiayaBos: 950000,
      lokasiSekolah,
      catatanLokasiSekolah: 'Catatan unik sekolah dekat fasilitas umum.',
    });

    const ksp = hydrateDoc('ks-kosp', ctx);
    const kspText = JSON.stringify(ksp.blocks);
    assert.ok(kspText.includes('Catatan unik sekolah dekat fasilitas umum.'), `KSP (${lokasiSekolah}) wajib memuat catatan lokasi`);
    assert.ok(kspText.includes('180'), `KSP (${lokasiSekolah}) wajib memuat jumlah murid 180`);
    assert.ok(kspText.includes('6'), `KSP (${lokasiSekolah}) wajib memuat jumlah rombel 6`);
    kspSnippets.add(kspText);

    const rkjm = hydrateDoc('ks-rkjm', ctx);
    const rkjmText = JSON.stringify(rkjm.blocks);
    assert.ok(rkjmText.includes('Catatan unik sekolah dekat fasilitas umum.'), `RKJM (${lokasiSekolah}) wajib memuat catatan lokasi`);
    rkjmSnippets.add(rkjmText);

    const rkt = hydrateDoc('ks-rkt', ctx);
    const rktText = JSON.stringify(rkt.blocks);
    assert.ok(rktText.includes('Catatan unik sekolah dekat fasilitas umum.'), `RKT (${lokasiSekolah}) wajib memuat catatan lokasi`);
    rktSnippets.add(rktText);

    const eds = hydrateDoc('ks-eds-rapor', ctx);
    const edsText = JSON.stringify(eds.blocks);
    assert.ok(edsText.includes('Catatan unik sekolah dekat fasilitas umum.'), `EDS (${lokasiSekolah}) wajib memuat catatan lokasi`);
    edsSnippets.add(edsText);
  }

  assert.equal(kspSnippets.size, 5, 'Kelima pilihan lokasi harus menghasilkan narasi KSP yang berbeda');
  assert.equal(rkjmSnippets.size, 5, 'Kelima pilihan lokasi harus menghasilkan narasi RKJM yang berbeda');
  assert.equal(rktSnippets.size, 5, 'Kelima pilihan lokasi harus menghasilkan narasi RKT yang berbeda');
  assert.equal(edsSnippets.size, 5, 'Kelima pilihan lokasi harus menghasilkan narasi EDS yang berbeda');

  const syncCtx = createContext({
    jenjang: 'SD',
    schoolName: 'SD NEGERI HARAPAN NUSANTARA',
    jumlahSiswa: 180,
    jumlahRombel: 6,
    satuanBiayaBos: 950000,
    lokasiSekolah: 'jalan_raya',
    catatanLokasiSekolah: 'Gerbang utama berbatasan langsung dengan jalur lintas.',
  });

  const rkasText = JSON.stringify(hydrateDoc('ks-rkas-bos', syncCtx).blocks);
  assert.ok(rkasText.includes('171.000.000'), 'RKAS wajib menghitung pagu otomatis 180 x Rp950.000 = Rp171.000.000');
  assert.ok(rkasText.includes('950.000'), 'RKAS wajib menampilkan satuan biaya per murid');
  assert.ok(rkasText.includes('6 Rombel') || rkasText.includes('6 rombel'), 'RKAS wajib menampilkan jumlah rombel');

  for (const id of ['ks-sk-struktur', 'ks-kaldik-jadwal', 'ks-kehadiran-mutasi'] as const) {
    const docText = JSON.stringify(hydrateDoc(id, syncCtx).blocks);
    assert.ok(
      docText.includes('180 Peserta Didik (6 Rombel)'),
      `${id} wajib menampilkan 180 Peserta Didik (6 Rombel)`
    );
  }
});

