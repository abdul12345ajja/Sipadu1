import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import handler from '../api/index.ts';
import {
  buildSiapbosLedgers,
  calculateHonorariumRow,
  calculateSiapbosTaxes,
  defaultChecklistForTransactionType,
  evaluateSpjCompleteness,
  terbilangRupiah,
} from '../shared/siapbosTypes.ts';
import {
  buildSiapbosDemoWorkspace,
  evaluateSiapbosAuditReadiness,
} from '../src/utils/siapbosDemo.ts';
import {
  createEmptyWorkspace,
  deleteSuratAgendaEntry,
  loadSiapbosWorkspace,
  saveSiapbosTransactionWithCrossSync,
  upsertSuratAgendaEntry,
} from './siapbosService.ts';

function invokeApiHandler(options: {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
}): Promise<{ statusCode: number; json: Record<string, unknown> }> {
  return new Promise((resolve, reject) => {
    const rawBody = options.body !== undefined ? JSON.stringify(options.body) : '';
    const stream = Readable.from(rawBody ? [Buffer.from(rawBody, 'utf8')] : []);
    const req = Object.assign(stream, {
      method: options.method,
      url: options.url,
      headers: {
        'content-type': 'application/json',
      },
    });

    let statusCode = 200;
    const chunks: Buffer[] = [];
    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(val: number) {
        statusCode = val;
      },
      setHeader() {
        return this;
      },
      end(chunk?: unknown) {
        if (chunk !== undefined && chunk !== null) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        }
        const text = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ statusCode, json: text ? JSON.parse(text) : {} });
        } catch (err) {
          reject(err);
        }
      },
    };

    void handler(req as never, res as never).catch(reject);
  });
}

test('calculateSiapbosTaxes accurately computes PPN inclusive/exclusive, PPh 22 (> 2jt), PPh 23, and Honorarium PPh 21', () => {
  // 1. PPN 11% inclusive + PPh 22 (1.5% NPWP) above Rp 2.000.000
  const barangTax = calculateSiapbosTaxes({
    jenisTransaksi: 'BELANJA_BARANG',
    nominalBruto: 3330000,
    modePpn: 'INCLUSIVE',
    ppnRate: 11,
    applyPph21: false,
    applyPph22: true,
    applyPph23: false,
    rekananBerNpwp: true,
  });
  assert.equal(barangTax.nominalDpp, 3000000);
  assert.equal(barangTax.nominalPpn, 330000);
  assert.equal(barangTax.nominalPph22, 45000);
  assert.equal(barangTax.nominalNetto, 3330000 - 330000 - 45000);

  // 2. Non-NPWP PPh 22 doubles to 3%
  const barangNonNpwp = calculateSiapbosTaxes({
    jenisTransaksi: 'BELANJA_BARANG',
    nominalBruto: 3330000,
    modePpn: 'INCLUSIVE',
    ppnRate: 11,
    applyPph21: false,
    applyPph22: true,
    applyPph23: false,
    rekananBerNpwp: false,
  });
  assert.equal(barangNonNpwp.nominalPph22, 90000);

  // 3. PPN 12% exclusive
  const exclusiveTax = calculateSiapbosTaxes({
    jenisTransaksi: 'BELANJA_BARANG',
    nominalBruto: 1000000,
    modePpn: 'EXCLUSIVE',
    ppnRate: 12,
    applyPph21: false,
    applyPph22: false,
    applyPph23: false,
    rekananBerNpwp: true,
  });
  assert.equal(exclusiveTax.nominalDpp, 1000000);
  assert.equal(exclusiveTax.nominalPpn, 120000);
  assert.equal(exclusiveTax.nominalBruto, 1120000);

  // 4. PPh 23 Jasa 2% NPWP vs 4% Non-NPWP
  const jasaNpwp = calculateSiapbosTaxes({
    jenisTransaksi: 'JASA_PEMELIHARAAN',
    nominalBruto: 1500000,
    modePpn: 'BEBAS',
    ppnRate: 0,
    applyPph21: false,
    applyPph22: false,
    applyPph23: true,
    rekananBerNpwp: true,
  });
  assert.equal(jasaNpwp.nominalPph23, 30000);

  // 5. Honorarium Gol II (0%), Gol III (5%), Gol IV (15%), Non-ASN (2.5% NPWP / 3% non-NPWP)
  const r2 = calculateHonorariumRow({
    id: 'h2',
    pegawaiId: 'pgw-2',
    nama: 'Staf',
    nipNuptk: '199001012020121001',
    jabatan: 'TU',
    golongan: 'II/c',
    statusAsn: 'ASN',
    hasNpwp: true,
    noRekening: '001',
    volumeLabel: '1 Bulan',
    jumlahBruto: 500000,
  });
  const r3 = calculateHonorariumRow({
    id: 'h3',
    pegawaiId: 'pgw-3',
    nama: 'Guru A',
    nipNuptk: '198801012015011002',
    jabatan: 'Panitia',
    golongan: 'III/b',
    statusAsn: 'ASN',
    hasNpwp: true,
    noRekening: '002',
    volumeLabel: '2 Kali',
    jumlahBruto: 500000,
  });
  const r4 = calculateHonorariumRow({
    id: 'h4',
    pegawaiId: 'pgw-4',
    nama: 'KS',
    nipNuptk: '197501012000031001',
    jabatan: 'Penanggung Jawab',
    golongan: 'IV/a',
    statusAsn: 'ASN',
    hasNpwp: true,
    noRekening: '003',
    volumeLabel: '1 Bulan',
    jumlahBruto: 1000000,
  });
  assert.equal(r2.tarifPph21Persen, 0);
  assert.equal(r3.tarifPph21Persen, 5);
  assert.equal(r3.potonganPph21, 25000);
  assert.equal(r4.potonganPph21, 150000);
});

test('terbilangRupiah and evaluateSpjCompleteness produce accurate Indonesian text and readiness score', () => {
  assert.equal(terbilangRupiah(0), 'Nol Rupiah');
  assert.equal(terbilangRupiah(3330000), 'Tiga Juta Tiga Ratus Tiga Puluh Ribu Rupiah');

  const checklist = defaultChecklistForTransactionType('BELANJA_BARANG');
  const fullSummary = evaluateSpjCompleteness({
    id: 'tx-1',
    schoolKey: 'npsn-12345678',
    nomorBukti: 'BKU-001',
    tanggalTransaksi: '2026-04-12',
    tahunAnggaran: 2026,
    tahapBosp: 'Tahap 1',
    jenisTransaksi: 'BELANJA_BARANG',
    komponenBosp: '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
    kodeRekening: '5.1.02.01.01.0024',
    rkasItemId: '',
    rekananId: '',
    pegawaiId: '',
    uraianKegiatan: 'Belanja ATK',
    metodePembayaran: 'TUNAI',
    nominalBruto: 1000000,
    modePpn: 'BEBAS',
    ppnRate: 0,
    applyPph21: false,
    applyPph22: false,
    applyPph23: false,
    rekananBerNpwp: true,
    nominalDpp: 1000000,
    nominalPpn: 0,
    nominalPph21: 0,
    nominalPph22: 0,
    nominalPph23: 0,
    nominalNetto: 1000000,
    pajakSudahDisetor: true,
    tanggalSetorPajak: '2026-04-13',
    rincianItems: [],
    honorariumRows: [],
    dokumentasiPhotos: [],
    checklistSpj: {
      ...checklist,
      kuitansi: true,
      spk: true,
      faktur: true,
      bapbBast: true,
      spmu: true,
      dokumentasi: true,
    },
    suratTugasNo: '',
    sppdNo: '',
    spkNo: '',
    suratPengantarNo: '',
    createdAt: '2026-04-12T00:00:00Z',
    updatedAt: '2026-04-12T00:00:00Z',
  });
  assert.equal(fullSummary.percent, 100);
  assert.equal(fullSummary.completedCount, fullSummary.totalCount);
});

test('upsertSuratAgendaEntry, saveSiapbosTransactionWithCrossSync, and buildSiapbosLedgers synchronize sequentially across modules', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sipadu-siapbos-test-'));
  const env = { ...process.env, SIAPBOS_DATA_DIR: tempDir } as NodeJS.ProcessEnv;
  const schoolKey = 'npsn-20269999';

  try {
    // 1. Operator saves manual Surat Keluar (#1 in 2026) with arsipUrl + isiSuratResmi and Surat Masuk (#1 in 2026)
    const manualKeluar = await upsertSuratAgendaEntry(
      schoolKey,
      {
        jenisSurat: 'KELUAR',
        kodeKlasifikasi: '421',
        tanggalSurat: '2026-04-02',
        asalAtauTujuan: 'Dinas Pendidikan Kab. Bekasi',
        perihal: 'Undangan Rapat Komite',
        isiSuratResmi: 'Dengan hormat, kami mengundang Bapak/Ibu menghadiri rapat komite.',
        arsipUrl: 'https://drive.google.com/file/d/sample-surat-komite/view',
      },
      env
    );
    assert.equal(manualKeluar.entry.nomorAgenda, 1);
    assert.equal(manualKeluar.entry.sumberModul, 'OPERATOR');
    assert.equal(
      manualKeluar.entry.isiSuratResmi,
      'Dengan hormat, kami mengundang Bapak/Ibu menghadiri rapat komite.'
    );
    assert.equal(
      manualKeluar.entry.arsipUrl,
      'https://drive.google.com/file/d/sample-surat-komite/view'
    );

    const manualMasuk = await upsertSuratAgendaEntry(
      schoolKey,
      {
        jenisSurat: 'MASUK',
        kodeKlasifikasi: '900',
        nomorSurat: '900/112/DISDIK/2026',
        tanggalSurat: '2026-04-03',
        asalAtauTujuan: 'Kemendikdasmen',
        perihal: 'Juknis BOSP 2026',
      },
      env
    );
    assert.equal(manualMasuk.entry.nomorAgenda, 1);

    // 2. SIAPBOS transaction auto-registers SPK + PENGANTAR_SPJ -> must get seq #2 & #3 on Surat Keluar and bind letterId!
    const txRes = await saveSiapbosTransactionWithCrossSync(
      schoolKey,
      {
        tanggalTransaksi: '2026-04-15',
        tanggalKirim: '2026-04-18',
        tahunAnggaran: 2026,
        tahapBosp: 'Tahap 1',
        jenisTransaksi: 'BELANJA_BARANG',
        uraianKegiatan: 'Pengadaan Printer Laser Sekolah',
        metodePembayaran: 'BANK',
        nominalBruto: 3330000,
        modePpn: 'INCLUSIVE',
        ppnRate: 11,
        applyPph22: true,
        rekananBerNpwp: true,
        pajakSudahDisetor: true,
        tanggalSetorPajak: '2026-04-16',
        autoRegisterLetters: {
          SPK: true,
          PENGANTAR_SPJ: true,
        },
      },
      env
    );

    assert.ok(txRes.transaction.spkNo);
    assert.ok(txRes.transaction.suratPengantarNo);
    assert.ok(txRes.transaction.letterId);
    assert.equal(txRes.transaction.tanggalKirim, '2026-04-18');
    assert.equal(txRes.registeredNumbers.length, 2);

    const siapbosLetters = txRes.workspace.suratAgenda.filter(
      (s) => s.sumberModul === 'SIAPBOS' && s.jenisSurat === 'KELUAR'
    );
    assert.equal(siapbosLetters.length, 2);
    assert.ok(siapbosLetters.some((s) => s.id === txRes.transaction.letterId));
    const agendaNumbers = siapbosLetters.map((s) => s.nomorAgenda).sort((a, b) => a - b);
    assert.deepEqual(agendaNumbers, [2, 3]);

    // 3. Re-saving the same transaction keeps existing letter numbers instead of duplicating
    const txResUpdate = await saveSiapbosTransactionWithCrossSync(
      schoolKey,
      {
        ...txRes.transaction,
        uraianKegiatan: 'Pengadaan Printer Laser Sekolah (Revisi)',
        autoRegisterLetters: {
          SPK: true,
          PENGANTAR_SPJ: true,
        },
      },
      env
    );
    assert.equal(
      txResUpdate.workspace.suratAgenda.filter((s) => s.sumberModul === 'SIAPBOS').length,
      2
    );

    // 4. Ledger calculation builds BKU, Pembantu Bank, Pembantu Pajak & Realisasi
    const ledgers = buildSiapbosLedgers({
      ...txResUpdate.workspace,
      profile: {
        ...txResUpdate.workspace.profile,
        penerimaanTahap1: 50000000,
        saldoAwalBank: 1000000,
        noSkPemeriksa: '800/015/SK-BOSP/2026',
      },
    });
    assert.ok(ledgers.bkuRows.length >= 4); // Saldo awal + Terima Tahap 1 + Belanja + Pungut + Setor Pajak
    assert.equal(ledgers.summary.totalBelanjaBruto, 3330000);
    assert.equal(ledgers.summary.totalPajakTerpungut, 330000 + 45000);
    assert.equal(ledgers.summary.totalPajakDisetor, 330000 + 45000);

    // 5. Delete works cleanly
    const deleted = await deleteSuratAgendaEntry(schoolKey, manualMasuk.entry.id, env);
    assert.equal(deleted.suratAgenda.some((s) => s.id === manualMasuk.entry.id), false);

    const loaded = await loadSiapbosWorkspace(schoolKey, env);
    assert.equal(loaded.workspace.transactions.length, 1);
    assert.equal(loaded.workspace.transactions[0]?.tanggalKirim, '2026-04-18');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('SIAPBOS & Operator Surat API routes work end-to-end through api/index.ts', async () => {
  const schoolKey = `npsn-api-${Date.now().toString().slice(-6)}`;
  const tempFile = path.resolve(process.cwd(), '.data', 'siapbos', `${schoolKey}.json`);

  try {
    const getRes = await invokeApiHandler({
      method: 'GET',
      url: `/api/siapbos/workspace?schoolKey=${encodeURIComponent(schoolKey)}`,
    });
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.json.ok, true);

    const suratRes = await invokeApiHandler({
      method: 'POST',
      url: '/api/operator/surat/save',
      body: {
        schoolKey,
        entry: {
          jenisSurat: 'MASUK',
          kodeKlasifikasi: '421',
          nomorSurat: '421/009/DINAS/2026',
          tanggalSurat: '2026-05-01',
          asalAtauTujuan: 'Dinas Pendidikan',
          perihal: 'Pemberitahuan Asesmen',
        },
      },
    });
    assert.equal(suratRes.statusCode, 200);
    assert.equal(suratRes.json.ok, true);

    const txRes = await invokeApiHandler({
      method: 'POST',
      url: '/api/siapbos/transaction/save',
      body: {
        schoolKey,
        transaction: {
          tanggalTransaksi: '2026-05-02',
          jenisTransaksi: 'PERJALANAN_DINAS',
          uraianKegiatan: 'Konsultasi Penyusunan RKAS',
          metodePembayaran: 'TUNAI',
          nominalBruto: 450000,
          autoRegisterLetters: { SURAT_TUGAS: true, SPPD: true },
        },
      },
    });
    assert.equal(txRes.statusCode, 200);
    assert.equal(txRes.json.ok, true);

    const listRes = await invokeApiHandler({
      method: 'GET',
      url: `/api/operator/surat/list?schoolKey=${encodeURIComponent(schoolKey)}`,
    });
    assert.equal(listRes.statusCode, 200);
    const listData = listRes.json.data as { suratAgenda: unknown[] };
    assert.equal(listData.suratAgenda.length, 3);
  } finally {
    if (fs.existsSync(tempFile)) {
      fs.rmSync(tempFile, { force: true });
    }
  }
});

test('buildSiapbosDemoWorkspace produces 100% audit-ready state and evaluateSiapbosAuditReadiness catches missing PPh 22', () => {
  const emptyWs = createEmptyWorkspace('npsn-99998888');
  const emptyAudit = evaluateSiapbosAuditReadiness(emptyWs);
  assert.equal(emptyAudit.isAuditReady, false);
  assert.ok(emptyAudit.findings.some((f) => f.id === 'audit-profile'));
  assert.ok(emptyAudit.findings.some((f) => f.id === 'audit-tx-empty'));

  const demoWs = buildSiapbosDemoWorkspace(emptyWs);
  assert.equal(demoWs.transactions.length, 4);
  assert.equal(demoWs.rkasItems.length, 4);
  assert.equal(demoWs.kasClosings.length, 1);

  const demoAudit = evaluateSiapbosAuditReadiness(demoWs);
  assert.equal(demoAudit.isAuditReady, true);
  assert.equal(demoAudit.readyCount, demoAudit.totalChecks);

  const brokenPphWs = {
    ...demoWs,
    transactions: demoWs.transactions.map((t, idx) =>
      idx === 0 ? { ...t, nominalBruto: 2500000, nominalPph22: 0, nominalPph23: 0 } : t
    ),
  };
  const brokenAudit = evaluateSiapbosAuditReadiness(brokenPphWs);
  assert.equal(brokenAudit.isAuditReady, false);
  assert.ok(brokenAudit.findings.some((f) => f.id === 'audit-pph22'));
});
