import {
  buildOfficialLetterNumber,
  calculateHonorariumRow,
  calculateSiapbosTaxes,
  defaultChecklistForTransactionType,
  type BospTransactionType,
  type SiapbosCloudWorkspace,
  type SiapbosLetterType,
  type SiapbosPegawai,
  type SiapbosRkasItem,
  type SiapbosTransaction,
  type SuratAgendaEntry,
  type SuratJenis,
} from '../../shared/siapbosTypes.ts';
import type { PrincipalDocsInput, SchoolSettings, TeacherMasterEntry } from '../types/schoolAdmin.ts';

const LOCAL_PREFIX = 'sipadu_siapbos_ws_v1_';

export function resolveSiapbosSchoolKey(npsn?: string, schoolName?: string, userId?: string): string {
  const cleanNpsn = String(npsn ?? '').replace(/\D+/g, '').slice(0, 8);
  if (cleanNpsn.length === 8) return `npsn-${cleanNpsn}`;
  const cleanName = String(schoolName ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  if (cleanName) return `sch-${cleanName}`;
  const cleanUser = String(userId ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 32);
  return cleanUser ? `usr-${cleanUser}` : 'default-school';
}

export function createClientEmptyWorkspace(schoolKey: string): SiapbosCloudWorkspace {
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

export function loadLocalSiapbosWorkspace(schoolKey: string): SiapbosCloudWorkspace | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PREFIX}${schoolKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiapbosCloudWorkspace>;
    const empty = createClientEmptyWorkspace(schoolKey);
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

export function saveLocalSiapbosWorkspace(workspace: SiapbosCloudWorkspace): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LOCAL_PREFIX}${workspace.schoolKey}`, JSON.stringify(workspace));
  } catch {
    // ignore storage quota
  }
}

export function hydrateWorkspaceWithSchoolContext(
  workspace: SiapbosCloudWorkspace,
  schoolSettings: SchoolSettings,
  masterTeachers: TeacherMasterEntry[],
  principalDocs: PrincipalDocsInput
): SiapbosCloudWorkspace {
  const p = workspace.profile;
  const nextProfile = {
    ...p,
    npsn: p.npsn || schoolSettings.npsn,
    namaSekolah: p.namaSekolah || schoolSettings.namaSekolah,
    jenjang: p.jenjang || schoolSettings.jenjang,
    alamatSekolah: p.alamatSekolah || schoolSettings.alamatSekolah,
    kotaKabupaten: p.kotaKabupaten || schoolSettings.kotaTempatCetak,
    provinsi: p.provinsi || schoolSettings.provinsi,
    namaKepalaSekolah: p.namaKepalaSekolah || schoolSettings.namaKepalaSekolah,
    nipKepalaSekolah: p.nipKepalaSekolah || schoolSettings.nipKepalaSekolah,
    paguBosTahunan: p.paguBosTahunan || principalDocs.paguBosTahunan || 0,
    namaKomiteSekolah: p.namaKomiteSekolah || principalDocs.kosp?.komiteNama || '',
  };

  let nextPegawai = workspace.pegawaiList;
  if (nextPegawai.length === 0 && masterTeachers.length > 0) {
    nextPegawai = masterTeachers.map((t): SiapbosPegawai => ({
      id: `PGW-${t.id}`,
      nama: t.namaGuru,
      nipNuptk: t.nikNip,
      jabatan: t.tugasTambahan || `Guru ${t.mataPelajaran || t.kelas}`.trim(),
      golongan: t.nikNip.replace(/\D/g, '').length >= 18 ? 'III/a' : 'Non-ASN',
      statusAsn: t.nikNip.replace(/\D/g, '').length >= 18 ? 'ASN' : 'NON_ASN',
      npwp: '',
      bankName: 'Bank BRI / BPD',
      noRekening: '',
      honorDefault: 0,
    }));
  }

  let nextRkas = workspace.rkasItems;
  if (nextRkas.length === 0 && principalDocs.rkasItems.length > 0) {
    nextRkas = principalDocs.rkasItems.map((r): SiapbosRkasItem => ({
      id: `RKAS-${r.id}`,
      tahunAnggaran: nextProfile.tahunAnggaran,
      tahapBosp: nextProfile.tahapAktif,
      kodeProgramSnp: '05',
      komponenBosp: '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
      kodeRekening: r.kodeRekening,
      uraianKegiatan: r.uraianKegiatan,
      volume: r.volume,
      satuan: r.satuan,
      hargaSatuan: r.hargaSatuan,
      totalAnggaran: Math.round(r.volume * r.hargaSatuan),
      sumberImpor: 'MANUAL',
    }));
  }

  return {
    ...workspace,
    profile: nextProfile,
    pegawaiList: nextPegawai,
    rkasItems: nextRkas,
  };
}

export async function fetchSiapbosWorkspaceFromCloud(
  schoolKey: string
): Promise<{ workspace: SiapbosCloudWorkspace; cloudAvailable: boolean }> {
  const local = loadLocalSiapbosWorkspace(schoolKey);
  try {
    const res = await fetch(`/api/siapbos/workspace?schoolKey=${encodeURIComponent(schoolKey)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: { workspace?: SiapbosCloudWorkspace };
    };
    if (res.ok && json.ok && json.data?.workspace) {
      const serverWs = json.data.workspace;
      const serverTime = Date.parse(serverWs.updatedAt || '') || 0;
      const localTime = local ? Date.parse(local.updatedAt || '') || 0 : 0;
      const serverHasData =
        serverWs.transactions.length > 0 ||
        serverWs.suratAgenda.length > 0 ||
        serverWs.rkasItems.length > 0 ||
        Boolean(serverWs.profile.namaSekolah);
      if (local && localTime > serverTime && !serverHasData) {
        return { workspace: local, cloudAvailable: true };
      }
      saveLocalSiapbosWorkspace(serverWs);
      return { workspace: serverWs, cloudAvailable: true };
    }
  } catch {
    // Fallback gracefully to local cache
  }
  return {
    workspace: local ?? createClientEmptyWorkspace(schoolKey),
    cloudAvailable: false,
  };
}

export async function saveSiapbosWorkspaceToCloud(
  workspace: SiapbosCloudWorkspace
): Promise<{ workspace: SiapbosCloudWorkspace; synced: boolean }> {
  const stamped: SiapbosCloudWorkspace = {
    ...workspace,
    updatedAt: new Date().toISOString(),
  };
  saveLocalSiapbosWorkspace(stamped);
  try {
    const res = await fetch('/api/siapbos/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolKey: stamped.schoolKey, workspace: stamped }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: { workspace?: SiapbosCloudWorkspace };
    };
    if (res.ok && json.ok && json.data?.workspace) {
      saveLocalSiapbosWorkspace(json.data.workspace);
      return { workspace: json.data.workspace, synced: true };
    }
  } catch {
    // Keep local saved state
  }
  return { workspace: stamped, synced: false };
}

export async function saveSuratAgendaToCloud(
  schoolKey: string,
  entry: Partial<SuratAgendaEntry>,
  currentWorkspace?: SiapbosCloudWorkspace
): Promise<{
  entry: SuratAgendaEntry;
  suratAgenda: SuratAgendaEntry[];
  synced: boolean;
}> {
  try {
    const res = await fetch('/api/operator/surat/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolKey, entry }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: { entry?: SuratAgendaEntry; suratAgenda?: SuratAgendaEntry[] };
      error?: string;
    };
    if (res.ok && json.ok && json.data?.entry && json.data?.suratAgenda) {
      const base = currentWorkspace ?? loadLocalSiapbosWorkspace(schoolKey) ?? createClientEmptyWorkspace(schoolKey);
      saveLocalSiapbosWorkspace({
        ...base,
        suratAgenda: json.data.suratAgenda,
        updatedAt: new Date().toISOString(),
      });
      return {
        entry: json.data.entry,
        suratAgenda: json.data.suratAgenda,
        synced: true,
      };
    }
    if (res.status >= 400 && json.error) {
      throw new Error(json.error);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('wajib diisi')) {
      throw err;
    }
  }

  // Offline / fallback local upsert
  const base = currentWorkspace ?? loadLocalSiapbosWorkspace(schoolKey) ?? createClientEmptyWorkspace(schoolKey);
  const jenisSurat: SuratJenis = entry.jenisSurat === 'MASUK' ? 'MASUK' : 'KELUAR';
  const tanggalSurat = String(entry.tanggalSurat || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const tahunSurat = Number(tanggalSurat.slice(0, 4)) || new Date().getFullYear();
  const maxNo = base.suratAgenda
    .filter((s) => s.jenisSurat === jenisSurat && s.tahunSurat === tahunSurat)
    .reduce((m, s) => Math.max(m, s.nomorAgenda), 0);
  const nomorAgenda = entry.nomorAgenda || maxNo + 1;
  const kodeKlasifikasi = entry.kodeKlasifikasi || '421';
  const nomorSurat =
    entry.nomorSurat?.trim() ||
    buildOfficialLetterNumber({
      kodeKlasifikasi,
      nomorAgenda,
      kodeSingkatSekolah: base.profile.kodeSingkatSurat || 'SEK',
      tanggalSurat,
    });
  const nowIso = new Date().toISOString();
  const savedEntry: SuratAgendaEntry = {
    id: entry.id || `SRT-${Date.now().toString(36).toUpperCase()}`,
    schoolKey,
    jenisSurat,
    tahunSurat,
    nomorAgenda,
    kodeKlasifikasi,
    nomorSurat,
    tanggalSurat,
    tanggalAgenda: entry.tanggalAgenda || tanggalSurat,
    asalAtauTujuan: String(entry.asalAtauTujuan || '').trim(),
    perihal: String(entry.perihal || '').trim(),
    sifatSurat: entry.sifatSurat || 'Biasa',
    disposisiAtauPenandatangan: entry.disposisiAtauPenandatangan || 'Kepala Sekolah',
    ringkasanIsi: entry.ringkasanIsi || '',
    sumberModul: entry.sumberModul || 'OPERATOR',
    jenisDokumenSiapbos: entry.jenisDokumenSiapbos,
    siapbosTxId: entry.siapbosTxId,
    lampiranNama: entry.lampiranNama || '',
    arsipUrl: entry.arsipUrl || '',
    isiSuratResmi: entry.isiSuratResmi || '',
    createdAt: entry.createdAt || nowIso,
    updatedAt: nowIso,
  };
  const nextAgenda = entry.id
    ? base.suratAgenda.map((item) => (item.id === entry.id ? savedEntry : item))
    : [savedEntry, ...base.suratAgenda];
  saveLocalSiapbosWorkspace({ ...base, suratAgenda: nextAgenda, updatedAt: nowIso });
  return { entry: savedEntry, suratAgenda: nextAgenda, synced: false };
}

export async function deleteSuratAgendaFromCloud(
  schoolKey: string,
  id: string,
  currentWorkspace?: SiapbosCloudWorkspace
): Promise<{ suratAgenda: SuratAgendaEntry[]; synced: boolean }> {
  try {
    const res = await fetch('/api/operator/surat/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolKey, id }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: { suratAgenda?: SuratAgendaEntry[] };
    };
    if (res.ok && json.ok && json.data?.suratAgenda) {
      const base = currentWorkspace ?? loadLocalSiapbosWorkspace(schoolKey) ?? createClientEmptyWorkspace(schoolKey);
      saveLocalSiapbosWorkspace({
        ...base,
        suratAgenda: json.data.suratAgenda,
        updatedAt: new Date().toISOString(),
      });
      return { suratAgenda: json.data.suratAgenda, synced: true };
    }
  } catch {
    // fallback below
  }
  const base = currentWorkspace ?? loadLocalSiapbosWorkspace(schoolKey) ?? createClientEmptyWorkspace(schoolKey);
  const nextAgenda = base.suratAgenda.filter((item) => item.id !== id);
  saveLocalSiapbosWorkspace({ ...base, suratAgenda: nextAgenda, updatedAt: new Date().toISOString() });
  return { suratAgenda: nextAgenda, synced: false };
}

export async function saveSiapbosTransactionToCloud(
  schoolKey: string,
  transaction: Partial<SiapbosTransaction> & {
    autoRegisterLetters?: Partial<Record<SiapbosLetterType, boolean>>;
  },
  currentWorkspace: SiapbosCloudWorkspace
): Promise<{
  transaction: SiapbosTransaction;
  workspace: SiapbosCloudWorkspace;
  registeredNumbers: string[];
  synced: boolean;
}> {
  try {
    const res = await fetch('/api/siapbos/transaction/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolKey, transaction }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: {
        transaction: SiapbosTransaction;
        workspace: SiapbosCloudWorkspace;
        registeredNumbers: string[];
      };
      error?: string;
    };
    if (res.ok && json.ok && json.data?.transaction && json.data?.workspace) {
      saveLocalSiapbosWorkspace(json.data.workspace);
      return {
        transaction: json.data.transaction,
        workspace: json.data.workspace,
        registeredNumbers: json.data.registeredNumbers || [],
        synced: true,
      };
    }
    if (res.status >= 400 && json.error) {
      throw new Error(json.error);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('wajib diisi')) {
      throw err;
    }
  }

  // Client offline fallback with identical tax + cross-sync calculation
  const jenisTransaksi: BospTransactionType = transaction.jenisTransaksi || 'BELANJA_BARANG';
  const honorRows = (transaction.honorariumRows || []).map((r) => calculateHonorariumRow(r));
  const tax = calculateSiapbosTaxes({
    jenisTransaksi,
    nominalBruto: transaction.nominalBruto || 0,
    modePpn: transaction.modePpn || 'INCLUSIVE',
    ppnRate: transaction.ppnRate ?? 11,
    applyPph21: Boolean(transaction.applyPph21),
    applyPph22: Boolean(transaction.applyPph22),
    applyPph23: Boolean(transaction.applyPph23),
    rekananBerNpwp: transaction.rekananBerNpwp !== false,
    honorariumRows: honorRows,
    pph21RateOverride: transaction.pph21RateOverride,
  });
  const nowIso = new Date().toISOString();
  const txId = transaction.id || `BOSP-${Date.now().toString(36).toUpperCase()}`;
  const tanggalTransaksi = transaction.tanggalTransaksi || nowIso.slice(0, 10);
  const tahunSurat = Number(tanggalTransaksi.slice(0, 4)) || currentWorkspace.profile.tahunAnggaran;
  let nextAgenda = [...currentWorkspace.suratAgenda];
  const registeredNumbers: string[] = [];

  const syncLocalLetter = (letterType: SiapbosLetterType, requestedNo: string, kode: string, suffix: string, label: string) => {
    const existing = nextAgenda.find(
      (s) => s.jenisSurat === 'KELUAR' && s.siapbosTxId === txId && s.jenisDokumenSiapbos === letterType
    );
    if (existing) {
      const no = requestedNo.trim() || existing.nomorSurat;
      nextAgenda = nextAgenda.map((s) => (s.id === existing.id ? { ...s, nomorSurat: no, updatedAt: nowIso } : s));
      return no;
    }
    const maxNo = nextAgenda
      .filter((s) => s.jenisSurat === 'KELUAR' && s.tahunSurat === tahunSurat)
      .reduce((m, s) => Math.max(m, s.nomorAgenda), 0);
    const seq = maxNo + 1;
    const no =
      requestedNo.trim() ||
      buildOfficialLetterNumber({
        kodeKlasifikasi: kode,
        nomorAgenda: seq,
        kodeSingkatSekolah: currentWorkspace.profile.kodeSingkatSurat || 'SEK',
        tanggalSurat: tanggalTransaksi,
        suffix,
      });
    nextAgenda = [
      {
        id: `SRT-BOS-${Date.now().toString(36)}-${letterType}`,
        schoolKey,
        jenisSurat: 'KELUAR',
        tahunSurat,
        nomorAgenda: seq,
        kodeKlasifikasi: kode,
        nomorSurat: no,
        tanggalSurat: tanggalTransaksi,
        tanggalAgenda: tanggalTransaksi,
        asalAtauTujuan: 'Pihak Terkait / Rekanan',
        perihal: `${label}: ${transaction.uraianKegiatan || ''}`,
        sifatSurat: 'Biasa',
        disposisiAtauPenandatangan: currentWorkspace.profile.namaKepalaSekolah || 'Kepala Sekolah',
        ringkasanIsi: `Tercatat otomatis dari SIAPBOS (${label}).`,
        sumberModul: 'SIAPBOS',
        jenisDokumenSiapbos: letterType,
        siapbosTxId: txId,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      ...nextAgenda,
    ];
    registeredNumbers.push(`${label}: ${no}`);
    return no;
  };

  const auto = transaction.autoRegisterLetters || {};
  const suratTugasNo = auto.SURAT_TUGAS || transaction.suratTugasNo
    ? syncLocalLetter('SURAT_TUGAS', transaction.suratTugasNo || '', '094', 'ST', 'Surat Tugas')
    : '';
  const sppdNo = auto.SPPD || transaction.sppdNo
    ? syncLocalLetter('SPPD', transaction.sppdNo || '', '094', 'SPPD', 'SPPD')
    : '';
  const spkNo = auto.SPK || transaction.spkNo
    ? syncLocalLetter('SPK', transaction.spkNo || '', '027', 'SPK-BOS', 'SPK')
    : '';
  const suratPengantarNo = auto.PENGANTAR_SPJ || transaction.suratPengantarNo
    ? syncLocalLetter('PENGANTAR_SPJ', transaction.suratPengantarNo || '', '900', 'SPJ-BOS', 'Pengantar SPJ')
    : '';

  const savedTx: SiapbosTransaction = {
    id: txId,
    schoolKey,
    nomorBukti:
      transaction.nomorBukti?.trim() ||
      `BKU-${tahunSurat}-${String(currentWorkspace.transactions.length + 1).padStart(3, '0')}`,
    tanggalTransaksi,
    tahunAnggaran: transaction.tahunAnggaran || currentWorkspace.profile.tahunAnggaran,
    tahapBosp: transaction.tahapBosp || currentWorkspace.profile.tahapAktif,
    jenisTransaksi,
    komponenBosp: transaction.komponenBosp || '5. Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
    kodeRekening: transaction.kodeRekening || '',
    rkasItemId: transaction.rkasItemId || '',
    rekananId: transaction.rekananId || '',
    pegawaiId: transaction.pegawaiId || '',
    uraianKegiatan: String(transaction.uraianKegiatan || '').trim(),
    metodePembayaran: transaction.metodePembayaran || 'TUNAI',
    nominalBruto: tax.nominalBruto,
    modePpn: transaction.modePpn || 'INCLUSIVE',
    ppnRate: transaction.ppnRate ?? 11,
    applyPph21: Boolean(transaction.applyPph21),
    applyPph22: Boolean(transaction.applyPph22),
    applyPph23: Boolean(transaction.applyPph23),
    rekananBerNpwp: transaction.rekananBerNpwp !== false,
    pph21RateOverride: transaction.pph21RateOverride,
    nominalDpp: tax.nominalDpp,
    nominalPpn: tax.nominalPpn,
    nominalPph21: tax.nominalPph21,
    nominalPph22: tax.nominalPph22,
    nominalPph23: tax.nominalPph23,
    nominalNetto: tax.nominalNetto,
    pajakSudahDisetor: Boolean(transaction.pajakSudahDisetor),
    tanggalSetorPajak: transaction.tanggalSetorPajak || '',
    rincianItems: transaction.rincianItems || [],
    honorariumRows: honorRows,
    sppdDetail: transaction.sppdDetail,
    kegiatanRapat: transaction.kegiatanRapat,
    dokumentasiPhotos: transaction.dokumentasiPhotos || [],
    checklistSpj: transaction.checklistSpj || defaultChecklistForTransactionType(jenisTransaksi),
    letterId: transaction.letterId,
    tanggalKirim: transaction.tanggalKirim,
    suratTugasNo,
    sppdNo,
    spkNo,
    suratPengantarNo,
    createdAt: transaction.createdAt || nowIso,
    updatedAt: nowIso,
  };

  const nextTxs = currentWorkspace.transactions.some((t) => t.id === txId)
    ? currentWorkspace.transactions.map((t) => (t.id === txId ? savedTx : t))
    : [savedTx, ...currentWorkspace.transactions];

  const nextWs: SiapbosCloudWorkspace = {
    ...currentWorkspace,
    transactions: nextTxs,
    suratAgenda: nextAgenda,
    updatedAt: nowIso,
  };
  saveLocalSiapbosWorkspace(nextWs);
  return { transaction: savedTx, workspace: nextWs, registeredNumbers, synced: false };
}
