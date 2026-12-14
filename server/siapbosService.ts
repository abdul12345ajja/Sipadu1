import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  buildOfficialLetterNumber,
  calculateHonorariumRow,
  calculateSiapbosTaxes,
  defaultChecklistForTransactionType,
  type BospTransactionType,
  type SiapbosCloudWorkspace,
  type SiapbosLetterType,
  type SiapbosTransaction,
  type SuratAgendaEntry,
  type SuratJenis,
} from '../shared/siapbosTypes.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { kvGetJson, kvSetJson } from './_qrisShared.js';

const SIAPBOS_TTL_SECONDS = 365 * 24 * 60 * 60;

export function normalizeSchoolSyncKey(rawKey: unknown): string {
  const clean = String(rawKey ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9:_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || 'default-school';
}

function resolveWorkspaceFilePath(schoolKey: string, env: NodeJS.ProcessEnv = process.env): string {
  const safeFile = `${schoolKey.replace(/[^a-z0-9_-]/gi, '_')}.json`;
  const customDir = String(env.SIAPBOS_DATA_DIR || '').trim();
  if (customDir) return path.join(customDir, safeFile);
  if (env.VERCEL || env.NOW_REGION) {
    return path.join(os.tmpdir(), 'sipadu-siapbos', safeFile);
  }
  return path.resolve(process.cwd(), '.data', 'siapbos', safeFile);
}

export function createEmptyWorkspace(schoolKey: string): SiapbosCloudWorkspace {
  const year = new Date().getFullYear();
  return {
    schoolKey,
    updatedAt: new Date().toISOString(),
    profile: {
      schoolKey,
      npsn: '',
      namaSekolah: '',
      jenjang: 'SD',
      alamatSekolah: '',
      kotaKabupaten: '',
      provinsi: '',
      tahunAnggaran: year,
      tahapAktif: 'Tahap 1',
      paguBosTahunan: 0,
      penerimaanTahap1: 0,
      penerimaanTahap2: 0,
      saldoAwalTunai: 0,
      saldoAwalBank: 0,
      namaKepalaSekolah: '',
      nipKepalaSekolah: '',
      namaBendahara: '',
      nipBendahara: '',
      namaPengurusBarang: '',
      nipPengurusBarang: '',
      noSkPemeriksa: '',
      namaKomiteSekolah: '',
      kodeSingkatSurat: 'SEK',
    },
    pegawaiList: [],
    rekananList: [],
    rkasItems: [],
    transactions: [],
    kasClosings: [],
    suratAgenda: [],
  };
}

function readLocalWorkspace(schoolKey: string, env: NodeJS.ProcessEnv = process.env): SiapbosCloudWorkspace | null {
  try {
    const filePath = resolveWorkspaceFilePath(schoolKey, env);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SiapbosCloudWorkspace>;
    const empty = createEmptyWorkspace(schoolKey);
    return {
      ...empty,
      ...parsed,
      schoolKey,
      profile: { ...empty.profile, ...(parsed.profile || {}), schoolKey },
      pegawaiList: Array.isArray(parsed.pegawaiList) ? parsed.pegawaiList : [],
      rekananList: Array.isArray(parsed.rekananList) ? parsed.rekananList : [],
      rkasItems: Array.isArray(parsed.rkasItems) ? parsed.rkasItems : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      kasClosings: Array.isArray(parsed.kasClosings) ? parsed.kasClosings : [],
      suratAgenda: Array.isArray(parsed.suratAgenda) ? parsed.suratAgenda : [],
    };
  } catch {
    return null;
  }
}

function writeLocalWorkspace(workspace: SiapbosCloudWorkspace, env: NodeJS.ProcessEnv = process.env): boolean {
  try {
    const filePath = resolveWorkspaceFilePath(workspace.schoolKey, env);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(workspace, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
    return true;
  } catch {
    return false;
  }
}

export async function loadSiapbosWorkspace(
  rawSchoolKey: unknown,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ workspace: SiapbosCloudWorkspace; storageMode: 'cloud_kv' | 'server_file' }> {
  const schoolKey = normalizeSchoolSyncKey(rawSchoolKey);
  const kvKey = `siapbos_ws:${schoolKey}`;
  const kvData = (await kvGetJson(kvKey, env)) as SiapbosCloudWorkspace | null;
  const localData = readLocalWorkspace(schoolKey, env);

  if (kvData && localData) {
    const kvTime = Date.parse(kvData.updatedAt || '') || 0;
    const localTime = Date.parse(localData.updatedAt || '') || 0;
    const chosen = kvTime >= localTime ? kvData : localData;
    const empty = createEmptyWorkspace(schoolKey);
    return {
      workspace: {
        ...empty,
        ...chosen,
        schoolKey,
        profile: { ...empty.profile, ...(chosen.profile || {}), schoolKey },
      },
      storageMode: 'cloud_kv',
    };
  }

  if (kvData) {
    writeLocalWorkspace(kvData, env);
    const empty = createEmptyWorkspace(schoolKey);
    return {
      workspace: {
        ...empty,
        ...kvData,
        schoolKey,
        profile: { ...empty.profile, ...(kvData.profile || {}), schoolKey },
      },
      storageMode: 'cloud_kv',
    };
  }

  if (localData) {
    return { workspace: localData, storageMode: 'server_file' };
  }

  return { workspace: createEmptyWorkspace(schoolKey), storageMode: 'server_file' };
}

export async function persistSiapbosWorkspace(
  workspace: SiapbosCloudWorkspace,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ workspace: SiapbosCloudWorkspace; cloudSynced: boolean }> {
  const stamped: SiapbosCloudWorkspace = {
    ...workspace,
    schoolKey: normalizeSchoolSyncKey(workspace.schoolKey),
    updatedAt: new Date().toISOString(),
  };
  writeLocalWorkspace(stamped, env);
  const kvSynced = await kvSetJson(`siapbos_ws:${stamped.schoolKey}`, stamped, SIAPBOS_TTL_SECONDS, env);
  return { workspace: stamped, cloudSynced: kvSynced };
}

export async function saveFullSiapbosWorkspace(
  rawSchoolKey: unknown,
  payload: Partial<SiapbosCloudWorkspace>,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ workspace: SiapbosCloudWorkspace; cloudSynced: boolean }> {
  const { workspace: existing } = await loadSiapbosWorkspace(rawSchoolKey, env);
  const merged: SiapbosCloudWorkspace = {
    ...existing,
    profile: payload.profile
      ? { ...existing.profile, ...payload.profile, schoolKey: existing.schoolKey }
      : existing.profile,
    pegawaiList: Array.isArray(payload.pegawaiList) ? payload.pegawaiList : existing.pegawaiList,
    rekananList: Array.isArray(payload.rekananList) ? payload.rekananList : existing.rekananList,
    rkasItems: Array.isArray(payload.rkasItems) ? payload.rkasItems : existing.rkasItems,
    transactions: Array.isArray(payload.transactions) ? payload.transactions : existing.transactions,
    kasClosings: Array.isArray(payload.kasClosings) ? payload.kasClosings : existing.kasClosings,
    suratAgenda: Array.isArray(payload.suratAgenda) ? payload.suratAgenda : existing.suratAgenda,
    updatedAt: new Date().toISOString(),
  };
  return persistSiapbosWorkspace(merged, env);
}

export function getNextSuratAgendaNumber(
  agenda: SuratAgendaEntry[],
  jenisSurat: SuratJenis,
  tahunSurat: number
): number {
  const maxNo = agenda
    .filter((item) => item.jenisSurat === jenisSurat && item.tahunSurat === tahunSurat)
    .reduce((max, item) => Math.max(max, Number(item.nomorAgenda) || 0), 0);
  return maxNo + 1;
}

export async function upsertSuratAgendaEntry(
  rawSchoolKey: unknown,
  input: Partial<SuratAgendaEntry>,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ entry: SuratAgendaEntry; suratAgenda: SuratAgendaEntry[]; cloudSynced: boolean }> {
  const { workspace } = await loadSiapbosWorkspace(rawSchoolKey, env);
  const jenisSurat: SuratJenis = input.jenisSurat === 'MASUK' ? 'MASUK' : 'KELUAR';
  const tanggalSurat = String(input.tanggalSurat || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const tanggalAgenda = String(input.tanggalAgenda || tanggalSurat).slice(0, 10);
  const tahunSurat = Number(tanggalSurat.slice(0, 4)) || new Date().getFullYear();
  const asalAtauTujuan = String(input.asalAtauTujuan ?? '').trim();
  const perihal = String(input.perihal ?? '').trim();

  if (!asalAtauTujuan || !perihal) {
    throw new FriendlyApiError(
      'Asal/Tujuan surat dan Perihal wajib diisi sebelum menyimpan ke Buku Agenda.',
      400,
      false,
      'VALIDATION_400'
    );
  }

  const existingIdx = input.id ? workspace.suratAgenda.findIndex((s) => s.id === input.id) : -1;
  const nowIso = new Date().toISOString();
  const kodeKlasifikasi = String(input.kodeKlasifikasi || '421').trim();
  const nomorAgenda =
    existingIdx >= 0
      ? workspace.suratAgenda[existingIdx].nomorAgenda
      : Number(input.nomorAgenda) > 0
        ? Math.round(Number(input.nomorAgenda))
        : getNextSuratAgendaNumber(workspace.suratAgenda, jenisSurat, tahunSurat);

  const rawNomorSurat = String(input.nomorSurat ?? '').trim();
  const nomorSurat =
    rawNomorSurat ||
    buildOfficialLetterNumber({
      kodeKlasifikasi,
      nomorAgenda,
      kodeSingkatSekolah: workspace.profile.kodeSingkatSurat || 'SEK',
      tanggalSurat,
    });

  const entry: SuratAgendaEntry = {
    id:
      existingIdx >= 0
        ? workspace.suratAgenda[existingIdx].id
        : `SRT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    schoolKey: workspace.schoolKey,
    jenisSurat,
    tahunSurat,
    nomorAgenda,
    kodeKlasifikasi,
    nomorSurat,
    tanggalSurat,
    tanggalAgenda,
    asalAtauTujuan,
    perihal,
    sifatSurat:
      input.sifatSurat === 'Penting' ||
      input.sifatSurat === 'Segera' ||
      input.sifatSurat === 'Rahasia'
        ? input.sifatSurat
        : 'Biasa',
    disposisiAtauPenandatangan: String(
      input.disposisiAtauPenandatangan ||
        (jenisSurat === 'KELUAR' ? workspace.profile.namaKepalaSekolah || 'Kepala Sekolah' : 'Kepala Sekolah')
    ).trim(),
    ringkasanIsi: String(input.ringkasanIsi ?? '').trim(),
    sumberModul: input.sumberModul === 'SIAPBOS' ? 'SIAPBOS' : 'OPERATOR',
    jenisDokumenSiapbos: input.jenisDokumenSiapbos,
    siapbosTxId: input.siapbosTxId,
    lampiranNama: String(input.lampiranNama ?? '').trim(),
    arsipUrl: String(input.arsipUrl ?? '').trim(),
    isiSuratResmi: String(input.isiSuratResmi ?? '').trim(),
    createdAt: existingIdx >= 0 ? workspace.suratAgenda[existingIdx].createdAt : nowIso,
    updatedAt: nowIso,
  };

  const nextAgenda =
    existingIdx >= 0
      ? workspace.suratAgenda.map((item, idx) => (idx === existingIdx ? entry : item))
      : [entry, ...workspace.suratAgenda];

  const saved = await persistSiapbosWorkspace({ ...workspace, suratAgenda: nextAgenda }, env);
  return {
    entry,
    suratAgenda: saved.workspace.suratAgenda,
    cloudSynced: saved.cloudSynced,
  };
}

export async function deleteSuratAgendaEntry(
  rawSchoolKey: unknown,
  entryId: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ suratAgenda: SuratAgendaEntry[]; cloudSynced: boolean }> {
  const { workspace } = await loadSiapbosWorkspace(rawSchoolKey, env);
  const nextAgenda = workspace.suratAgenda.filter((item) => item.id !== entryId);
  const saved = await persistSiapbosWorkspace({ ...workspace, suratAgenda: nextAgenda }, env);
  return { suratAgenda: saved.workspace.suratAgenda, cloudSynced: saved.cloudSynced };
}

function registerOrSyncSiapbosLetter(params: {
  workspace: SiapbosCloudWorkspace;
  txId: string;
  letterType: SiapbosLetterType;
  requestedNumber: string;
  tanggalSurat: string;
  tujuan: string;
  perihal: string;
}): { letterId: string; nomorSurat: string; agenda: SuratAgendaEntry[] } {
  const { workspace, txId, letterType, requestedNumber, tanggalSurat, tujuan, perihal } = params;
  const tahunSurat = Number(tanggalSurat.slice(0, 4)) || new Date().getFullYear();
  const kodeByType: Record<SiapbosLetterType, { kode: string; suffix: string; label: string }> = {
    SURAT_TUGAS: { kode: '094', suffix: 'ST', label: 'Surat Tugas' },
    SPPD: { kode: '094', suffix: 'SPPD', label: 'SPPD' },
    SPK: { kode: '027', suffix: 'SPK-BOS', label: 'SPK / Surat Pesanan' },
    PENGANTAR_SPJ: { kode: '900', suffix: 'SPJ-BOS', label: 'Surat Pengantar SPJ' },
  };
  const cfg = cfgForLetter(kodeByType, letterType);
  const existingIdx = workspace.suratAgenda.findIndex(
    (s) => s.jenisSurat === 'KELUAR' && s.siapbosTxId === txId && s.jenisDokumenSiapbos === letterType
  );
  const nowIso = new Date().toISOString();

  if (existingIdx >= 0) {
    const prev = workspace.suratAgenda[existingIdx];
    const finalNo = requestedNumber.trim() || prev.nomorSurat;
    const updated: SuratAgendaEntry = {
      ...prev,
      nomorSurat: finalNo,
      tanggalSurat,
      tanggalAgenda: tanggalSurat,
      asalAtauTujuan: tujuan || prev.asalAtauTujuan,
      perihal: perihal || prev.perihal,
      updatedAt: nowIso,
    };
    const nextAgenda = workspace.suratAgenda.map((item, idx) => (idx === existingIdx ? updated : item));
    return { letterId: updated.id, nomorSurat: finalNo, agenda: nextAgenda };
  }

  const nextNo = getNextSuratAgendaNumber(workspace.suratAgenda, 'KELUAR', tahunSurat);
  const finalNo =
    requestedNumber.trim() ||
    buildOfficialLetterNumber({
      kodeKlasifikasi: cfg.kode,
      nomorAgenda: nextNo,
      kodeSingkatSekolah: workspace.profile.kodeSingkatSurat || 'SEK',
      tanggalSurat,
      suffix: cfg.suffix,
    });

  const newEntry: SuratAgendaEntry = {
    id: `SRT-BOS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    schoolKey: workspace.schoolKey,
    jenisSurat: 'KELUAR',
    tahunSurat,
    nomorAgenda: nextNo,
    kodeKlasifikasi: cfg.kode,
    nomorSurat: finalNo,
    tanggalSurat,
    tanggalAgenda: tanggalSurat,
    asalAtauTujuan: tujuan || 'Rekanan / Instansi Terkait',
    perihal: `${cfg.label}: ${perihal}`,
    sifatSurat: 'Biasa',
    disposisiAtauPenandatangan: workspace.profile.namaKepalaSekolah || 'Kepala Sekolah',
    ringkasanIsi: `Tercatat otomatis dari modul SIAPBOS (${cfg.label}).`,
    sumberModul: 'SIAPBOS',
    jenisDokumenSiapbos: letterType,
    siapbosTxId: txId,
    lampiranNama: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    letterId: newEntry.id,
    nomorSurat: finalNo,
    agenda: [newEntry, ...workspace.suratAgenda],
  };
}

function cfgForLetter(
  map: Record<SiapbosLetterType, { kode: string; suffix: string; label: string }>,
  type: SiapbosLetterType
) {
  return map[type];
}

export async function saveSiapbosTransactionWithCrossSync(
  rawSchoolKey: unknown,
  input: Partial<SiapbosTransaction> & {
    autoRegisterLetters?: Partial<Record<SiapbosLetterType, boolean>>;
  },
  env: NodeJS.ProcessEnv = process.env
): Promise<{
  transaction: SiapbosTransaction;
  workspace: SiapbosCloudWorkspace;
  cloudSynced: boolean;
  registeredNumbers: string[];
}> {
  const { workspace } = await loadSiapbosWorkspace(rawSchoolKey, env);
  const uraianKegiatan = String(input.uraianKegiatan ?? '').trim();
  if (!uraianKegiatan) {
    throw new FriendlyApiError('Uraian kegiatan/transaksi wajib diisi.', 400, false, 'VALIDATION_400');
  }

  const tanggalTransaksi = String(input.tanggalTransaksi || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const jenisTransaksi: BospTransactionType =
    input.jenisTransaksi === 'JASA_PEMELIHARAAN' ||
    input.jenisTransaksi === 'HONORARIUM' ||
    input.jenisTransaksi === 'PERJALANAN_DINAS' ||
    input.jenisTransaksi === 'KEGIATAN_RAPAT'
      ? input.jenisTransaksi
      : 'BELANJA_BARANG';

  const existingIdx = input.id ? workspace.transactions.findIndex((t) => t.id === input.id) : -1;
  const txId =
    existingIdx >= 0
      ? workspace.transactions[existingIdx].id
      : `BOSP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const honorRows = Array.isArray(input.honorariumRows)
    ? input.honorariumRows.map((r) => calculateHonorariumRow(r))
    : [];

  const rincianItems = Array.isArray(input.rincianItems) ? input.rincianItems : [];
  const itemsTotal = rincianItems.reduce((sum, item) => sum + Math.max(0, Math.round(item.jumlah || 0)), 0);
  const honorTotal = honorRows.reduce((sum, r) => sum + Math.max(0, Math.round(r.jumlahBruto || 0)), 0);
  const sppdTotal = input.sppdDetail
    ? Math.max(
        0,
        Math.round(
          (Number(input.sppdDetail.lamaHari) || 1) * (Number(input.sppdDetail.uangHarianPerHari) || 0) +
            (Number(input.sppdDetail.biayaTransport) || 0) +
            (Number(input.sppdDetail.biayaPenginapan) || 0) +
            (Number(input.sppdDetail.biayaLainnya) || 0)
        )
      )
    : 0;

  const nominalBrutoInput =
    Number(input.nominalBruto) > 0
      ? Math.round(Number(input.nominalBruto))
      : itemsTotal > 0
        ? itemsTotal
        : honorTotal > 0
          ? honorTotal
          : sppdTotal;

  const taxResult = calculateSiapbosTaxes({
    jenisTransaksi,
    nominalBruto: nominalBrutoInput,
    modePpn:
      input.modePpn === 'EXCLUSIVE' || input.modePpn === 'BEBAS' ? input.modePpn : 'INCLUSIVE',
    ppnRate: input.ppnRate === 0 || input.ppnRate === 12 ? input.ppnRate : 11,
    applyPph21: Boolean(input.applyPph21),
    applyPph22: Boolean(input.applyPph22),
    applyPph23: Boolean(input.applyPph23),
    rekananBerNpwp: input.rekananBerNpwp !== false,
    honorariumRows: honorRows,
    pph21RateOverride: input.pph21RateOverride,
  });

  const rekanan = workspace.rekananList.find((r) => r.id === input.rekananId);
  const pegawai = workspace.pegawaiList.find((p) => p.id === input.pegawaiId);
  const defaultTujuan =
    rekanan?.namaToko ||
    input.sppdDetail?.instansiTujuan ||
    pegawai?.nama ||
    'Pihak Terkait / Dinas Pendidikan';

  let workingWorkspace: SiapbosCloudWorkspace = { ...workspace };
  const registeredNumbers: string[] = [];

  let suratTugasNo = String(input.suratTugasNo ?? '').trim();
  let sppdNo = String(input.sppdNo ?? '').trim();
  let spkNo = String(input.spkNo ?? '').trim();
  let suratPengantarNo = String(input.suratPengantarNo ?? '').trim();
  let primaryLetterId = String(input.letterId ?? '').trim();

  const autoMap = input.autoRegisterLetters ?? {};
  const shouldRegSt = Boolean(autoMap.SURAT_TUGAS) || Boolean(suratTugasNo);
  const shouldRegSppd = Boolean(autoMap.SPPD) || Boolean(sppdNo);
  const shouldRegSpk = Boolean(autoMap.SPK) || Boolean(spkNo);
  const shouldRegPengantar = Boolean(autoMap.PENGANTAR_SPJ) || Boolean(suratPengantarNo);

  if (shouldRegSt) {
    const synced = registerOrSyncSiapbosLetter({
      workspace: workingWorkspace,
      txId,
      letterType: 'SURAT_TUGAS',
      requestedNumber: suratTugasNo,
      tanggalSurat: tanggalTransaksi,
      tujuan: input.sppdDetail?.instansiTujuan || defaultTujuan,
      perihal: uraianKegiatan,
    });
    suratTugasNo = synced.nomorSurat;
    if (!primaryLetterId) primaryLetterId = synced.letterId;
    workingWorkspace = { ...workingWorkspace, suratAgenda: synced.agenda };
    registeredNumbers.push(`Surat Tugas: ${suratTugasNo}`);
  }

  if (shouldRegSppd) {
    const synced = registerOrSyncSiapbosLetter({
      workspace: workingWorkspace,
      txId,
      letterType: 'SPPD',
      requestedNumber: sppdNo,
      tanggalSurat: tanggalTransaksi,
      tujuan: input.sppdDetail?.instansiTujuan || defaultTujuan,
      perihal: uraianKegiatan,
    });
    sppdNo = synced.nomorSurat;
    if (!primaryLetterId) primaryLetterId = synced.letterId;
    workingWorkspace = { ...workingWorkspace, suratAgenda: synced.agenda };
    registeredNumbers.push(`SPPD: ${sppdNo}`);
  }

  if (shouldRegSpk) {
    const synced = registerOrSyncSiapbosLetter({
      workspace: workingWorkspace,
      txId,
      letterType: 'SPK',
      requestedNumber: spkNo,
      tanggalSurat: tanggalTransaksi,
      tujuan: rekanan?.namaToko || defaultTujuan,
      perihal: uraianKegiatan,
    });
    spkNo = synced.nomorSurat;
    primaryLetterId = synced.letterId;
    workingWorkspace = { ...workingWorkspace, suratAgenda: synced.agenda };
    registeredNumbers.push(`SPK: ${spkNo}`);
  }

  if (shouldRegPengantar) {
    const synced = registerOrSyncSiapbosLetter({
      workspace: workingWorkspace,
      txId,
      letterType: 'PENGANTAR_SPJ',
      requestedNumber: suratPengantarNo,
      tanggalSurat: tanggalTransaksi,
      tujuan: 'Tim Manajemen BOSP Dinas Pendidikan Kab/Kota',
      perihal: uraianKegiatan,
    });
    suratPengantarNo = synced.nomorSurat;
    if (!primaryLetterId) primaryLetterId = synced.letterId;
    workingWorkspace = { ...workingWorkspace, suratAgenda: synced.agenda };
    registeredNumbers.push(`Pengantar SPJ: ${suratPengantarNo}`);
  }

  const nowIso = new Date().toISOString();
  const nextBuktiSeq = String(workingWorkspace.transactions.length + 1).padStart(3, '0');
  const nomorBukti =
    String(input.nomorBukti ?? '').trim() ||
    `BKU-${tanggalTransaksi.slice(0, 4)}-${nextBuktiSeq}`;

  const transaction: SiapbosTransaction = {
    id: txId,
    schoolKey: workingWorkspace.schoolKey,
    nomorBukti,
    tanggalTransaksi,
    tahunAnggaran: Number(input.tahunAnggaran) || workingWorkspace.profile.tahunAnggaran,
    tahapBosp: input.tahapBosp === 'Tahap 2' ? 'Tahap 2' : 'Tahap 1',
    jenisTransaksi,
    komponenBosp: String(input.komponenBosp || '').trim() || '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
    kodeRekening: String(input.kodeRekening ?? '').trim(),
    rkasItemId: String(input.rkasItemId ?? '').trim(),
    rekananId: String(input.rekananId ?? '').trim(),
    pegawaiId: String(input.pegawaiId ?? '').trim(),
    uraianKegiatan,
    metodePembayaran: input.metodePembayaran === 'BANK' ? 'BANK' : 'TUNAI',
    nominalBruto: taxResult.nominalBruto,
    modePpn: input.modePpn === 'EXCLUSIVE' || input.modePpn === 'BEBAS' ? input.modePpn : 'INCLUSIVE',
    ppnRate: input.ppnRate === 0 || input.ppnRate === 12 ? input.ppnRate : 11,
    applyPph21: Boolean(input.applyPph21),
    applyPph22: Boolean(input.applyPph22),
    applyPph23: Boolean(input.applyPph23),
    rekananBerNpwp: input.rekananBerNpwp !== false,
    pph21RateOverride: input.pph21RateOverride,
    nominalDpp: taxResult.nominalDpp,
    nominalPpn: taxResult.nominalPpn,
    nominalPph21: taxResult.nominalPph21,
    nominalPph22: taxResult.nominalPph22,
    nominalPph23: taxResult.nominalPph23,
    nominalNetto: taxResult.nominalNetto,
    pajakSudahDisetor: Boolean(input.pajakSudahDisetor),
    tanggalSetorPajak: String(input.tanggalSetorPajak ?? '').trim(),
    rincianItems,
    honorariumRows: honorRows,
    sppdDetail: input.sppdDetail,
    kegiatanRapat: input.kegiatanRapat,
    dokumentasiPhotos: Array.isArray(input.dokumentasiPhotos) ? input.dokumentasiPhotos.slice(0, 6) : [],
    checklistSpj: input.checklistSpj || defaultChecklistForTransactionType(jenisTransaksi),
    letterId: primaryLetterId || undefined,
    tanggalKirim: String(input.tanggalKirim ?? tanggalTransaksi).slice(0, 10),
    suratTugasNo,
    sppdNo,
    spkNo,
    suratPengantarNo,
    createdAt: existingIdx >= 0 ? workingWorkspace.transactions[existingIdx].createdAt : nowIso,
    updatedAt: nowIso,
  };

  const nextTransactions =
    existingIdx >= 0
      ? workingWorkspace.transactions.map((t, idx) => (idx === existingIdx ? transaction : t))
      : [transaction, ...workingWorkspace.transactions];

  const saved = await persistSiapbosWorkspace(
    { ...workingWorkspace, transactions: nextTransactions },
    env
  );

  return {
    transaction,
    workspace: saved.workspace,
    cloudSynced: saved.cloudSynced,
    registeredNumbers,
  };
}
