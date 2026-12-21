import {
  BOSP_KOMPONEN_LIST,
  buildOfficialLetterNumber,
  buildSiapbosLedgers,
  calculateHonorariumRow,
  calculateSiapbosTaxes,
  defaultChecklistForTransactionType,
  evaluateSpjCompleteness,
  formatRupiah,
  type SiapbosCloudWorkspace,
  type SiapbosTransaction,
  type SuratAgendaEntry,
} from '../../shared/siapbosTypes.ts';
import type { SiapbosWorkspaceTab } from '../components/SiapBosWorkspace.tsx';

export interface AuditFindingItem {
  id: string;
  severity: 'ok' | 'warning' | 'action';
  title: string;
  description: string;
  targetTab: SiapbosWorkspaceTab;
  actionLabel: string;
}

export interface SiapbosAuditReadiness {
  readyCount: number;
  totalChecks: number;
  isAuditReady: boolean;
  headline: string;
  summaryText: string;
  findings: AuditFindingItem[];
}

export function evaluateSiapbosAuditReadiness(
  workspace: SiapbosCloudWorkspace
): SiapbosAuditReadiness {
  const findings: AuditFindingItem[] = [];
  const p = workspace.profile;
  const ledgers = buildSiapbosLedgers(workspace);

  const missingProfileFields: string[] = [];
  if (!p.namaSekolah.trim()) missingProfileFields.push('Nama Sekolah');
  if (!p.namaKepalaSekolah.trim()) missingProfileFields.push('Nama Kepala Sekolah');
  if (!p.namaBendahara.trim()) missingProfileFields.push('Nama Bendahara BOSP');
  if (!p.namaPengurusBarang.trim()) missingProfileFields.push('Nama Pemeriksa Barang');
  if (!p.noSkPemeriksa?.trim()) missingProfileFields.push('No. SK Tim Pemeriksa');

  if (missingProfileFields.length > 0) {
    findings.push({
      id: 'audit-profile',
      severity: 'action',
      title: 'Identitas Penanda Tangan SPJ Belum Lengkap',
      description: `Lengkapi ${missingProfileFields.join(', ')} agar tanda tangan pada Kuitansi, BAPB, BAST, dan SPTJM otomatis terisi sah.`,
      targetTab: 'master',
      actionLabel: 'Lengkapi Profil',
    });
  } else {
    findings.push({
      id: 'audit-profile-ok',
      severity: 'ok',
      title: 'Profil Sekolah & Pejabat BOSP Lengkap',
      description: `Kepala Sekolah (${p.namaKepalaSekolah}), Bendahara (${p.namaBendahara}), dan SK Tim Pemeriksa siap dicetak pada seluruh berkas.`,
      targetTab: 'master',
      actionLabel: 'Lihat Profil',
    });
  }

  if (workspace.rkasItems.length === 0) {
    findings.push({
      id: 'audit-rkas',
      severity: 'warning',
      title: 'Data RKAS / Impor ARKAS Belum Dimasukkan',
      description:
        'Unggah file Excel ekspor ARKAS / e-RKAM atau tambah rincian pagu agar serapan per 12 komponen BOSP terpantau otomatis.',
      targetTab: 'rkas',
      actionLabel: 'Impor ARKAS',
    });
  } else {
    findings.push({
      id: 'audit-rkas-ok',
      severity: 'ok',
      title: `${workspace.rkasItems.length} Baris Pagu RKAS Terhubung`,
      description: `Total pagu RKAS ${formatRupiah(ledgers.summary.totalAnggaranRkas)} siap dipantau realisasinya.`,
      targetTab: 'rkas',
      actionLabel: 'Cek Pagu RKAS',
    });
  }

  if (workspace.transactions.length === 0) {
    findings.push({
      id: 'audit-tx-empty',
      severity: 'warning',
      title: 'Belum Ada Transaksi Belanja BOSP Tercatat',
      description:
        'Gunakan Paket Belanja Cepat 1-Klik di menu Catat Belanja atau muat Data Simulasi Contoh untuk langsung melihat hasil SPJ.',
      targetTab: 'transaksi',
      actionLabel: 'Catat Belanja',
    });
  } else {
    const incompleteTxs = workspace.transactions.filter(
      (tx) => evaluateSpjCompleteness(tx).percent < 100
    );
    if (incompleteTxs.length > 0) {
      findings.push({
        id: 'audit-spj-incomplete',
        severity: 'warning',
        title: `${incompleteTxs.length} Transaksi Belum 100% Ceklis Berkas SPJ`,
        description: `Contoh: "${incompleteTxs[0].uraianKegiatan}" masih perlu mencentang kelengkapan berkas atau foto dokumentasi.`,
        targetTab: 'transaksi',
        actionLabel: 'Cek Kelengkapan',
      });
    } else {
      findings.push({
        id: 'audit-spj-ok',
        severity: 'ok',
        title: `Seluruh ${workspace.transactions.length} Transaksi SPJ Lengkap 100%`,
        description: 'Kuitansi, SPK/Nota, BAPB, BAST, SPMU, dan bukti pendukung siap dijilid.',
        targetTab: 'cetak',
        actionLabel: 'Cetak Bundel SPJ',
      });
    }

    const missingPph22 = workspace.transactions.filter(
      (tx) =>
        (tx.jenisTransaksi === 'BELANJA_BARANG' || tx.jenisTransaksi === 'JASA_PEMELIHARAAN') &&
        tx.nominalBruto > 2_000_000 &&
        tx.nominalPph22 === 0 &&
        tx.nominalPph23 === 0
    );
    if (missingPph22.length > 0) {
      findings.push({
        id: 'audit-pph22',
        severity: 'action',
        title: `${missingPph22.length} Belanja di Atas Rp 2 Juta Belum Ada Potongan PPh 22/23`,
        description: `Periksa "${missingPph22[0].uraianKegiatan}" (${formatRupiah(missingPph22[0].nominalBruto)}). Sesuai aturan BOSP, belanja barang di atas Rp 2 juta wajib dipungut PPh Pasal 22.`,
        targetTab: 'transaksi',
        actionLabel: 'Perbaiki Pajak',
      });
    }

    const unpaidTaxCount = ledgers.pajakRows.filter(
      (row) => row.statusSetor !== 'Sudah Disetor'
    ).length;
    if (unpaidTaxCount > 0) {
      findings.push({
        id: 'audit-tax-setor',
        severity: 'warning',
        title: `${unpaidTaxCount} Pungutan Pajak Belum Ditandai "Sudah Disetor"`,
        description:
          'Klik status setor pada menu BKU & Pembantu Pajak setelah kode billing pajak dibayarkan agar Buku Pembantu Pajak seimbang.',
        targetTab: 'ledger',
        actionLabel: 'Buka Pembantu Pajak',
      });
    } else if (ledgers.pajakRows.length > 0) {
      findings.push({
        id: 'audit-tax-ok',
        severity: 'ok',
        title: 'Seluruh Pungutan PPN & PPh Sudah Disetor',
        description: `Total pajak terpungut & disetor sebesar ${formatRupiah(ledgers.summary.totalPajakDisetor)} tercatat rapi di Buku Pembantu Pajak.`,
        targetTab: 'ledger',
        actionLabel: 'Lihat Buku Pajak',
      });
    }
  }

  if (workspace.transactions.length > 0 && workspace.kasClosings.length === 0) {
    findings.push({
      id: 'audit-kas-closing',
      severity: 'warning',
      title: 'Berita Acara Pemeriksaan & Penutupan Kas Bulanan Belum Direkam',
      description:
        'Rekam penutupan kas bulanan untuk mengesahkan kesesuaian saldo tunai brankas & rekening bank oleh Kepala Sekolah.',
      targetTab: 'ledger',
      actionLabel: 'Rekam Penutupan Kas',
    });
  } else if (workspace.kasClosings.length > 0) {
    findings.push({
      id: 'audit-kas-ok',
      severity: 'ok',
      title: 'Berita Acara Penutupan Kas Bulanan Tersedia',
      description: `Tercatat ${workspace.kasClosings.length} periode penutupan kas resmi siap ditandatangani Kepala Sekolah & Bendahara.`,
      targetTab: 'cetak',
      actionLabel: 'Pratinjau BA Kas',
    });
  }

  const readyCount = findings.filter((f) => f.severity === 'ok').length;
  const totalChecks = findings.length;
  const hasAction = findings.some((f) => f.severity === 'action');
  const isAuditReady = readyCount === totalChecks && workspace.transactions.length > 0;

  return {
    readyCount,
    totalChecks,
    isAuditReady,
    headline: isAuditReady
      ? 'Berkas SPJ BOSP Sekolah Siap Diperiksa Inspektorat & Dinas'
      : hasAction
        ? 'Ada Hal Penting yang Perlu Dilengkapi Sebelum Cetak SPJ'
        : workspace.transactions.length === 0
          ? 'Selamat Datang di SIAPBOS — Mulai Tanpa Pusing dalam 3 Langkah'
          : 'Sebagian Besar Berkas Sudah Siap, Tinggal Finalisasi Ringan',
    summaryText: isAuditReady
      ? 'Seluruh profil penanda tangan, perhitungan pajak PPN/PPh, penyetoran pajak, dan penutupan kas sudah lengkap dan sinkron.'
      : workspace.transactions.length === 0
        ? 'Klik "Muat Contoh Data Sekolah" untuk langsung melihat hasil SPJ jadi, atau catat transaksi pertama menggunakan Paket Belanja Cepat.'
        : 'Ikuti tombol tindakan di sebelah kanan tiap catatan agar seluruh dokumen SPJ bebas temuan saat pemeriksaan.',
    findings,
  };
}

export function buildSiapbosDemoWorkspace(
  baseWorkspace: SiapbosCloudWorkspace
): SiapbosCloudWorkspace {
  const nowIso = new Date().toISOString();
  const year = baseWorkspace.profile.tahunAnggaran || new Date().getFullYear();
  const schoolKey = baseWorkspace.schoolKey;
  const kodeSurat = baseWorkspace.profile.kodeSingkatSurat || 'SDN01';
  const schoolName = baseWorkspace.profile.namaSekolah.trim() || 'SD Negeri Harapan Nusantara';

  const profile = {
    ...baseWorkspace.profile,
    npsn: baseWorkspace.profile.npsn || '00000000 (Contoh)',
    namaSekolah: schoolName,
    alamatSekolah: baseWorkspace.profile.alamatSekolah.trim() || 'Jl. Pendidikan Nusantara No. 1 (Contoh)',
    kotaKabupaten: baseWorkspace.profile.kotaKabupaten.trim() || 'Kabupaten / Kota (Contoh)',
    provinsi: baseWorkspace.profile.provinsi.trim() || 'Provinsi (Contoh)',
    tahunAnggaran: year,
    tahapAktif: 'Tahap 1' as const,
    paguBosTahunan: Math.max(baseWorkspace.profile.paguBosTahunan || 0, 171_000_000),
    penerimaanTahap1: Math.max(baseWorkspace.profile.penerimaanTahap1 || 0, 85_500_000),
    saldoAwalTunai: baseWorkspace.profile.saldoAwalTunai || 0,
    saldoAwalBank: baseWorkspace.profile.saldoAwalBank || 0,
    namaKepalaSekolah: baseWorkspace.profile.namaKepalaSekolah.trim() || 'Nama Kepala Sekolah, S.Pd.',
    nipKepalaSekolah: baseWorkspace.profile.nipKepalaSekolah.trim() || '19800101 200501 1 001',
    namaBendahara: baseWorkspace.profile.namaBendahara.trim() || 'Nama Bendahara BOS, S.E.',
    nipBendahara: baseWorkspace.profile.nipBendahara.trim() || '19900101 201501 2 001',
    namaPengurusBarang: baseWorkspace.profile.namaPengurusBarang.trim() || 'Nama Pengurus Barang, S.Pd.',
    nipPengurusBarang: baseWorkspace.profile.nipPengurusBarang.trim() || '19920101 201903 1 002',
    namaKomiteSekolah: baseWorkspace.profile.namaKomiteSekolah.trim() || 'Nama Ketua Komite Sekolah',
    noSkPemeriksa: baseWorkspace.profile.noSkPemeriksa?.trim() || `421.2/012/SK-BOSP/${year}`,
    kodeSingkatSurat: kodeSurat,
  };

  const pegawaiList =
    baseWorkspace.pegawaiList.length > 0
      ? baseWorkspace.pegawaiList
      : [
          {
            id: 'PGW-DEMO-1',
            nama: 'Dian Pertiwi, S.Pd.',
            nipNuptk: '198904152019032005',
            jabatan: 'Guru Kelas & Operator Dapodik',
            golongan: 'III/b',
            statusAsn: 'ASN' as const,
            npwp: '74.123.456.7-123.000',
            bankName: 'Bank BRI',
            noRekening: '0123-01-004567-50-1',
            honorDefault: 750_000,
          },
          {
            id: 'PGW-DEMO-2',
            nama: 'Rizky Ramadhan, S.Kom.',
            nipNuptk: '7854769670130042',
            jabatan: 'Tenaga Administrasi & Lab Komputer',
            golongan: 'Non-ASN',
            statusAsn: 'NON_ASN' as const,
            npwp: '81.234.567.8-123.000',
            bankName: 'Bank BRI',
            noRekening: '0123-01-009812-50-4',
            honorDefault: 1_200_000,
          },
          {
            id: 'PGW-DEMO-3',
            nama: 'Nurhayati, S.Pd.I.',
            nipNuptk: '4451768669210012',
            jabatan: 'Guru Ekstrakurikuler Pramuka & Keagamaan',
            golongan: 'Non-ASN',
            statusAsn: 'NON_ASN' as const,
            npwp: '',
            bankName: 'Bank BPD',
            noRekening: '110-02-0033445',
            honorDefault: 600_000,
          },
        ];

  const rekananList =
    baseWorkspace.rekananList.length > 0
      ? baseWorkspace.rekananList
      : [
          {
            id: 'VND-DEMO-1',
            namaToko: 'CV Pustaka Edukasi Mandiri',
            namaPemilik: 'Direktur CV Pustaka Edukasi Mandiri',
            alamat: 'Jl. Pendidikan No. 45 (Contoh)',
            npwp: '01.234.567.8-901.000 (Contoh)',
            noKtp: '0000000000000001',
            bankName: 'Bank Pembangunan Daerah',
            noRekening: '000-00-000000-0',
            noTelepon: '081200000001',
          },
          {
            id: 'VND-DEMO-2',
            namaToko: 'Toko ATK Sinar Jaya',
            namaPemilik: 'Pemilik Toko ATK Sinar Jaya',
            alamat: 'Jl. Pendidikan Nusantara No. 12 (Contoh)',
            npwp: '',
            noKtp: '0000000000000002',
            bankName: 'Bank Pembangunan Daerah',
            noRekening: '000-00-000000-2',
            noTelepon: '081200000002',
          },
        ];

  const rkasItems = [
    {
      id: 'RKAS-DEMO-1',
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1' as const,
      kodeProgramSnp: '05',
      komponenBosp: BOSP_KOMPONEN_LIST[4],
      kodeRekening: '5.1.02.01.01.0024',
      uraianKegiatan: 'Pengadaan Kertas HVS, Tinta Printer & ATK Semester Ganjil',
      volume: 1,
      satuan: 'Paket',
      hargaSatuan: 4_500_000,
      totalAnggaran: 4_500_000,
      sumberImpor: 'ARKAS_EXCEL' as const,
    },
    {
      id: 'RKAS-DEMO-2',
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1' as const,
      kodeProgramSnp: '08',
      komponenBosp: BOSP_KOMPONEN_LIST[11],
      kodeRekening: '5.1.02.02.01.0013',
      uraianKegiatan: 'Pembayaran Honorarium Tenaga Administrasi & Ekstrakurikuler',
      volume: 3,
      satuan: 'Bulan',
      hargaSatuan: 1_800_000,
      totalAnggaran: 5_400_000,
      sumberImpor: 'ARKAS_EXCEL' as const,
    },
    {
      id: 'RKAS-DEMO-3',
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1' as const,
      kodeProgramSnp: '03',
      komponenBosp: BOSP_KOMPONEN_LIST[2],
      kodeRekening: '5.1.02.04.01.0001',
      uraianKegiatan: 'Perjalanan Dinas Koordinasi Dapodik & Verval ANBK ke Dinas Pendidikan',
      volume: 2,
      satuan: 'Kali',
      hargaSatuan: 450_000,
      totalAnggaran: 900_000,
      sumberImpor: 'ARKAS_EXCEL' as const,
    },
    {
      id: 'RKAS-DEMO-4',
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1' as const,
      kodeProgramSnp: '06',
      komponenBosp: BOSP_KOMPONEN_LIST[5],
      kodeRekening: '5.1.02.01.01.0052',
      uraianKegiatan: 'Konsumsi Rapat Sosialisasi RKAS Bersama Komite & Wali Murid',
      volume: 1,
      satuan: 'Kegiatan',
      hargaSatuan: 1_250_000,
      totalAnggaran: 1_250_000,
      sumberImpor: 'ARKAS_EXCEL' as const,
    },
  ];

  const tx1Date = `${year}-01-22`;
  const tx1Delivery = `${year}-01-22`;
  const tx1Items = [
    {
      id: 'itm-demo-1',
      namaBarang: 'Buku Teks Utama Bahasa Indonesia Kelas I–VI (Kurikulum Nasional)',
      spesifikasi: 'Cetak baru',
      qty: 60,
      satuan: 'Eks',
      hargaSatuan: 52_000,
      jumlah: 3_120_000,
    },
    {
      id: 'itm-demo-2',
      namaBarang: 'Buku Teks Utama Matematika Kelas I–VI (Kurikulum Nasional)',
      spesifikasi: 'Cetak baru',
      qty: 60,
      satuan: 'Eks',
      hargaSatuan: 52_000,
      jumlah: 3_120_000,
    },
    {
      id: 'itm-demo-3',
      namaBarang: 'Buku Teks Utama IPAS & Pendidikan Pancasila (Kurikulum Nasional)',
      spesifikasi: 'Cetak baru',
      qty: 60,
      satuan: 'Eks',
      hargaSatuan: 52_000,
      jumlah: 3_120_000,
    },
  ];
  const tx1Tax = calculateSiapbosTaxes({
    jenisTransaksi: 'BELANJA_BARANG',
    nominalBruto: 9_360_000,
    modePpn: 'BEBAS',
    ppnRate: 0,
    applyPph21: false,
    applyPph22: true,
    applyPph23: false,
    rekananBerNpwp: true,
  });

  const spkLetterNo = buildOfficialLetterNumber({
    kodeKlasifikasi: '027',
    nomorAgenda: 1,
    kodeSingkatSekolah: kodeSurat,
    tanggalSurat: tx1Date,
    suffix: 'SPK-BOS',
  });

  const tx2Date = `${year}-02-25`;
  const honorRows = [
    calculateHonorariumRow({
      id: 'hnr-demo-1',
      pegawaiId: pegawaiList[1].id,
      nama: pegawaiList[1].nama,
      nipNuptk: pegawaiList[1].nipNuptk,
      jabatan: pegawaiList[1].jabatan,
      golongan: pegawaiList[1].golongan,
      statusAsn: pegawaiList[1].statusAsn,
      hasNpwp: true,
      noRekening: pegawaiList[1].noRekening,
      volumeLabel: '1 Bulan',
      honorSatuan: 1_200_000,
      jumlahBruto: 1_200_000,
    }),
    calculateHonorariumRow({
      id: 'hnr-demo-2',
      pegawaiId: pegawaiList[2].id,
      nama: pegawaiList[2].nama,
      nipNuptk: pegawaiList[2].nipNuptk,
      jabatan: pegawaiList[2].jabatan,
      golongan: pegawaiList[2].golongan,
      statusAsn: pegawaiList[2].statusAsn,
      hasNpwp: false,
      noRekening: pegawaiList[2].noRekening,
      volumeLabel: '1 Bulan',
      honorSatuan: 600_000,
      jumlahBruto: 600_000,
    }),
  ];
  const tx2Tax = calculateSiapbosTaxes({
    jenisTransaksi: 'HONORARIUM',
    nominalBruto: 1_800_000,
    modePpn: 'BEBAS',
    ppnRate: 0,
    applyPph21: true,
    applyPph22: false,
    applyPph23: false,
    rekananBerNpwp: true,
    honorariumRows: honorRows,
  });

  const tx3Date = `${year}-03-05`;
  const stLetterNo = buildOfficialLetterNumber({
    kodeKlasifikasi: '094',
    nomorAgenda: 2,
    kodeSingkatSekolah: kodeSurat,
    tanggalSurat: tx3Date,
    suffix: 'ST',
  });
  const sppdLetterNo = buildOfficialLetterNumber({
    kodeKlasifikasi: '094',
    nomorAgenda: 3,
    kodeSingkatSekolah: kodeSurat,
    tanggalSurat: tx3Date,
    suffix: 'SPPD',
  });

  const tx4Date = `${year}-03-14`;

  const demoTransactions: SiapbosTransaction[] = [
    {
      id: 'BOSP-DEMO-1',
      schoolKey,
      nomorBukti: 'BPU-05',
      tanggalTransaksi: tx1Date,
      tanggalKirim: tx1Delivery,
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1',
      jenisTransaksi: 'BELANJA_BARANG',
      komponenBosp: BOSP_KOMPONEN_LIST[1],
      kodeRekening: '5.2.05.01.01.0001',
      rkasItemId: 'RKAS-DEMO-1',
      rekananId: rekananList[0].id,
      pegawaiId: '',
      uraianKegiatan: 'Pengadaan Buku Teks Utama Kurikulum Nasional (180 eks @ Rp52.000) — Faktur INV/2026/01/042',
      metodePembayaran: 'TUNAI',
      nominalBruto: tx1Tax.nominalBruto,
      modePpn: 'BEBAS',
      ppnRate: 0,
      applyPph21: false,
      applyPph22: true,
      applyPph23: false,
      rekananBerNpwp: true,
      nominalDpp: tx1Tax.nominalDpp,
      nominalPpn: tx1Tax.nominalPpn,
      nominalPph21: 0,
      nominalPph22: tx1Tax.nominalPph22,
      nominalPph23: 0,
      nominalNetto: tx1Tax.nominalNetto,
      pajakSudahDisetor: true,
      tanggalSetorPajak: `${year}-01-31`,
      rincianItems: tx1Items,
      honorariumRows: [],
      dokumentasiPhotos: [],
      checklistSpj: {
        ...defaultChecklistForTransactionType('BELANJA_BARANG'),
        kuitansi: true,
        spk: true,
        faktur: true,
        bapbBast: true,
        spmu: true,
        dokumentasi: true,
      },
      letterId: 'SRT-DEMO-SPK',
      suratTugasNo: '',
      sppdNo: '',
      spkNo: spkLetterNo,
      suratPengantarNo: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'BOSP-DEMO-2',
      schoolKey,
      nomorBukti: `BKU-${year}-002`,
      tanggalTransaksi: tx2Date,
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1',
      jenisTransaksi: 'HONORARIUM',
      komponenBosp: BOSP_KOMPONEN_LIST[11],
      kodeRekening: '5.1.02.02.01.0013',
      rkasItemId: 'RKAS-DEMO-2',
      rekananId: '',
      pegawaiId: pegawaiList[1].id,
      uraianKegiatan: 'Pembayaran Honorarium Tenaga Administrasi & Ekstrakurikuler Bulan Februari',
      metodePembayaran: 'BANK',
      nominalBruto: tx2Tax.nominalBruto,
      modePpn: 'BEBAS',
      ppnRate: 0,
      applyPph21: true,
      applyPph22: false,
      applyPph23: false,
      rekananBerNpwp: true,
      nominalDpp: tx2Tax.nominalDpp,
      nominalPpn: 0,
      nominalPph21: tx2Tax.nominalPph21,
      nominalPph22: 0,
      nominalPph23: 0,
      nominalNetto: tx2Tax.nominalNetto,
      pajakSudahDisetor: true,
      tanggalSetorPajak: `${year}-02-26`,
      rincianItems: [],
      honorariumRows: honorRows,
      dokumentasiPhotos: [],
      checklistSpj: {
        ...defaultChecklistForTransactionType('HONORARIUM'),
        kuitansi: true,
        spmu: true,
        daftarHonor: true,
      },
      suratTugasNo: '',
      sppdNo: '',
      spkNo: '',
      suratPengantarNo: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'BOSP-DEMO-3',
      schoolKey,
      nomorBukti: `BKU-${year}-003`,
      tanggalTransaksi: tx3Date,
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1',
      jenisTransaksi: 'PERJALANAN_DINAS',
      komponenBosp: BOSP_KOMPONEN_LIST[2],
      kodeRekening: '5.1.02.04.01.0001',
      rkasItemId: 'RKAS-DEMO-3',
      rekananId: '',
      pegawaiId: pegawaiList[0].id,
      uraianKegiatan: 'Perjalanan Dinas Koordinasi Dapodik & Verval ANBK ke Dinas Pendidikan',
      metodePembayaran: 'TUNAI',
      nominalBruto: 450_000,
      modePpn: 'BEBAS',
      ppnRate: 0,
      applyPph21: false,
      applyPph22: false,
      applyPph23: false,
      rekananBerNpwp: true,
      nominalDpp: 450_000,
      nominalPpn: 0,
      nominalPph21: 0,
      nominalPph22: 0,
      nominalPph23: 0,
      nominalNetto: 450_000,
      pajakSudahDisetor: false,
      tanggalSetorPajak: '',
      rincianItems: [],
      honorariumRows: [],
      sppdDetail: {
        pegawaiId: pegawaiList[0].id,
        namaPegawai: pegawaiList[0].nama,
        nipPegawai: pegawaiList[0].nipNuptk,
        pangkatGolongan: pegawaiList[0].golongan,
        jabatan: pegawaiList[0].jabatan,
        tempatBerangkat: profile.kotaKabupaten,
        tempatTujuan: 'Kantor Dinas Pendidikan Kab/Kota',
        instansiTujuan: 'Dinas Pendidikan & Kebudayaan',
        maksudPerjalanan: 'Koordinasi sinkronisasi data Dapodik, ARKAS, dan persiapan ANBK Tahun Berjalan',
        alatAngkut: 'Kendaraan Roda 4',
        tanggalBerangkat: tx3Date,
        tanggalKembali: tx3Date,
        lamaHari: 1,
        uangHarianPerHari: 250_000,
        biayaTransport: 200_000,
        biayaPenginapan: 0,
        biayaLainnya: 0,
        pejabatTujuanNama: 'Kepala Bidang Pembinaan SD',
        pejabatTujuanJabatan: 'Pejabat Dinas Pendidikan Setempat',
      },
      dokumentasiPhotos: [],
      checklistSpj: {
        ...defaultChecklistForTransactionType('PERJALANAN_DINAS'),
        kuitansi: true,
        suratTugasSppd: true,
        dokumentasi: true,
      },
      letterId: 'SRT-DEMO-ST',
      suratTugasNo: stLetterNo,
      sppdNo: sppdLetterNo,
      spkNo: '',
      suratPengantarNo: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'BOSP-DEMO-4',
      schoolKey,
      nomorBukti: `BKU-${year}-004`,
      tanggalTransaksi: tx4Date,
      tahunAnggaran: year,
      tahapBosp: 'Tahap 1',
      jenisTransaksi: 'KEGIATAN_RAPAT',
      komponenBosp: BOSP_KOMPONEN_LIST[5],
      kodeRekening: '5.1.02.01.01.0052',
      rkasItemId: 'RKAS-DEMO-4',
      rekananId: rekananList[1].id,
      pegawaiId: '',
      uraianKegiatan: 'Konsumsi Rapat Sosialisasi RKAS BOSP Bersama Komite & Wali Murid',
      metodePembayaran: 'TUNAI',
      nominalBruto: 1_250_000,
      modePpn: 'BEBAS',
      ppnRate: 0,
      applyPph21: false,
      applyPph22: false,
      applyPph23: false,
      rekananBerNpwp: false,
      nominalDpp: 1_250_000,
      nominalPpn: 0,
      nominalPph21: 0,
      nominalPph22: 0,
      nominalPph23: 0,
      nominalNetto: 1_250_000,
      pajakSudahDisetor: false,
      tanggalSetorPajak: '',
      rincianItems: [
        {
          id: 'itm-demo-4a',
          namaBarang: 'Snack Kotak Rapat Komite & Wali Murid',
          spesifikasi: '35 Kotak',
          qty: 35,
          satuan: 'Kotak',
          hargaSatuan: 15_000,
          jumlah: 525_000,
        },
        {
          id: 'itm-demo-4b',
          namaBarang: 'Nasi Kotak Makan Siang Rapat Sosialisasi RKAS',
          spesifikasi: '29 Kotak',
          qty: 29,
          satuan: 'Kotak',
          hargaSatuan: 25_000,
          jumlah: 725_000,
        },
      ],
      honorariumRows: [],
      kegiatanRapat: {
        judulKegiatan: 'Rapat Sosialisasi RKAS & Transparansi Dana BOSP Tahap 1',
        hariTanggal: tx4Date,
        waktuTempat: `Pukul 09.00 WIB · Aula ${schoolName}`,
        pimpinanRapat: profile.namaKepalaSekolah,
        notulis: profile.namaBendahara,
        daftarHadir: [
          { id: 'dh-1', nama: profile.namaKepalaSekolah, jabatanUnsur: 'Kepala Sekolah' },
          { id: 'dh-2', nama: profile.namaBendahara, jabatanUnsur: 'Bendahara BOSP' },
          { id: 'dh-3', nama: profile.namaKomiteSekolah, jabatanUnsur: 'Ketua Komite Sekolah' },
          { id: 'dh-4', nama: pegawaiList[0].nama, jabatanUnsur: 'Perwakilan Dewan Guru' },
        ],
        agendaNotulen:
          'Pemaparan alokasi Dana BOSP Tahap 1 per 12 komponen, rencana pengadaan sarana belajar, dan penetapan jadwal pelaporan berkala.',
        hasilKeputusan: 'Komite dan wali murid menyetujui rincian RKAS BOSP Tahun Anggaran berjalan.',
      },
      dokumentasiPhotos: [],
      checklistSpj: {
        ...defaultChecklistForTransactionType('KEGIATAN_RAPAT'),
        kuitansi: true,
        faktur: true,
        daftarHadirNotulen: true,
        dokumentasi: true,
      },
      suratTugasNo: '',
      sppdNo: '',
      spkNo: '',
      suratPengantarNo: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const demoLetters: SuratAgendaEntry[] = [
    {
      id: 'SRT-DEMO-SPK',
      schoolKey,
      jenisSurat: 'KELUAR',
      tahunSurat: year,
      nomorAgenda: 1,
      kodeKlasifikasi: '027',
      nomorSurat: spkLetterNo,
      tanggalSurat: tx1Date,
      tanggalAgenda: tx1Date,
      asalAtauTujuan: rekananList[0].namaToko,
      perihal: 'SPK: Belanja Kertas HVS, Tinta Printer & ATK Operasional Sekolah',
      sifatSurat: 'Biasa',
      disposisiAtauPenandatangan: profile.namaKepalaSekolah,
      ringkasanIsi: 'Surat Pesanan / SPK pengadaan ATK BOSP otomatis tercatat dari SIAPBOS.',
      sumberModul: 'SIAPBOS',
      jenisDokumenSiapbos: 'SPK',
      siapbosTxId: 'BOSP-DEMO-1',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'SRT-DEMO-ST',
      schoolKey,
      jenisSurat: 'KELUAR',
      tahunSurat: year,
      nomorAgenda: 2,
      kodeKlasifikasi: '094',
      nomorSurat: stLetterNo,
      tanggalSurat: tx3Date,
      tanggalAgenda: tx3Date,
      asalAtauTujuan: 'Dinas Pendidikan & Kebudayaan',
      perihal: 'Surat Tugas: Perjalanan Dinas Koordinasi Dapodik & Verval ANBK',
      sifatSurat: 'Penting',
      disposisiAtauPenandatangan: profile.namaKepalaSekolah,
      ringkasanIsi: 'Surat Tugas koordinasi Dapodik & ANBK otomatis tercatat dari SIAPBOS.',
      sumberModul: 'SIAPBOS',
      jenisDokumenSiapbos: 'SURAT_TUGAS',
      siapbosTxId: 'BOSP-DEMO-3',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'SRT-DEMO-SPPD',
      schoolKey,
      jenisSurat: 'KELUAR',
      tahunSurat: year,
      nomorAgenda: 3,
      kodeKlasifikasi: '094',
      nomorSurat: sppdLetterNo,
      tanggalSurat: tx3Date,
      tanggalAgenda: tx3Date,
      asalAtauTujuan: 'Dinas Pendidikan & Kebudayaan',
      perihal: 'SPPD: Perjalanan Dinas Koordinasi Dapodik & Verval ANBK',
      sifatSurat: 'Penting',
      disposisiAtauPenandatangan: profile.namaKepalaSekolah,
      ringkasanIsi: 'SPPD koordinasi Dapodik & ANBK otomatis tercatat dari SIAPBOS.',
      sumberModul: 'SIAPBOS',
      jenisDokumenSiapbos: 'SPPD',
      siapbosTxId: 'BOSP-DEMO-3',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const tempWs: SiapbosCloudWorkspace = {
    ...baseWorkspace,
    updatedAt: nowIso,
    profile,
    pegawaiList,
    rekananList,
    rkasItems,
    transactions: demoTransactions,
    kasClosings: [],
    suratAgenda: [
      ...demoLetters,
      ...baseWorkspace.suratAgenda.filter(
        (s) => !demoLetters.some((d) => d.id === s.id)
      ),
    ],
  };

  const demoLedgers = buildSiapbosLedgers(tempWs);

  return {
    ...tempWs,
    kasClosings: [
      {
        id: `CLS-${year}-1`,
        periodeBulan: 1,
        tahunAnggaran: year,
        tanggalPenutupan: `${year}-01-31`,
        saldoTunaiFisik: demoLedgers.summary.saldoAkhirTunai,
        saldoBankRekening: demoLedgers.summary.saldoAkhirBank,
        catatanPemeriksaan:
          'Penutupan kas Januari 2026: saldo fisik tunai dan saldo bank telah diperiksa sesuai BKU (Selisih Rp0 / Nihil).',
        pecahanUang: [],
        createdAt: nowIso,
      },
    ],
  };
}
