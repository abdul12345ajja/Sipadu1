import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  Cloud,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  Percent,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  BOSP_KOMPONEN_LIST,
  buildSiapbosLedgers,
  calculateHonorariumRow,
  calculateSiapbosTaxes,
  defaultChecklistForTransactionType,
  evaluateSpjCompleteness,
  formatRupiah,
  type BospPaymentMethod,
  type BospPpnMode,
  type BospTahap,
  type BospTransactionType,
  type SiapbosCloudWorkspace,
  type SiapbosHonorariumRow,
  type SiapbosItemDetail,
  type SiapbosKasClosing,
  type SiapbosLetterType,
  type SiapbosPegawai,
  type SiapbosPhotoAttachment,
  type SiapbosRekanan,
  type SiapbosRkasItem,
  type SiapbosSchoolFinanceProfile,
  type SiapbosSpjChecklist,
  type SiapbosSppdDetail,
  type SiapbosTransaction,
} from '../../shared/siapbosTypes.ts';
import { useSchoolContext } from '../context/SchoolContext.tsx';
import {
  downloadArkasTemplateExcel,
  exportSiapbosLedgerExcel,
  parseArkasErkamSpreadsheet,
} from '../utils/arkasImport.ts';
import {
  saveSiapbosTransactionToCloud,
  saveSiapbosWorkspaceToCloud,
} from '../utils/siapbosClient.ts';
import {
  buildSiapbosDemoWorkspace,
  evaluateSiapbosAuditReadiness,
} from '../utils/siapbosDemo.ts';
import {
  SiapBosCatalogBuilder,
  type SiapbosCatalogPrefill,
} from './SiapBosCatalogBuilder.tsx';
import { SiapBosDocumentPreviewer } from './SiapBosDocumentPreviewer.tsx';
import type { SiapbosDocKind } from './SiapBosPrintBundle.tsx';
import {
  SiapBosTaxCalculator,
  type TaxCalculatorApplyPayload,
} from './SiapBosTaxCalculator.tsx';

export type SiapbosWorkspaceTab =
  | 'katalog'
  | 'pajak'
  | 'ringkasan'
  | 'master'
  | 'rkas'
  | 'transaksi'
  | 'ledger'
  | 'cetak';
type WorkspaceTab = SiapbosWorkspaceTab;

interface SiapBosWorkspaceProps {
  workspace: SiapbosCloudWorkspace;
  cloudSynced: boolean;
  activeTab?: SiapbosWorkspaceTab;
  onTabChange?: (tab: SiapbosWorkspaceTab) => void;
  onWorkspaceChange: (next: SiapbosCloudWorkspace, synced: boolean) => void;
  onOpenSuratAgenda?: () => void;
  onNotice?: (msg: string | null) => void;
  isAdminMode?: boolean;
}

export const SiapBosWorkspace: React.FC<SiapBosWorkspaceProps> = ({
  workspace,
  cloudSynced,
  activeTab: controlledTab,
  onTabChange,
  onWorkspaceChange,
  onOpenSuratAgenda,
  onNotice,
  isAdminMode = false,
}) => {
  const { schoolSettings, kopSurat, masterTeachers, paperSize, updatePaperSize } = useSchoolContext();
  const todayIso = new Date().toISOString().slice(0, 10);

  const [internalTab, setInternalTab] = useState<WorkspaceTab>('katalog');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (next: WorkspaceTab) => {
    if (onTabChange) {
      onTabChange(next);
    } else {
      setInternalTab(next);
    }
  };
  const [savingCloud, setSavingCloud] = useState(false);
  const [manualTaxMode, setManualTaxMode] = useState(false);
  const [kuitansiPrefill, setKuitansiPrefill] = useState<SiapbosCatalogPrefill | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  // Master Pegawai & Rekanan inline forms
  const [newPegawai, setNewPegawai] = useState<Omit<SiapbosPegawai, 'id'>>({
    nama: '',
    nipNuptk: '',
    jabatan: 'Guru',
    golongan: 'III/a',
    statusAsn: 'ASN',
    npwp: '',
    bankName: 'Bank BRI',
    noRekening: '',
    honorDefault: 0,
  });

  const [newRekanan, setNewRekanan] = useState<Omit<SiapbosRekanan, 'id'>>({
    namaToko: '',
    namaPemilik: '',
    alamat: '',
    npwp: '',
    noKtp: '',
    bankName: 'Bank BRI',
    noRekening: '',
    noTelepon: '',
  });

  // RKAS manual form & excel upload
  const [newRkas, setNewRkas] = useState<Omit<SiapbosRkasItem, 'id' | 'totalAnggaran' | 'sumberImpor'>>({
    tahunAnggaran: workspace.profile.tahunAnggaran,
    tahapBosp: workspace.profile.tahapAktif,
    kodeProgramSnp: '05',
    komponenBosp: BOSP_KOMPONEN_LIST[4],
    kodeRekening: '5.1.02.01.01.0024',
    uraianKegiatan: '',
    volume: 1,
    satuan: 'Paket',
    hargaSatuan: 0,
  });
  const arkasFileRef = useRef<HTMLInputElement | null>(null);

  // Single-Input Transaction Form State
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txNomorBukti, setTxNomorBukti] = useState('');
  const [txTanggal, setTxTanggal] = useState(todayIso);
  const [txTanggalKirim, setTxTanggalKirim] = useState('');
  const [txTahap, setTxTahap] = useState<BospTahap>(workspace.profile.tahapAktif);
  const [txJenis, setTxJenis] = useState<BospTransactionType>('BELANJA_BARANG');
  const [txRkasId, setTxRkasId] = useState('');
  const [txKomponen, setTxKomponen] = useState<string>(BOSP_KOMPONEN_LIST[4]);
  const [txKodeRekening, setTxKodeRekening] = useState('5.1.02.01.01.0024');
  const [txRekananId, setTxRekananId] = useState('');
  const [txPegawaiId, setTxPegawaiId] = useState('');
  const [txUraian, setTxUraian] = useState('');
  const [txMetode, setTxMetode] = useState<BospPaymentMethod>('TUNAI');
  const [txManualBruto, setTxManualBruto] = useState<number>(0);

  // Tax Settings
  const [txModePpn, setTxModePpn] = useState<BospPpnMode>('INCLUSIVE');
  const [txPpnRate, setTxPpnRate] = useState<0 | 11 | 12>(11);
  const [txApplyPph21, setTxApplyPph21] = useState(false);
  const [txApplyPph22, setTxApplyPph22] = useState(false);
  const [txApplyPph23, setTxApplyPph23] = useState(false);
  const [txRekananNpwp, setTxRekananNpwp] = useState(true);

  // Sub-tables
  const [txItems, setTxItems] = useState<SiapbosItemDetail[]>([]);
  const [txHonorRows, setTxHonorRows] = useState<SiapbosHonorariumRow[]>([]);
  const [txSppd, setTxSppd] = useState<SiapbosSppdDetail>({
    pegawaiId: '',
    namaPegawai: '',
    nipPegawai: '',
    pangkatGolongan: 'III/a',
    jabatan: 'Guru',
    tempatBerangkat: workspace.profile.kotaKabupaten || 'Sekolah',
    tempatTujuan: '',
    instansiTujuan: 'Dinas Pendidikan Kab/Kota',
    maksudPerjalanan: '',
    alatAngkut: 'Kendaraan Umum / Roda 4',
    tanggalBerangkat: todayIso,
    tanggalKembali: todayIso,
    lamaHari: 1,
    uangHarianPerHari: 150000,
    biayaTransport: 100000,
    biayaPenginapan: 0,
    biayaLainnya: 0,
    pejabatTujuanNama: '',
    pejabatTujuanJabatan: 'Kepala Bidang / Pejabat Setempat',
  });
  const [txRapatTitle, setTxRapatTitle] = useState('');
  const [txRapatTempat, setTxRapatTempat] = useState('');
  const [txRapatNotulen, setTxRapatNotulen] = useState('');
  const [txRapatPeserta, setTxRapatPeserta] = useState<Array<{ id: string; nama: string; jabatanUnsur: string }>>([]);
  const [txPhotos, setTxPhotos] = useState<SiapbosPhotoAttachment[]>([]);
  const [txChecklist, setTxChecklist] = useState<SiapbosSpjChecklist>(() =>
    defaultChecklistForTransactionType('BELANJA_BARANG')
  );
  const [autoLetters, setAutoLetters] = useState<Record<SiapbosLetterType, boolean>>({
    SURAT_TUGAS: false,
    SPPD: false,
    SPK: true,
    PENGANTAR_SPJ: false,
  });

  // Ledger & Closing Kas state
  const [ledgerSubTab, setLedgerSubTab] = useState<'bku' | 'pembantu' | 'pajak' | 'ba_kas' | 'realisasi'>('bku');
  const [closingMonth, setClosingMonth] = useState<number>(new Date().getMonth() + 1);
  const [closingDate, setClosingDate] = useState<string>(todayIso);
  const [closingNote, setClosingNote] = useState('');
  const [selectedClosingId, setSelectedClosingId] = useState<string>('');

  // Print Preview State
  const [printDocKind, setPrintDocKind] = useState<SiapbosDocKind>('bundle_tx');
  const [printTxId, setPrintTxId] = useState<string>(workspace.transactions[0]?.id ?? '');
  const docPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const ledgers = useMemo(() => buildSiapbosLedgers(workspace), [workspace]);
  const auditReadiness = useMemo(
    () => evaluateSiapbosAuditReadiness(workspace),
    [workspace]
  );
  const hasDemoData = useMemo(
    () =>
      workspace.transactions.some((t) => t.id.startsWith('BOSP-DEMO-')) ||
      workspace.rkasItems.some((r) => r.id.startsWith('RKAS-DEMO-')) ||
      workspace.pegawaiList.some((p) => p.id.startsWith('PGW-DEMO-')) ||
      workspace.rekananList.some((r) => r.id.startsWith('RKN-DEMO-')),
    [workspace]
  );

  // Compute live Bruto from active sub-table or manual input
  const computedBruto = useMemo(() => {
    const itemsSum = txItems.reduce((s, r) => s + Math.max(0, Math.round(r.jumlah || 0)), 0);
    const honorSum = txHonorRows.reduce((s, r) => s + Math.max(0, Math.round(r.jumlahBruto || 0)), 0);
    const sppdSum =
      txJenis === 'PERJALANAN_DINAS'
        ? Math.max(
            0,
            Math.round(
              (Number(txSppd.lamaHari) || 1) * (Number(txSppd.uangHarianPerHari) || 0) +
                (Number(txSppd.biayaTransport) || 0) +
                (Number(txSppd.biayaPenginapan) || 0) +
                (Number(txSppd.biayaLainnya) || 0)
            )
          )
        : 0;
    if (txJenis === 'HONORARIUM' && honorSum > 0) return honorSum;
    if (txJenis === 'PERJALANAN_DINAS' && sppdSum > 0) return sppdSum;
    if (itemsSum > 0) return itemsSum;
    return Math.max(0, Math.round(txManualBruto || 0));
  }, [txHonorRows, txItems, txJenis, txManualBruto, txSppd]);

  // Auto-Pilot Pajak BOSP: otomatis mengaktifkan PPh 22 jika total rincian belanja barang > Rp 2.000.000
  useEffect(() => {
    if (manualTaxMode || editingTxId) return;
    if (txJenis === 'BELANJA_BARANG') {
      setTxApplyPph22(computedBruto > 2_000_000);
    }
  }, [computedBruto, editingTxId, manualTaxMode, txJenis]);

  const liveTax = useMemo(
    () =>
      calculateSiapbosTaxes({
        jenisTransaksi: txJenis,
        nominalBruto: computedBruto,
        modePpn: txModePpn,
        ppnRate: txPpnRate,
        applyPph21: txApplyPph21,
        applyPph22: txApplyPph22,
        applyPph23: txApplyPph23,
        rekananBerNpwp: txRekananNpwp,
        honorariumRows: txHonorRows,
      }),
    [
      computedBruto,
      txApplyPph21,
      txApplyPph22,
      txApplyPph23,
      txHonorRows,
      txJenis,
      txModePpn,
      txPpnRate,
      txRekananNpwp,
    ]
  );

  const persistWorkspace = async (nextWs: SiapbosCloudWorkspace, message?: string) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setSavingCloud(true);
    const res = await saveSiapbosWorkspaceToCloud(nextWs);
    onWorkspaceChange(res.workspace, res.synced);
    setSavingCloud(false);
    if (message) {
      setStatusBanner({ tone: 'success', text: message });
    }
  };

  const updateProfileField = (patch: Partial<SiapbosSchoolFinanceProfile>) => {
    const nextWs: SiapbosCloudWorkspace = {
      ...workspace,
      profile: { ...workspace.profile, ...patch },
      updatedAt: new Date().toISOString(),
    };
    onWorkspaceChange(nextWs, false);
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      void persistWorkspace(nextWs);
    }, 1100);
  };

  const handleJenisChange = (nextJenis: BospTransactionType) => {
    setTxJenis(nextJenis);
    setTxChecklist(defaultChecklistForTransactionType(nextJenis));
    if (nextJenis === 'BELANJA_BARANG') {
      setTxModePpn('INCLUSIVE');
      setTxPpnRate(11);
      setTxApplyPph21(false);
      setTxApplyPph22(computedBruto > 2_000_000);
      setTxApplyPph23(false);
      setAutoLetters({ SURAT_TUGAS: false, SPPD: false, SPK: true, PENGANTAR_SPJ: false });
    } else if (nextJenis === 'JASA_PEMELIHARAAN') {
      setTxModePpn('INCLUSIVE');
      setTxPpnRate(11);
      setTxApplyPph21(false);
      setTxApplyPph22(false);
      setTxApplyPph23(true);
      setAutoLetters({ SURAT_TUGAS: false, SPPD: false, SPK: true, PENGANTAR_SPJ: false });
    } else if (nextJenis === 'HONORARIUM') {
      setTxModePpn('BEBAS');
      setTxPpnRate(0);
      setTxApplyPph21(true);
      setTxApplyPph22(false);
      setTxApplyPph23(false);
      setAutoLetters({ SURAT_TUGAS: false, SPPD: false, SPK: false, PENGANTAR_SPJ: false });
    } else if (nextJenis === 'PERJALANAN_DINAS') {
      setTxModePpn('BEBAS');
      setTxPpnRate(0);
      setTxApplyPph21(false);
      setTxApplyPph22(false);
      setTxApplyPph23(false);
      setAutoLetters({ SURAT_TUGAS: true, SPPD: true, SPK: false, PENGANTAR_SPJ: false });
    } else {
      setTxModePpn('INCLUSIVE');
      setTxPpnRate(11);
      setTxApplyPph21(false);
      setTxApplyPph22(false);
      setTxApplyPph23(false);
      setAutoLetters({ SURAT_TUGAS: false, SPPD: false, SPK: false, PENGANTAR_SPJ: false });
    }
  };

  const applyQuickSpendingPreset = (
    preset: 'atk' | 'honor' | 'sppd' | 'rapat' | 'servis'
  ) => {
    setEditingTxId(null);
    setManualTaxMode(false);
    setTxNomorBukti('');
    const defaultRekanan = workspace.rekananList[0];
    const defaultPegawai = workspace.pegawaiList[0];

    if (preset === 'atk') {
      handleJenisChange('BELANJA_BARANG');
      setTxKomponen(BOSP_KOMPONEN_LIST[4]);
      setTxKodeRekening('5.1.02.01.01.0024');
      setTxUraian('Belanja Kertas HVS, Tinta Printer & Perlengkapan ATK Sekolah');
      if (defaultRekanan) {
        setTxRekananId(defaultRekanan.id);
        setTxRekananNpwp(Boolean(defaultRekanan.npwp.trim()));
      }
      setTxHonorRows([]);
      setTxItems([
        {
          id: `itm-preset-1`,
          namaBarang: 'Kertas HVS F4 75 gr',
          spesifikasi: '75 gsm',
          qty: 10,
          satuan: 'Rim',
          hargaSatuan: 58000,
          jumlah: 580000,
        },
        {
          id: `itm-preset-2`,
          namaBarang: 'Tinta Printer Asli (Hitam & Warna)',
          spesifikasi: 'Botol 70ml',
          qty: 4,
          satuan: 'Botol',
          hargaSatuan: 115000,
          jumlah: 460000,
        },
      ]);
      setTxManualBruto(0);
    } else if (preset === 'honor') {
      handleJenisChange('HONORARIUM');
      setTxKomponen(BOSP_KOMPONEN_LIST[11]);
      setTxKodeRekening('5.1.02.02.01.0013');
      setTxUraian('Pembayaran Honorarium Guru Honorer / Operator Sekolah');
      setTxItems([]);
      if (defaultPegawai) {
        setTxPegawaiId(defaultPegawai.id);
        setTxHonorRows([
          calculateHonorariumRow({
            id: `hnr-preset-1`,
            pegawaiId: defaultPegawai.id,
            nama: defaultPegawai.nama,
            nipNuptk: defaultPegawai.nipNuptk,
            jabatan: defaultPegawai.jabatan,
            golongan: defaultPegawai.golongan,
            statusAsn: defaultPegawai.statusAsn,
            hasNpwp: Boolean(defaultPegawai.npwp.trim()),
            noRekening: defaultPegawai.noRekening,
            volumeLabel: '1 Bulan',
            jumlahBruto: defaultPegawai.honorDefault || 900000,
          }),
        ]);
      } else {
        setTxHonorRows([]);
        setTxManualBruto(900000);
      }
    } else if (preset === 'sppd') {
      handleJenisChange('PERJALANAN_DINAS');
      setTxKomponen(BOSP_KOMPONEN_LIST[4]);
      setTxKodeRekening('5.1.02.04.01.0001');
      setTxUraian('Perjalanan Dinas Rapat Koordinasi / Verval Dapodik di Dinas Pendidikan');
      setTxItems([]);
      setTxHonorRows([]);
      if (defaultPegawai) {
        setTxPegawaiId(defaultPegawai.id);
        setTxSppd((prev) => ({
          ...prev,
          pegawaiId: defaultPegawai.id,
          namaPegawai: defaultPegawai.nama,
          nipPegawai: defaultPegawai.nipNuptk,
          pangkatGolongan: defaultPegawai.golongan,
          jabatan: defaultPegawai.jabatan,
          tempatTujuan: 'Kantor Dinas Pendidikan Kab/Kota',
          maksudPerjalanan: 'Koordinasi Data Sekolah & Pelaporan BOSP',
        }));
      }
    } else if (preset === 'rapat') {
      handleJenisChange('KEGIATAN_RAPAT');
      setTxKomponen(BOSP_KOMPONEN_LIST[4]);
      setTxKodeRekening('5.1.02.01.01.0052');
      setTxUraian('Konsumsi Rapat Dewan Guru / Komite Evaluasi Program Sekolah');
      if (defaultRekanan) {
        setTxRekananId(defaultRekanan.id);
        setTxRekananNpwp(Boolean(defaultRekanan.npwp.trim()));
      }
      setTxHonorRows([]);
      setTxItems([
        {
          id: `itm-rapat-1`,
          namaBarang: 'Snack Kotak & Air Mineral Rapat',
          spesifikasi: 'Paket',
          qty: 25,
          satuan: 'Kotak',
          hargaSatuan: 18000,
          jumlah: 450000,
        },
      ]);
      setTxRapatTitle('Rapat Evaluasi Pembelajaran & Realisasi RKAS');
      setTxRapatTempat(`Ruang Guru ${workspace.profile.namaSekolah || 'Sekolah'}`);
      setTxRapatNotulen(
        'Evaluasi ketercapaian program semester berjalan, pengecekan sarana kelas, dan rencana tindak lanjut.'
      );
    } else {
      handleJenisChange('JASA_PEMELIHARAAN');
      setTxKomponen(BOSP_KOMPONEN_LIST[7]);
      setTxKodeRekening('5.1.02.03.02.0036');
      setTxUraian('Jasa Servis & Pemeliharaan Printer / Perangkat Komputer Sekolah');
      if (defaultRekanan) {
        setTxRekananId(defaultRekanan.id);
        setTxRekananNpwp(Boolean(defaultRekanan.npwp.trim()));
      }
      setTxHonorRows([]);
      setTxItems([
        {
          id: `itm-servis-1`,
          namaBarang: 'Jasa Servis & Perawatan Berkala Printer/PC',
          spesifikasi: 'Unit',
          qty: 2,
          satuan: 'Unit',
          hargaSatuan: 350000,
          jumlah: 700000,
        },
      ]);
    }
    setStatusBanner({
      tone: 'info',
      text: 'Paket Belanja Cepat diterapkan. Tinggal periksa nominal/rekanan lalu klik Simpan Transaksi.',
    });
  };

  const handleLoadDemoData = async () => {
    const demoWs = buildSiapbosDemoWorkspace(workspace);
    setPrintTxId(demoWs.transactions[0]?.id ?? '');
    setSelectedClosingId(demoWs.kasClosings[0]?.id ?? '');
    await persistWorkspace(
      demoWs,
      'Contoh data sekolah (RKAS, 4 transaksi BOSP, pajak, penutupan kas & 15+ SPJ) berhasil dimuat. Anda siap pratinjau & cetak langsung.'
    );
  };

  const handleClearDemoData = async () => {
    const cleanedWs: SiapbosCloudWorkspace = {
      ...workspace,
      updatedAt: new Date().toISOString(),
      pegawaiList: workspace.pegawaiList.filter((p) => !p.id.startsWith('PGW-DEMO-')),
      rekananList: workspace.rekananList.filter((r) => !r.id.startsWith('RKN-DEMO-')),
      rkasItems: workspace.rkasItems.filter((r) => !r.id.startsWith('RKAS-DEMO-')),
      transactions: workspace.transactions.filter((t) => !t.id.startsWith('BOSP-DEMO-')),
      suratAgenda: workspace.suratAgenda.filter((s) => !s.id.startsWith('SRT-DEMO-')),
      kasClosings: workspace.kasClosings.filter(
        (c) => c.id !== `CLS-${workspace.profile.tahunAnggaran}-3`
      ),
    };
    setPrintTxId(cleanedWs.transactions[0]?.id ?? '');
    setSelectedClosingId(cleanedWs.kasClosings[0]?.id ?? '');
    await persistWorkspace(
      cleanedWs,
      'Data simulasi contoh berhasil dibersihkan. Anda dapat mulai mengisi data sekolah Anda.'
    );
  };

  const handleSelectRkas = (rkasId: string) => {
    setTxRkasId(rkasId);
    const matched = workspace.rkasItems.find((r) => r.id === rkasId);
    if (matched) {
      setTxKomponen(matched.komponenBosp);
      setTxKodeRekening(matched.kodeRekening);
      if (!txUraian.trim()) setTxUraian(matched.uraianKegiatan);
      if (txManualBruto <= 0 && txItems.length === 0) {
        setTxManualBruto(matched.totalAnggaran);
      }
    }
  };

  const handlePullTeachersToPegawai = async () => {
    if (masterTeachers.length === 0) {
      setStatusBanner({
        tone: 'info',
        text: 'Master PTK/Guru masih kosong. Isi atau impor Dapodik di panel atas terlebih dahulu.',
      });
      return;
    }
    const existingNips = new Set(workspace.pegawaiList.map((p) => `${p.nama.toLowerCase()}::${p.nipNuptk}`));
    const added: SiapbosPegawai[] = masterTeachers
      .filter((t) => !existingNips.has(`${t.namaGuru.toLowerCase()}::${t.nikNip}`))
      .map((t) => ({
        id: `PGW-${t.id}`,
        nama: t.namaGuru,
        nipNuptk: t.nikNip,
        jabatan: t.tugasTambahan || `Guru ${t.mataPelajaran || t.kelas}`.trim(),
        golongan: t.nikNip.replace(/\D/g, '').length >= 18 ? 'III/a' : 'Non-ASN',
        statusAsn: t.nikNip.replace(/\D/g, '').length >= 18 ? 'ASN' : 'NON_ASN',
        npwp: '',
        bankName: 'Bank BRI',
        noRekening: '',
        honorDefault: 0,
      }));
    if (added.length === 0) {
      setStatusBanner({ tone: 'info', text: 'Seluruh guru dari Master Sekolah sudah ada di SIAPBOS.' });
      return;
    }
    await persistWorkspace(
      { ...workspace, pegawaiList: [...workspace.pegawaiList, ...added] },
      `${added.length} pegawai berhasil ditarik dari Master PTK/Guru Sekolah.`
    );
  };

  const handleUploadArkasFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseArkasErkamSpreadsheet(buf, {
        tahunAnggaran: workspace.profile.tahunAnggaran,
        tahapDefault: workspace.profile.tahapAktif,
        fileName: file.name,
      });
      if (parsed.items.length === 0) {
        setStatusBanner({
          tone: 'error',
          text: parsed.warnings[0] || 'Gagal mengimpor file ARKAS/e-RKAM.',
        });
        return;
      }
      const nextRkas = [...workspace.rkasItems, ...parsed.items];
      await persistWorkspace(
        { ...workspace, rkasItems: nextRkas },
        `Berhasil mengimpor ${parsed.items.length} rincian anggaran dari ${file.name} (${parsed.sheetName}).`
      );
    } catch (err) {
      setStatusBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Format file ARKAS/e-RKAM tidak terbaca.',
      });
    }
  };

  const handleUploadPhotoDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4);
    e.target.value = '';
    for (const file of files) {
      if (!file.type.startsWith('image/') || file.size > 2_500_000) continue;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setTxPhotos((prev) => [
            ...prev.slice(0, 5),
            {
              id: `ph-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              caption: file.name.replace(/\.[^.]+$/, ''),
              dataUrl: reader.result as string,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txUraian.trim()) {
      setStatusBanner({ tone: 'error', text: 'Uraian kegiatan/transaksi wajib diisi.' });
      return;
    }
    if (computedBruto <= 0) {
      setStatusBanner({ tone: 'error', text: 'Nominal bruto transaksi harus lebih besar dari Rp 0.' });
      return;
    }

    setSavingCloud(true);
    setStatusBanner(null);
    try {
      const existing = editingTxId
        ? workspace.transactions.find((t) => t.id === editingTxId)
        : undefined;
      const res = await saveSiapbosTransactionToCloud(
        workspace.schoolKey,
        {
          id: editingTxId ?? undefined,
          nomorBukti: txNomorBukti.trim() || existing?.nomorBukti,
          tanggalTransaksi: txTanggal,
          tanggalKirim: txTanggalKirim.trim() || undefined,
          tahunAnggaran: workspace.profile.tahunAnggaran,
          tahapBosp: txTahap,
          jenisTransaksi: txJenis,
          komponenBosp: txKomponen,
          kodeRekening: txKodeRekening.trim(),
          rkasItemId: txRkasId,
          rekananId: txRekananId,
          pegawaiId: txPegawaiId,
          uraianKegiatan: txUraian.trim(),
          metodePembayaran: txMetode,
          nominalBruto: computedBruto,
          modePpn: txModePpn,
          ppnRate: txPpnRate,
          applyPph21: txApplyPph21,
          applyPph22: txApplyPph22,
          applyPph23: txApplyPph23,
          rekananBerNpwp: txRekananNpwp,
          rincianItems: txItems,
          honorariumRows: txHonorRows,
          sppdDetail: txJenis === 'PERJALANAN_DINAS' ? txSppd : undefined,
          kegiatanRapat:
            txJenis === 'KEGIATAN_RAPAT' || txRapatNotulen.trim() || txRapatPeserta.length > 0
              ? {
                  judulKegiatan: txRapatTitle.trim() || txUraian.trim(),
                  hariTanggal: txTanggal,
                  waktuTempat: txRapatTempat.trim() || workspace.profile.namaSekolah,
                  pimpinanRapat: workspace.profile.namaKepalaSekolah || 'Kepala Sekolah',
                  notulis: workspace.profile.namaBendahara || 'Bendahara BOSP',
                  daftarHadir: txRapatPeserta,
                  agendaNotulen: txRapatNotulen.trim(),
                  hasilKeputusan: '',
                }
              : undefined,
          dokumentasiPhotos: txPhotos,
          checklistSpj: txChecklist,
          suratTugasNo: existing?.suratTugasNo || '',
          sppdNo: existing?.sppdNo || '',
          spkNo: existing?.spkNo || '',
          suratPengantarNo: existing?.suratPengantarNo || '',
          autoRegisterLetters: autoLetters,
        },
        workspace
      );
      onWorkspaceChange(res.workspace, res.synced);
      setPrintTxId(res.transaction.id);
      setEditingTxId(null);
      setTxNomorBukti('');
      setTxTanggalKirim('');
      setTxUraian('');
      setTxItems([]);
      setTxHonorRows([]);
      setTxManualBruto(0);
      setTxPhotos([]);
      const syncMsg =
        res.registeredNumbers.length > 0
          ? ` Nomor otomatis tercatat ke Surat Keluar Operator: ${res.registeredNumbers.join(' | ')}.`
          : '';
      setStatusBanner({
        tone: 'success',
        text: `Transaksi ${res.transaction.nomorBukti} (${formatRupiah(
          res.transaction.nominalBruto
        )}) berhasil disimpan & seluruh dokumen SPJ siap dicetak.${syncMsg}`,
      });
    } catch (err) {
      setStatusBanner({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan transaksi SIAPBOS.',
      });
    } finally {
      setSavingCloud(false);
    }
  };

  const handleLoadTxForEdit = (tx: SiapbosTransaction) => {
    setEditingTxId(tx.id);
    setTxNomorBukti(tx.nomorBukti);
    setTxTanggal(tx.tanggalTransaksi);
    setTxTanggalKirim(tx.tanggalKirim || '');
    setTxTahap(tx.tahapBosp);
    setTxJenis(tx.jenisTransaksi);
    setTxRkasId(tx.rkasItemId);
    setTxKomponen(tx.komponenBosp);
    setTxKodeRekening(tx.kodeRekening);
    setTxRekananId(tx.rekananId);
    setTxPegawaiId(tx.pegawaiId);
    setTxUraian(tx.uraianKegiatan);
    setTxMetode(tx.metodePembayaran);
    setTxManualBruto(tx.nominalBruto);
    setTxModePpn(tx.modePpn);
    setTxPpnRate(tx.ppnRate);
    setTxApplyPph21(tx.applyPph21);
    setTxApplyPph22(tx.applyPph22);
    setTxApplyPph23(tx.applyPph23);
    setTxRekananNpwp(tx.rekananBerNpwp);
    setTxItems(tx.rincianItems);
    setTxHonorRows(tx.honorariumRows);
    if (tx.sppdDetail) setTxSppd(tx.sppdDetail);
    if (tx.kegiatanRapat) {
      setTxRapatTitle(tx.kegiatanRapat.judulKegiatan);
      setTxRapatTempat(tx.kegiatanRapat.waktuTempat);
      setTxRapatNotulen(tx.kegiatanRapat.agendaNotulen);
      setTxRapatPeserta(tx.kegiatanRapat.daftarHadir);
    }
    setTxPhotos(tx.dokumentasiPhotos);
    setTxChecklist(tx.checklistSpj);
    setActiveTab('transaksi');
  };

  const handleToggleChecklistItem = async (tx: SiapbosTransaction, key: keyof SiapbosSpjChecklist) => {
    const updatedTx: SiapbosTransaction = {
      ...tx,
      checklistSpj: { ...tx.checklistSpj, [key]: !tx.checklistSpj[key] },
      updatedAt: new Date().toISOString(),
    };
    await persistWorkspace({
      ...workspace,
      transactions: workspace.transactions.map((t) => (t.id === tx.id ? updatedTx : t)),
    });
  };

  const selectedPrintTx = useMemo(
    () => workspace.transactions.find((t) => t.id === printTxId) ?? workspace.transactions[0] ?? null,
    [printTxId, workspace.transactions]
  );

  const selectedClosing = useMemo(
    () =>
      workspace.kasClosings.find((c) => c.id === selectedClosingId) ??
      workspace.kasClosings[0] ??
      null,
    [selectedClosingId, workspace.kasClosings]
  );

  return (
    <section className="space-y-5">
      {/* Top SIAPBOS Command Banner */}
      <div className="no-print bg-[#0F294A] text-white rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-300" />
            <h2 className="text-lg font-bold tracking-tight">
              SIAPBOS — Kendali SPJ BOSP Tanpa Pusing
            </h2>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed max-w-2xl">
            Catat 1 belanja atau honor saja: sistem langsung menghitung PPN/PPh, menyusun BKU
            otomatis, mengecek kesiapan pemeriksaan Inspektorat, dan mencetak 15+ berkas SPJ rapi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="text-right pr-2 border-r border-white/15">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Cloud className="w-3.5 h-3.5" />
              <span>
                {savingCloud
                  ? 'Menyimpan ke Cloud...'
                  : cloudSynced
                    ? 'Tersimpan di Cloud'
                    : 'Auto-Save Lokal & Cloud'}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono tabular-nums">
              {workspace.profile.namaSekolah || workspace.schoolKey}
            </p>
          </div>
          {!hasDemoData ? (
            <button
              type="button"
              disabled={savingCloud}
              onClick={() => void handleLoadDemoData()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-[#0F294A] hover:bg-emerald-400 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Muat Contoh Data</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={savingCloud}
              onClick={() => void handleClearDemoData()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo</span>
            </button>
          )}
          <button
            type="button"
            disabled={savingCloud}
            onClick={() =>
              void persistWorkspace(workspace, 'Seluruh data SIAPBOS disinkronkan ke Cloud.')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-[#0F294A] hover:bg-amber-400 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Cloud</span>
          </button>
          {onOpenSuratAgenda && (
            <button
              type="button"
              onClick={onOpenSuratAgenda}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <span>Buku Agenda Surat ({workspace.suratAgenda.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Penerimaan + Saldo Awal</span>
          <p className="text-xl font-bold text-[#0F294A] font-mono tabular-nums">
            {formatRupiah(ledgers.summary.totalPenerimaanBosp)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            Pagu RKAS: {formatRupiah(ledgers.summary.totalAnggaranRkas)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Total Realisasi Belanja</span>
          <p className="text-xl font-bold text-emerald-700 font-mono tabular-nums">
            {formatRupiah(ledgers.summary.totalBelanjaBruto)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            {workspace.transactions.length} Transaksi SPJ
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Saldo Akhir (Tunai &amp; Bank)</span>
          <p className="text-xl font-bold text-sky-800 font-mono tabular-nums">
            {formatRupiah(ledgers.summary.saldoAkhirTotal)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            Tunai {formatRupiah(ledgers.summary.saldoAkhirTunai)} · Bank{' '}
            {formatRupiah(ledgers.summary.saldoAkhirBank)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500">Pajak Terpungut / Disetor</span>
          <p className="text-xl font-bold text-amber-700 font-mono tabular-nums">
            {formatRupiah(ledgers.summary.totalPajakTerpungut)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            Sudah Disetor: {formatRupiah(ledgers.summary.totalPajakDisetor)}
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'katalog' as const, label: 'Katalog Dokumen (11)', icon: FileText },
          { id: 'pajak' as const, label: 'Kalkulator Pajak BOS', icon: Percent },
          { id: 'ringkasan' as const, label: 'Beranda Kepala Sekolah', icon: LayoutDashboard },
          { id: 'master' as const, label: '1. Profil & Pegawai', icon: Building2 },
          { id: 'rkas' as const, label: `2. Anggaran RKAS (${workspace.rkasItems.length})`, icon: FileSpreadsheet },
          { id: 'transaksi' as const, label: `3. Catat Belanja (${workspace.transactions.length})`, icon: Calculator },
          { id: 'ledger' as const, label: '4. Buku Kas & Pajak', icon: BookOpen },
          { id: 'cetak' as const, label: '5. Cetak SPJ (1 Klik)', icon: Printer },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#0F294A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {statusBanner && (
        <div
          className={`no-print rounded-xl px-4 py-3 text-xs border flex items-center justify-between gap-3 ${
            statusBanner.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : statusBanner.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusBanner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-semibold underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ==================== TAB KATALOG: 11 DOKUMEN RESMI SIAP BOS ==================== */}
      {activeTab === 'katalog' && (
        <SiapBosCatalogBuilder
          workspace={workspace}
          schoolSettings={schoolSettings}
          kopSurat={kopSurat}
          paperSize={paperSize}
          onChangePaperSize={updatePaperSize}
          isAdminMode={Boolean(isAdminMode)}
          onNotice={onNotice}
          onOpenTaxCalculator={() => setActiveTab('pajak')}
          initialPrefill={kuitansiPrefill}
        />
      )}

      {/* ==================== TAB PAJAK: KALKULATOR PAJAK BOS OTOMATIS ==================== */}
      {activeTab === 'pajak' && (
        <SiapBosTaxCalculator
          workspace={workspace}
          schoolSettings={schoolSettings}
          kopSurat={kopSurat}
          paperSize={paperSize}
          onNotice={onNotice}
          onApplyToKuitansi={(payload: TaxCalculatorApplyPayload) => {
            setKuitansiPrefill({
              docId: 'kuitansi',
              seq: Date.now(),
              values: {
                nomorBukti: payload.nomorBukti,
                rekanan: payload.rekanan,
                uraianTransaksi: payload.uraian,
                nominalBruto: String(payload.nominalBruto),
                ppnMode: payload.ppnModeLabel,
                pphMode: payload.pphModeLabel,
                tahunAnggaran: String(workspace.profile.tahunAnggaran || 2026),
              },
            });
            setActiveTab('katalog');
            setStatusBanner({
              tone: 'success',
              text: `Hasil perhitungan pajak (${formatRupiah(payload.nominalBruto)}) berhasil disalin ke pratinjau Kuitansi resmi.`,
            });
          }}
          onApplyToTransaction={(payload: TaxCalculatorApplyPayload) => {
            setEditingTxId(null);
            setManualTaxMode(true);
            setTxJenis(payload.jenisTransaksi);
            setTxNomorBukti(payload.nomorBukti);
            setTxUraian(payload.uraian);
            setTxItems([]);
            setTxHonorRows([]);
            setTxManualBruto(payload.nominalBruto);
            setTxModePpn(payload.modePpn);
            setTxPpnRate(payload.ppnRate);
            setTxApplyPph21(payload.applyPph21);
            setTxApplyPph22(payload.applyPph22);
            setTxApplyPph23(payload.applyPph23);
            setTxRekananNpwp(payload.rekananBerNpwp);
            setActiveTab('transaksi');
            setStatusBanner({
              tone: 'success',
              text: `Nominal & pajak (${formatRupiah(payload.nominalBruto)}) berhasil dikirim ke formulir Catat Belanja (BKU). Silakan periksa lalu klik Simpan Transaksi.`,
            });
          }}
        />
      )}

      {/* ==================== TAB 0: BERANDA KEPALA SEKOLAH (ANTI-PUSING) ==================== */}
      {activeTab === 'ringkasan' && (
        <div className="no-print space-y-6">
          {/* Calm Executive Status Banner */}
          <div
            className={`rounded-xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 ${
              auditReadiness.isAuditReady
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F294A]">
                <ShieldCheck
                  className={`w-4 h-4 ${
                    auditReadiness.isAuditReady ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                />
                <span>
                  Status Kesiapan Pemeriksaan: {auditReadiness.readyCount} dari{' '}
                  {auditReadiness.totalChecks} Aspek Lengkap
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0F294A] leading-snug">
                {auditReadiness.headline}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {auditReadiness.summaryText}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {workspace.transactions.length === 0 ? (
                <button
                  type="button"
                  disabled={savingCloud}
                  onClick={() => void handleLoadDemoData()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#0F294A] hover:bg-[#173B69] text-white transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Muat Contoh Data Sekolah (Demo 1-Klik)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPrintDocKind('bundle_all');
                    setActiveTab('cetak');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#0F294A] hover:bg-[#173B69] text-white transition-colors"
                >
                  <Printer className="w-4 h-4 text-amber-300" />
                  <span>Cetak 1 Bendel SPJ Lengkap</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('transaksi')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-[#0F294A] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Belanja Baru</span>
              </button>
            </div>
          </div>

          {/* 3 Guided Steps (Zero Overwhelm) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('master')}
              className="text-left bg-white border border-slate-200 hover:border-[#0F294A] rounded-xl p-4 space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#0F294A]">
                <span>Langkah 1 · Profil &amp; RKAS</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Lengkapi nama Kepala Sekolah, Bendahara, Rekanan, atau impor file Excel ARKAS /
                e-RKAM.
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-500">
                {workspace.pegawaiList.length} Pegawai · {workspace.rekananList.length} Rekanan ·{' '}
                {workspace.rkasItems.length} Baris RKAS
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('transaksi')}
              className="text-left bg-white border border-slate-200 hover:border-[#0F294A] rounded-xl p-4 space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#0F294A]">
                <span>Langkah 2 · Catat Belanja Cepat</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pilih Paket Belanja Cepat (ATK, Honor, SPPD, Rapat, Servis). PPN &amp; PPh dihitung
                otomatis.
              </p>
              <p className="text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                {workspace.transactions.length} Transaksi tersimpan aman
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setPrintDocKind('bundle_tx');
                setActiveTab('cetak');
              }}
              className="text-left bg-white border border-slate-200 hover:border-[#0F294A] rounded-xl p-4 space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#0F294A]">
                <span>Langkah 3 · Cetak SPJ Siap Audit</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Cetak Kuitansi Dinas, SPK, BAPB, BAST, BKU, SPTJM, &amp; BA Kas pada kertas F4/A4
                tanpa ketik ulang.
              </p>
              <p className="text-[11px] font-mono tabular-nums text-sky-800 font-semibold">
                Siap Cetak Kertas F4 / A4
              </p>
            </button>
          </div>

          {/* 2-Column Executive Guardrail & Realisasi + Quick Prints */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Pemeriksa Kesiapan Audit */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-[#0F294A]">
                    Pemeriksa Kesiapan Audit Inspektorat &amp; Dinas
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Catatan otomatis dalam bahasa praktis agar berkas SPJ bebas temuan.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#0F294A] tabular-nums">
                  {auditReadiness.readyCount}/{auditReadiness.totalChecks} Siap
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {auditReadiness.findings.map((finding) => (
                  <div
                    key={finding.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      {finding.severity === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            finding.severity === 'action' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        />
                      )}
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-900">{finding.title}</p>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {finding.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab(finding.targetTab)}
                      className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                        finding.severity === 'ok'
                          ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          : 'bg-[#0F294A] border-[#0F294A] text-white hover:bg-[#173B69]'
                      }`}
                    >
                      <span>{finding.actionLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Realisasi Ringkas & Pintasan Cetak Kepala Sekolah */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0F294A]">
                    Pintasan Cetak Kepala Sekolah
                  </h4>
                  <span className="text-[11px] text-slate-500">1-Klik Pratinjau F4/A4</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    { kind: 'sptjm' as const, label: 'SPTJM Kepala Sekolah' },
                    { kind: 'bku' as const, label: 'Buku Kas Umum (BKU)' },
                    { kind: 'ba_kas' as const, label: 'BA Pemeriksaan Kas' },
                    { kind: 'realisasi' as const, label: 'Realisasi Komponen' },
                  ].map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => {
                        setPrintDocKind(item.kind);
                        setActiveTab('cetak');
                      }}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#0F294A] text-left font-semibold text-slate-800 transition-colors"
                    >
                      <span>{item.label}</span>
                      <Eye className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#0F294A]">
                    Serapan Komponen BOSP Aktif
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ledger')}
                    className="text-[11px] font-semibold text-sky-800 hover:underline"
                  >
                    Detail Buku Kas →
                  </button>
                </div>

                {ledgers.realisasiByKomponen.filter(
                  (r) => r.anggaranRkas > 0 || r.realisasiBruto > 0
                ).length === 0 ? (
                  <p className="text-xs text-slate-500 leading-relaxed py-2">
                    Belum ada pagu RKAS atau realisasi belanja. Klik{' '}
                    <strong>Muat Contoh Data Sekolah</strong> di atas untuk langsung melihat grafik
                    serapan 12 komponen BOSP.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {ledgers.realisasiByKomponen
                      .filter((r) => r.anggaranRkas > 0 || r.realisasiBruto > 0)
                      .slice(0, 5)
                      .map((row) => (
                        <div key={row.komponen} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-700 truncate">
                              {row.komponen}
                            </span>
                            <span className="font-mono tabular-nums font-bold text-[#0F294A] shrink-0">
                              {formatRupiah(row.realisasiBruto)} ({row.persentaseSerapan}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-[#0F294A] rounded-full"
                              style={{ width: `${Math.min(100, Math.max(4, row.persentaseSerapan))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 1: MASTER DATA & PENGATURAN ==================== */}
      {activeTab === 'master' && (
        <div className="no-print space-y-6">
          {/* Profil Keuangan BOSP */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Master Profil Sekolah &amp; Pejabat Pengelola Dana BOSP
                </h3>
                <p className="text-xs text-slate-500">
                  Otomatis menyinkronkan profil NPSN, Kop Surat, Kepala Sekolah, dan Bendahara ke
                  seluruh 15+ format berkas SPJ.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void persistWorkspace(workspace, 'Profil keuangan & pejabat BOSP disimpan ke Cloud.')
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Profil BOSP</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tahun Anggaran</label>
                <input
                  type="number"
                  value={workspace.profile.tahunAnggaran}
                  onChange={(e) =>
                    updateProfileField({
                      tahunAnggaran: Number(e.target.value) || new Date().getFullYear(),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tahap Aktif BOSP</label>
                <select
                  value={workspace.profile.tahapAktif}
                  onChange={(e) =>
                    updateProfileField({ tahapAktif: e.target.value as BospTahap })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Tahap 1">Tahap 1 (Jan–Jun)</option>
                  <option value="Tahap 2">Tahap 2 (Jul–Des)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Penerimaan BOSP Tahap 1 (Rp)
                </label>
                <input
                  type="number"
                  value={workspace.profile.penerimaanTahap1}
                  onChange={(e) =>
                    updateProfileField({
                      penerimaanTahap1: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Penerimaan BOSP Tahap 2 (Rp)
                </label>
                <input
                  type="number"
                  value={workspace.profile.penerimaanTahap2}
                  onChange={(e) =>
                    updateProfileField({
                      penerimaanTahap2: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Saldo Awal Tunai (Rp)</label>
                <input
                  type="number"
                  value={workspace.profile.saldoAwalTunai}
                  onChange={(e) =>
                    updateProfileField({
                      saldoAwalTunai: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Saldo Awal Bank (Rp)</label>
                <input
                  type="number"
                  value={workspace.profile.saldoAwalBank}
                  onChange={(e) =>
                    updateProfileField({
                      saldoAwalBank: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Kode Singkat Surat Sekolah
                </label>
                <input
                  type="text"
                  value={workspace.profile.kodeSingkatSurat}
                  onChange={(e) =>
                    updateProfileField({ kodeSingkatSurat: e.target.value.toUpperCase() })
                  }
                  placeholder="Contoh: SDN01"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ketua Komite Sekolah</label>
                <input
                  type="text"
                  value={workspace.profile.namaKomiteSekolah}
                  onChange={(e) =>
                    updateProfileField({ namaKomiteSekolah: e.target.value })
                  }
                  placeholder="Nama Ketua Komite"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Bendahara BOSP</label>
                <input
                  type="text"
                  value={workspace.profile.namaBendahara}
                  onChange={(e) =>
                    updateProfileField({ namaBendahara: e.target.value })
                  }
                  placeholder="Nama Lengkap & Gelar Bendahara"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIP Bendahara BOSP</label>
                <input
                  type="text"
                  value={workspace.profile.nipBendahara}
                  onChange={(e) =>
                    updateProfileField({ nipBendahara: e.target.value })
                  }
                  placeholder="NIP / NUPTK Bendahara"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Pengurus / Pemeriksa Barang
                </label>
                <input
                  type="text"
                  value={workspace.profile.namaPengurusBarang}
                  onChange={(e) =>
                    updateProfileField({ namaPengurusBarang: e.target.value })
                  }
                  placeholder="Nama Pengurus Barang"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NIP Pengurus Barang</label>
                <input
                  type="text"
                  value={workspace.profile.nipPengurusBarang}
                  onChange={(e) =>
                    updateProfileField({ nipPengurusBarang: e.target.value })
                  }
                  placeholder="NIP Pengurus Barang"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor SK Tim Pemeriksa Barang (untuk BAPB)
                </label>
                <input
                  type="text"
                  value={workspace.profile.noSkPemeriksa || ''}
                  onChange={(e) =>
                    updateProfileField({ noSkPemeriksa: e.target.value })
                  }
                  placeholder="Contoh: 800/012/SK-BOSP/2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          {/* Master Pegawai / Guru */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0F294A]" />
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Master Pegawai / Guru Penerima Honorarium &amp; SPPD ({workspace.pegawaiList.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void handlePullTeachersToPegawai()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tarik Otomatis dari Master Guru ({masterTeachers.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                value={newPegawai.nama}
                onChange={(e) => setNewPegawai({ ...newPegawai, nama: e.target.value })}
                placeholder="Nama Lengkap & Gelar *"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newPegawai.nipNuptk}
                onChange={(e) => setNewPegawai({ ...newPegawai, nipNuptk: e.target.value })}
                placeholder="NIP / NUPTK"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newPegawai.jabatan}
                onChange={(e) => setNewPegawai({ ...newPegawai, jabatan: e.target.value })}
                placeholder="Jabatan (Guru Honorer / Operator)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <select
                  value={newPegawai.statusAsn}
                  onChange={(e) =>
                    setNewPegawai({
                      ...newPegawai,
                      statusAsn: e.target.value as 'ASN' | 'NON_ASN',
                      golongan: e.target.value === 'ASN' ? 'III/a' : 'Non-ASN',
                    })
                  }
                  className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ASN">ASN</option>
                  <option value="NON_ASN">Non-ASN</option>
                </select>
                <input
                  type="text"
                  value={newPegawai.golongan}
                  onChange={(e) => setNewPegawai({ ...newPegawai, golongan: e.target.value })}
                  placeholder="Gol (III/a)"
                  className="flex-1 px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                value={newPegawai.noRekening}
                onChange={(e) => setNewPegawai({ ...newPegawai, noRekening: e.target.value })}
                placeholder="No. Rekening Bank"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newPegawai.npwp}
                onChange={(e) => setNewPegawai({ ...newPegawai, npwp: e.target.value })}
                placeholder="NPWP (opsional)"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="number"
                value={newPegawai.honorDefault || ''}
                onChange={(e) =>
                  setNewPegawai({ ...newPegawai, honorDefault: Math.max(0, Number(e.target.value) || 0) })
                }
                placeholder="Honor Standar (Rp)"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newPegawai.nama.trim()) return;
                  const entry: SiapbosPegawai = {
                    ...newPegawai,
                    id: `PGW-${Date.now().toString(36).toUpperCase()}`,
                    nama: newPegawai.nama.trim(),
                  };
                  void persistWorkspace(
                    { ...workspace, pegawaiList: [...workspace.pegawaiList, entry] },
                    `Pegawai ${entry.nama} ditambahkan.`
                  );
                  setNewPegawai({ ...newPegawai, nama: '', nipNuptk: '', noRekening: '', npwp: '' });
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Pegawai</span>
              </button>
            </div>

            {workspace.pegawaiList.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 text-left">Nama &amp; NIP/NUPTK</th>
                      <th className="py-2 px-3 text-left">Jabatan / Status</th>
                      <th className="py-2 px-3 text-left">Rekening &amp; NPWP</th>
                      <th className="py-2 px-3 text-right">Honor Standar</th>
                      <th className="py-2 px-3 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workspace.pegawaiList.map((pg) => (
                      <tr key={pg.id}>
                        <td className="py-2 px-3">
                          <strong>{pg.nama}</strong>
                          <div className="text-[11px] font-mono text-slate-500">{pg.nipNuptk || '-'}</div>
                        </td>
                        <td className="py-2 px-3">
                          {pg.jabatan} · {pg.statusAsn} ({pg.golongan})
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px]">
                          {pg.noRekening || '-'} {pg.npwp ? `· NPWP ${pg.npwp}` : ''}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatRupiah(pg.honorDefault)}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              void persistWorkspace({
                                ...workspace,
                                pegawaiList: workspace.pegawaiList.filter((item) => item.id !== pg.id),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Master Rekanan / Vendor */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0F294A] border-b border-slate-100 pb-3">
              Master Rekanan / Toko / Penyedia Barang &amp; Jasa ({workspace.rekananList.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                value={newRekanan.namaToko}
                onChange={(e) => setNewRekanan({ ...newRekanan, namaToko: e.target.value })}
                placeholder="Nama Toko / CV / PT *"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newRekanan.namaPemilik}
                onChange={(e) => setNewRekanan({ ...newRekanan, namaPemilik: e.target.value })}
                placeholder="Nama Pemilik / Direktur"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newRekanan.alamat}
                onChange={(e) => setNewRekanan({ ...newRekanan, alamat: e.target.value })}
                placeholder="Alamat Lengkap Toko"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newRekanan.npwp}
                onChange={(e) => setNewRekanan({ ...newRekanan, npwp: e.target.value })}
                placeholder="NPWP Rekanan (Kosongkan jika non-NPWP)"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newRekanan.bankName}
                onChange={(e) => setNewRekanan({ ...newRekanan, bankName: e.target.value })}
                placeholder="Nama Bank"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={newRekanan.noRekening}
                onChange={(e) => setNewRekanan({ ...newRekanan, noRekening: e.target.value })}
                placeholder="No. Rekening Rekanan"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newRekanan.noKtp}
                onChange={(e) => setNewRekanan({ ...newRekanan, noKtp: e.target.value })}
                placeholder="NIK KTP Pemilik"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newRekanan.namaToko.trim()) return;
                  const entry: SiapbosRekanan = {
                    ...newRekanan,
                    id: `VND-${Date.now().toString(36).toUpperCase()}`,
                    namaToko: newRekanan.namaToko.trim(),
                  };
                  void persistWorkspace(
                    { ...workspace, rekananList: [...workspace.rekananList, entry] },
                    `Rekanan ${entry.namaToko} berhasil ditambahkan.`
                  );
                  setNewRekanan({
                    ...newRekanan,
                    namaToko: '',
                    namaPemilik: '',
                    alamat: '',
                    npwp: '',
                    noRekening: '',
                    noKtp: '',
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Rekanan</span>
              </button>
            </div>

            {workspace.rekananList.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 text-left">Toko &amp; Pemilik</th>
                      <th className="py-2 px-3 text-left">Alamat</th>
                      <th className="py-2 px-3 text-left">NPWP &amp; Bank</th>
                      <th className="py-2 px-3 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workspace.rekananList.map((rk) => (
                      <tr key={rk.id}>
                        <td className="py-2 px-3">
                          <strong>{rk.namaToko}</strong>
                          <div className="text-[11px] text-slate-500">{rk.namaPemilik || '-'}</div>
                        </td>
                        <td className="py-2 px-3">{rk.alamat || '-'}</td>
                        <td className="py-2 px-3 font-mono text-[11px]">
                          NPWP: {rk.npwp || 'Non-NPWP'} · {rk.bankName} {rk.noRekening}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              void persistWorkspace({
                                ...workspace,
                                rekananList: workspace.rekananList.filter((item) => item.id !== rk.id),
                              })
                            }
                            className="p-1 text-slate-400 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: RKAS & IMPOR ARKAS / e-RKAM ==================== */}
      {activeTab === 'rkas' && (
        <div className="no-print space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#0F294A]">
                Impor Anggaran ARKAS / e-RKAM (.xlsx, .xls, .csv)
              </h3>
              <p className="text-xs text-slate-600">
                Unggah file ekspor RKAS dari aplikasi ARKAS Kemendikdasmen atau e-RKAM Kemenag agar
                seluruh kode rekening &amp; pagu kegiatan langsung tersedia saat input transaksi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={downloadArkasTemplateExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Template ARKAS</span>
              </button>
              <input
                ref={arkasFileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => void handleUploadArkasFile(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => arkasFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Excel ARKAS / e-RKAM</span>
              </button>
            </div>
          </div>

          {/* Manual RKAS Add */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase text-slate-600">
              Tambah Rincian RKAS Manual
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
              <select
                value={newRkas.komponenBosp}
                onChange={(e) => setNewRkas({ ...newRkas, komponenBosp: e.target.value })}
                className="lg:col-span-2 px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {BOSP_KOMPONEN_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newRkas.kodeRekening}
                onChange={(e) => setNewRkas({ ...newRkas, kodeRekening: e.target.value })}
                placeholder="Kode Rekening (5.1.02...)"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <input
                type="text"
                value={newRkas.uraianKegiatan}
                onChange={(e) => setNewRkas({ ...newRkas, uraianKegiatan: e.target.value })}
                placeholder="Uraian Kegiatan RKAS *"
                className="lg:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newRkas.volume}
                  onChange={(e) => setNewRkas({ ...newRkas, volume: Number(e.target.value) || 1 })}
                  placeholder="Vol"
                  className="w-20 px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <input
                  type="number"
                  value={newRkas.hargaSatuan || ''}
                  onChange={(e) =>
                    setNewRkas({ ...newRkas, hargaSatuan: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Harga (Rp)"
                  className="flex-1 px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!newRkas.uraianKegiatan.trim() || newRkas.hargaSatuan <= 0) return;
                  const item: SiapbosRkasItem = {
                    ...newRkas,
                    id: `RKAS-${Date.now().toString(36).toUpperCase()}`,
                    uraianKegiatan: newRkas.uraianKegiatan.trim(),
                    totalAnggaran: Math.round(newRkas.volume * newRkas.hargaSatuan),
                    sumberImpor: 'MANUAL',
                  };
                  void persistWorkspace(
                    { ...workspace, rkasItems: [...workspace.rkasItems, item] },
                    `Item RKAS "${item.uraianKegiatan}" ditambahkan.`
                  );
                  setNewRkas({ ...newRkas, uraianKegiatan: '', hargaSatuan: 0 });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Baris RKAS</span>
              </button>
            </div>
          </div>

          {/* RKAS Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 text-left">Kode Rekening</th>
                    <th className="py-2.5 px-3 text-left">Komponen &amp; Uraian RKAS</th>
                    <th className="py-2.5 px-3 text-right">Volume</th>
                    <th className="py-2.5 px-3 text-right">Total Pagu</th>
                    <th className="py-2.5 px-3 text-right">Realisasi</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.rkasItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada data RKAS. Unggah Excel ARKAS/e-RKAM atau tambah manual di atas.
                      </td>
                    </tr>
                  ) : (
                    workspace.rkasItems.map((item) => {
                      const used = workspace.transactions
                        .filter((t) => t.rkasItemId === item.id)
                        .reduce((s, t) => s + t.nominalBruto, 0);
                      return (
                        <tr key={item.id}>
                          <td className="py-2.5 px-3 font-mono text-[11px]">{item.kodeRekening}</td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{item.uraianKegiatan}</p>
                            <p className="text-[11px] text-slate-500">
                              {item.komponenBosp} · {item.sumberImpor}
                            </p>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {item.volume} {item.satuan}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                            {formatRupiah(item.totalAnggaran)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                            {formatRupiah(used)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                void persistWorkspace({
                                  ...workspace,
                                  rkasItems: workspace.rkasItems.filter((r) => r.id !== item.id),
                                })
                              }
                              className="p-1 text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: INPUT TRANSAKSI TUNGGAL (1x INPUT) ==================== */}
      {activeTab === 'transaksi' && (
        <div className="no-print space-y-6">
          <form
            onSubmit={(e) => void handleSaveTransaction(e)}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F294A]">
                  {editingTxId ? 'Edit Transaksi SPJ BOSP' : 'Catat Belanja / Kegiatan (1x Input)'}
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih salah satu Paket Cepat di bawah atau isi langsung untuk mencetak Kuitansi,
                  SPK, BAPB, BAST, Honor, SPPD, &amp; BKU secara otomatis.
                </p>
              </div>
              {editingTxId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTxId(null);
                    setTxNomorBukti('');
                    setTxTanggalKirim('');
                    setTxUraian('');
                    setTxItems([]);
                    setTxHonorRows([]);
                  }}
                  className="text-xs font-semibold text-slate-600 underline"
                >
                  Batal Edit (Buat Baru)
                </button>
              )}
            </div>

            {!editingTxId && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F294A]">
                    Paket Belanja Cepat (Isi Otomatis 1-Klik):
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Pilih jenis pengeluaran sekolah — uraian, kode rekening &amp; pajak langsung
                    menyesuaikan.
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'atk', label: 'Beli ATK & Barang' },
                      { id: 'honor', label: 'Bayar Honor Guru/Operator' },
                      { id: 'sppd', label: 'Perjalanan Dinas (SPPD)' },
                      { id: 'rapat', label: 'Konsumsi Rapat' },
                      { id: 'servis', label: 'Servis & Pemeliharaan' },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyQuickSpendingPreset(preset.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 hover:border-[#0F294A] hover:bg-[#0F294A] hover:text-white text-slate-800 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Core Fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Transaksi SPJ</label>
                <select
                  value={txJenis}
                  onChange={(e) => handleJenisChange(e.target.value as BospTransactionType)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="BELANJA_BARANG">Belanja Barang / ATK / Buku / Alat</option>
                  <option value="JASA_PEMELIHARAAN">Belanja Jasa / Sewa / Pemeliharaan</option>
                  <option value="HONORARIUM">Pembayaran Honorarium Pegawai / Narasumber</option>
                  <option value="PERJALANAN_DINAS">Perjalanan Dinas (Surat Tugas &amp; SPPD)</option>
                  <option value="KEGIATAN_RAPAT">Kegiatan / Rapat / Konsumsi &amp; Notulen</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  value={txTanggal}
                  onChange={(e) => setTxTanggal(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Metode Pembayaran &amp; Tahap
                </label>
                <div className="flex gap-2">
                  <select
                    value={txMetode}
                    onChange={(e) => setTxMetode(e.target.value as BospPaymentMethod)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="TUNAI">Kas Tunai</option>
                    <option value="BANK">Transfer Bank</option>
                  </select>
                  <select
                    value={txTahap}
                    onChange={(e) => setTxTahap(e.target.value as BospTahap)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Tahap 1">Tahap 1</option>
                    <option value="Tahap 2">Tahap 2</option>
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Tarik dari Pagu RKAS / ARKAS (Opsional)
                </label>
                <select
                  value={txRkasId}
                  onChange={(e) => handleSelectRkas(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Pilih Item RKAS atau isi manual di bawah --</option>
                  {workspace.rkasItems.map((r) => (
                    <option key={r.id} value={r.id}>
                      [{r.kodeRekening}] {r.uraianKegiatan} — Pagu {formatRupiah(r.totalAnggaran)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Rekening Belanja</label>
                <input
                  type="text"
                  value={txKodeRekening}
                  onChange={(e) => setTxKodeRekening(e.target.value)}
                  placeholder="5.1.02.01.01.0024"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Komponen BOSP</label>
                <select
                  value={txKomponen}
                  onChange={(e) => setTxKomponen(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {BOSP_KOMPONEN_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {txJenis === 'HONORARIUM' || txJenis === 'PERJALANAN_DINAS'
                    ? 'Pegawai Penanggung Jawab'
                    : 'Rekanan / Toko Penyedia'}
                </label>
                {txJenis === 'HONORARIUM' || txJenis === 'PERJALANAN_DINAS' ? (
                  <select
                    value={txPegawaiId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTxPegawaiId(id);
                      const found = workspace.pegawaiList.find((p) => p.id === id);
                      if (found && txJenis === 'PERJALANAN_DINAS') {
                        setTxSppd((prev) => ({
                          ...prev,
                          pegawaiId: found.id,
                          namaPegawai: found.nama,
                          nipPegawai: found.nipNuptk,
                          pangkatGolongan: found.golongan,
                          jabatan: found.jabatan,
                        }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Pilih Pegawai --</option>
                    {workspace.pegawaiList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama} ({p.jabatan})
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={txRekananId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTxRekananId(id);
                      const found = workspace.rekananList.find((r) => r.id === id);
                      if (found) setTxRekananNpwp(Boolean(found.npwp.trim()));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Pilih Rekanan / Toko --</option>
                    {workspace.rekananList.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.namaToko} ({r.npwp ? `NPWP ${r.npwp}` : 'Non-NPWP'})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Uraian Pembayaran / Kegiatan *
                </label>
                <input
                  type="text"
                  value={txUraian}
                  onChange={(e) => setTxUraian(e.target.value)}
                  placeholder="Contoh: Pembelian Kertas HVS, Tinta Printer, dan ATK Semester Ganjil"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nominal Bruto Total (Rp)
                </label>
                <input
                  type="number"
                  value={computedBruto || ''}
                  disabled={
                    txItems.length > 0 ||
                    (txJenis === 'HONORARIUM' && txHonorRows.length > 0) ||
                    txJenis === 'PERJALANAN_DINAS'
                  }
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setTxManualBruto(val);
                    if (txJenis === 'BELANJA_BARANG') setTxApplyPph22(val > 2_000_000);
                  }}
                  placeholder="Isi langsung atau pakai rincian di bawah"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono font-bold text-[#0F294A] disabled:bg-slate-50"
                />
              </div>
            </div>

            {/* DYNAMIC SUB-EDITOR: BARANG / JASA */}
            {(txJenis === 'BELANJA_BARANG' ||
              txJenis === 'JASA_PEMELIHARAAN' ||
              txJenis === 'KEGIATAN_RAPAT') && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/70">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-xs font-bold text-[#0F294A]">
                    Rincian Barang / Jasa pada Faktur &amp; SPK ({txItems.length} item)
                  </h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                      <span>Batas Tanggal Kirim (SPK):</span>
                      <input
                        type="date"
                        value={txTanggalKirim}
                        onChange={(e) => setTxTanggalKirim(e.target.value)}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setTxItems((prev) => [
                          ...prev,
                          {
                            id: `itm-${Date.now().toString(36)}-${prev.length}`,
                            namaBarang: '',
                            spesifikasi: '',
                            qty: 1,
                            satuan: 'Rim',
                            hargaSatuan: 0,
                            jumlah: 0,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0F294A] rounded"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tambah Item Faktur</span>
                    </button>
                  </div>
                </div>
                {txItems.map((itm, idx) => (
                  <div key={itm.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                    <input
                      type="text"
                      value={itm.namaBarang}
                      onChange={(e) =>
                        setTxItems((prev) =>
                          prev.map((row, rIdx) =>
                            rIdx === idx ? { ...row, namaBarang: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Nama Barang / Jasa"
                      className="sm:col-span-5 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                    <input
                      type="number"
                      value={itm.qty}
                      onChange={(e) =>
                        setTxItems((prev) =>
                          prev.map((row, rIdx) => {
                            if (rIdx !== idx) return row;
                            const qty = Math.max(0, Number(e.target.value) || 0);
                            return { ...row, qty, jumlah: Math.round(qty * row.hargaSatuan) };
                          })
                        )
                      }
                      placeholder="Qty"
                      className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                    <input
                      type="text"
                      value={itm.satuan}
                      onChange={(e) =>
                        setTxItems((prev) =>
                          prev.map((row, rIdx) =>
                            rIdx === idx ? { ...row, satuan: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Satuan"
                      className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                    <input
                      type="number"
                      value={itm.hargaSatuan || ''}
                      onChange={(e) =>
                        setTxItems((prev) =>
                          prev.map((row, rIdx) => {
                            if (rIdx !== idx) return row;
                            const hargaSatuan = Math.max(0, Number(e.target.value) || 0);
                            return { ...row, hargaSatuan, jumlah: Math.round(row.qty * hargaSatuan) };
                          })
                        )
                      }
                      placeholder="Harga Satuan"
                      className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setTxItems((prev) => prev.filter((_, rIdx) => rIdx !== idx))}
                      className="sm:col-span-1 text-red-600 hover:bg-red-50 rounded flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* DYNAMIC SUB-EDITOR: HONORARIUM */}
            {txJenis === 'HONORARIUM' && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#0F294A]">
                    Daftar Penerima Honorarium &amp; Hitung PPh 21 Otomatis ({txHonorRows.length} orang)
                  </h4>
                  <select
                    value=""
                    onChange={(e) => {
                      const pg = workspace.pegawaiList.find((p) => p.id === e.target.value);
                      if (!pg) return;
                      const row = calculateHonorariumRow({
                        id: `hnr-${Date.now().toString(36)}-${txHonorRows.length}`,
                        pegawaiId: pg.id,
                        nama: pg.nama,
                        nipNuptk: pg.nipNuptk,
                        jabatan: pg.jabatan,
                        golongan: pg.golongan,
                        statusAsn: pg.statusAsn,
                        hasNpwp: Boolean(pg.npwp.trim()),
                        noRekening: pg.noRekening,
                        volumeLabel: '1 Bulan',
                        jumlahBruto: pg.honorDefault || 500000,
                      });
                      setTxHonorRows((prev) => [...prev, row]);
                    }}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    <option value="">+ Tambah Penerima dari Master Pegawai...</option>
                    {workspace.pegawaiList.map((pg) => (
                      <option key={pg.id} value={pg.id}>
                        {pg.nama} ({pg.statusAsn} · {pg.golongan})
                      </option>
                    ))}
                  </select>
                </div>

                {txHonorRows.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs items-center bg-white p-2 rounded border border-slate-200">
                    <div className="sm:col-span-4">
                      <strong>{row.nama}</strong>
                      <div className="text-[10px] text-slate-500">
                        {row.statusAsn} ({row.golongan}) · PPh 21: {row.tarifPph21Persen}%
                      </div>
                    </div>
                    <input
                      type="text"
                      value={row.volumeLabel}
                      onChange={(e) =>
                        setTxHonorRows((prev) =>
                          prev.map((r, rIdx) => (rIdx === idx ? { ...r, volumeLabel: e.target.value } : r))
                        )
                      }
                      className="sm:col-span-2 px-2 py-1 border border-slate-300 rounded"
                    />
                    <input
                      type="number"
                      value={row.jumlahBruto}
                      onChange={(e) =>
                        setTxHonorRows((prev) =>
                          prev.map((r, rIdx) =>
                            rIdx === idx
                              ? calculateHonorariumRow({
                                  ...r,
                                  jumlahBruto: Math.max(0, Number(e.target.value) || 0),
                                })
                              : r
                          )
                        )
                      }
                      className="sm:col-span-3 px-2 py-1 border border-slate-300 rounded font-mono"
                    />
                    <div className="sm:col-span-2 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      Netto {formatRupiah(row.jumlahNetto)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setTxHonorRows((prev) => prev.filter((_, rIdx) => rIdx !== idx))}
                      className="sm:col-span-1 text-red-600 flex justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* DYNAMIC SUB-EDITOR: PERJALANAN DINAS / SPPD */}
            {txJenis === 'PERJALANAN_DINAS' && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50/70 text-xs">
                <h4 className="font-bold text-[#0F294A]">Rincian Surat Tugas &amp; SPPD</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={txSppd.namaPegawai}
                    onChange={(e) => setTxSppd({ ...txSppd, namaPegawai: e.target.value })}
                    placeholder="Nama Pegawai Ditugaskan"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={txSppd.instansiTujuan}
                    onChange={(e) => setTxSppd({ ...txSppd, instansiTujuan: e.target.value })}
                    placeholder="Instansi / Tempat Tujuan"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={txSppd.alatAngkut}
                    onChange={(e) => setTxSppd({ ...txSppd, alatAngkut: e.target.value })}
                    placeholder="Alat Angkut"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    type="date"
                    value={txSppd.tanggalBerangkat}
                    onChange={(e) => setTxSppd({ ...txSppd, tanggalBerangkat: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="date"
                    value={txSppd.tanggalKembali}
                    onChange={(e) => setTxSppd({ ...txSppd, tanggalKembali: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="number"
                    value={txSppd.lamaHari}
                    onChange={(e) => setTxSppd({ ...txSppd, lamaHari: Math.max(1, Number(e.target.value) || 1) })}
                    placeholder="Lama Hari"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="number"
                    value={txSppd.uangHarianPerHari}
                    onChange={(e) =>
                      setTxSppd({ ...txSppd, uangHarianPerHari: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="Uang Harian/Hari (Rp)"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="number"
                    value={txSppd.biayaTransport}
                    onChange={(e) =>
                      setTxSppd({ ...txSppd, biayaTransport: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="Biaya Transport PP (Rp)"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                  <input
                    type="number"
                    value={txSppd.biayaPenginapan}
                    onChange={(e) =>
                      setTxSppd({ ...txSppd, biayaPenginapan: Math.max(0, Number(e.target.value) || 0) })
                    }
                    placeholder="Biaya Penginapan (Rp)"
                    className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* KEGIATAN RAPAT & FOTO DOKUMENTASI */}
            <div className="border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-[#0F294A]">
                  Notulen Kegiatan &amp; Foto Dokumentasi SPJ ({txPhotos.length} foto)
                </h4>
                <div>
                  <input
                    ref={docPhotoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => void handleUploadPhotoDoc(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Foto Dokumentasi</span>
                  </button>
                </div>
              </div>
              {txJenis === 'KEGIATAN_RAPAT' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={txRapatTitle}
                    onChange={(e) => setTxRapatTitle(e.target.value)}
                    placeholder="Judul Rapat / Kegiatan"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={txRapatTempat}
                    onChange={(e) => setTxRapatTempat(e.target.value)}
                    placeholder="Tempat & Waktu Pelaksanaan"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={txRapatNotulen}
                    onChange={(e) => setTxRapatNotulen(e.target.value)}
                    placeholder="Ringkasan Notulen / Resume Kegiatan..."
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              {txPhotos.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {txPhotos.map((ph) => (
                    <div key={ph.id} className="w-28 border border-slate-200 rounded p-1.5 space-y-1">
                      <img src={ph.dataUrl} alt={ph.caption} className="h-16 w-full object-cover rounded" />
                      <button
                        type="button"
                        onClick={() => setTxPhotos((prev) => prev.filter((item) => item.id !== ph.id))}
                        className="text-[10px] text-red-600 underline block w-full text-center"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* LIVE TAX CALCULATOR & CROSS-MODULE SURAT KELUAR */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/80 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-[#0F294A]">Auto-Pilot Pajak BOSP</h4>
                    <p className="text-[11px] text-slate-500">
                      {txJenis === 'HONORARIUM'
                        ? 'PPh Pasal 21 dihitung otomatis per penerima ASN/Non-ASN.'
                        : txJenis === 'PERJALANAN_DINAS'
                          ? 'Perjalanan dinas bebas pungutan PPN dan PPh.'
                          : txJenis === 'JASA_PEMELIHARAAN'
                            ? 'PPN 11% dan PPh Pasal 23 jasa otomatis dihitung.'
                            : computedBruto > 2_000_000
                              ? 'Belanja di atas Rp 2 juta: PPN 11% & PPh Pasal 22 otomatis aktif.'
                              : 'Belanja s.d. Rp 2 juta: PPN 11% otomatis dihitung (tanpa PPh 22).'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setManualTaxMode((prev) => !prev)}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                  >
                    {manualTaxMode ? 'Tutup Pengaturan Manual' : 'Atur Pajak Manual'}
                  </button>
                </div>

                {manualTaxMode && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Penyesuaian Tarif PPN / PPh
                      </span>
                      <label className="inline-flex items-center gap-1.5 font-medium">
                        <input
                          type="checkbox"
                          checked={txRekananNpwp}
                          onChange={(e) => setTxRekananNpwp(e.target.checked)}
                        />
                        <span>Rekanan Ber-NPWP</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={txModePpn}
                        onChange={(e) => setTxModePpn(e.target.value as BospPpnMode)}
                        className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                      >
                        <option value="INCLUSIVE">Harga Termasuk PPN</option>
                        <option value="EXCLUSIVE">Tambah PPN di Atas Harga</option>
                        <option value="BEBAS">Bebas / Non-PPN</option>
                      </select>
                      <select
                        value={txPpnRate}
                        disabled={txModePpn === 'BEBAS'}
                        onChange={(e) => setTxPpnRate(Number(e.target.value) as 0 | 11 | 12)}
                        className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                      >
                        <option value={11}>PPN 11%</option>
                        <option value={12}>PPN 12%</option>
                        <option value={0}>PPN 0%</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={txApplyPph21}
                          onChange={(e) => setTxApplyPph21(e.target.checked)}
                        />
                        <span>PPh 21 (Honor)</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={txApplyPph22}
                          onChange={(e) => setTxApplyPph22(e.target.checked)}
                        />
                        <span>PPh 22 (&gt; Rp 2 Juta)</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={txApplyPph23}
                          onChange={(e) => setTxApplyPph23(e.target.checked)}
                        />
                        <span>PPh 23 (Jasa/Sewa)</span>
                      </label>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2 font-mono tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-500 block">DPP</span>
                    <strong>{formatRupiah(liveTax.nominalDpp)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">PPN</span>
                    <strong>{formatRupiah(liveTax.nominalPpn)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Total PPh</span>
                    <strong>{formatRupiah(liveTax.totalPungutanPph)}</strong>
                  </div>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200 pt-2">
                  <span className="font-semibold text-slate-700">Nominal Netto Diterima Rekanan/Pegawai:</span>
                  <strong className="font-mono tabular-nums text-sm text-[#0F294A]">
                    {formatRupiah(liveTax.nominalNetto)}
                  </strong>
                </div>
              </div>

              {/* Auto-Numbering Cross Module Surat Keluar */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                <h4 className="font-bold text-[#0F294A]">
                  Integrasi Nomor Surat Keluar Otomatis (Operator Sekolah)
                </h4>
                <p className="text-slate-600">
                  Centang surat dinas yang dibutuhkan agar nomor surat ditarik otomatis dan langsung
                  tercatat ke <strong>Buku Agenda Surat Keluar Operator Sekolah</strong>.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <label className="inline-flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50">
                    <input
                      type="checkbox"
                      checked={autoLetters.SPK}
                      onChange={(e) => setAutoLetters({ ...autoLetters, SPK: e.target.checked })}
                    />
                    <span>Surat Pesanan / SPK</span>
                  </label>
                  <label className="inline-flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50">
                    <input
                      type="checkbox"
                      checked={autoLetters.SURAT_TUGAS}
                      onChange={(e) =>
                        setAutoLetters({ ...autoLetters, SURAT_TUGAS: e.target.checked })
                      }
                    />
                    <span>Surat Tugas</span>
                  </label>
                  <label className="inline-flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50">
                    <input
                      type="checkbox"
                      checked={autoLetters.SPPD}
                      onChange={(e) => setAutoLetters({ ...autoLetters, SPPD: e.target.checked })}
                    />
                    <span>SPPD</span>
                  </label>
                  <label className="inline-flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50">
                    <input
                      type="checkbox"
                      checked={autoLetters.PENGANTAR_SPJ}
                      onChange={(e) =>
                        setAutoLetters({ ...autoLetters, PENGANTAR_SPJ: e.target.checked })
                      }
                    />
                    <span>Surat Pengantar SPJ</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={savingCloud}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {savingCloud
                    ? 'Menyimpan...'
                    : editingTxId
                      ? 'Perbarui Transaksi & Berkas SPJ'
                      : 'Simpan Transaksi & Generate Seluruh SPJ'}
                </span>
              </button>
            </div>
          </form>

          {/* Saved Transactions & SPJ Completeness Checklist */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F294A]">
                Daftar Transaksi &amp; Ceklis Kelengkapan Berkas SPJ
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {workspace.transactions.length} Transaksi
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 text-left">Tanggal &amp; Bukti</th>
                    <th className="py-2.5 px-3 text-left">Uraian &amp; Nomor Surat</th>
                    <th className="py-2.5 px-3 text-right">Bruto / Pajak</th>
                    <th className="py-2.5 px-3 text-left">Ceklis Kelengkapan SPJ</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Belum ada transaksi BOSP tersimpan. Isi formulir Single-Input di atas.
                      </td>
                    </tr>
                  ) : (
                    workspace.transactions.map((tx) => {
                      const spj = evaluateSpjCompleteness(tx);
                      return (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono text-[11px] tabular-nums">
                            <div className="font-bold text-[#0F294A]">{tx.nomorBukti}</div>
                            <div className="text-slate-500">{tx.tanggalTransaksi}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{tx.uraianKegiatan}</p>
                            <p className="text-[11px] text-slate-500">
                              {tx.jenisTransaksi} · {tx.kodeRekening || '-'}
                            </p>
                            {(tx.spkNo || tx.suratTugasNo || tx.sppdNo || tx.suratPengantarNo) && (
                              <p className="text-[10px] font-mono text-emerald-700 mt-0.5">
                                {[tx.spkNo, tx.suratTugasNo, tx.sppdNo, tx.suratPengantarNo]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            <div className="font-bold text-[#0F294A]">{formatRupiah(tx.nominalBruto)}</div>
                            <div className="text-[10px] text-slate-500">
                              Pajak: {formatRupiah(tx.nominalPpn + tx.nominalPph21 + tx.nominalPph22 + tx.nominalPph23)}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono font-bold text-[11px] text-[#0F294A]">
                                {spj.completedCount}/{spj.totalCount} ({spj.percent}%)
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {spj.requiredKeys.map((item) => (
                                <label
                                  key={item.key}
                                  className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-slate-200 bg-white cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={item.checked}
                                    onChange={() => void handleToggleChecklistItem(tx, item.key)}
                                  />
                                  <span>{item.label}</span>
                                </label>
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setPrintTxId(tx.id);
                                  setPrintDocKind('bundle_tx');
                                  setActiveTab('cetak');
                                }}
                                title="Cetak Bundel SPJ 1-Klik"
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-[#0F294A] hover:bg-[#173B69] rounded"
                              >
                                Bundel SPJ
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLoadTxForEdit(tx)}
                                title="Edit Transaksi"
                                className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void persistWorkspace(
                                    {
                                      ...workspace,
                                      transactions: workspace.transactions.filter((t) => t.id !== tx.id),
                                    },
                                    'Transaksi dihapus dari BKU.'
                                  )
                                }
                                title="Hapus"
                                className="p-1.5 text-slate-400 hover:text-red-700 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: BKU, PENUTUPAN KAS & LAPORAN ==================== */}
      {activeTab === 'ledger' && (
        <div className="no-print space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'bku' as const, label: 'Buku Kas Umum (BKU)' },
                { id: 'pembantu' as const, label: 'Pembantu Tunai & Bank' },
                { id: 'pajak' as const, label: 'Pembantu Pajak & Setoran' },
                { id: 'ba_kas' as const, label: 'BA Pemeriksaan & Penutupan Kas' },
                { id: 'realisasi' as const, label: 'Realisasi per Komponen BOSP' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setLedgerSubTab(sub.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                    ledgerSubTab === sub.id
                      ? 'bg-[#0F294A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => exportSiapbosLedgerExcel(workspace)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Ekspor BKU &amp; Pajak (.xlsx)</span>
            </button>
          </div>

          {ledgerSubTab === 'bku' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-3 text-left">Tanggal</th>
                      <th className="py-2.5 px-3 text-left">No. Bukti</th>
                      <th className="py-2.5 px-3 text-left">Uraian</th>
                      <th className="py-2.5 px-3 text-right">Penerimaan</th>
                      <th className="py-2.5 px-3 text-right">Pengeluaran</th>
                      <th className="py-2.5 px-3 text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgers.bkuRows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 px-3 font-mono text-[11px] tabular-nums">{r.tanggal}</td>
                        <td className="py-2 px-3 font-mono text-[11px]">{r.nomorBukti}</td>
                        <td className="py-2 px-3">{r.uraian}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700">
                          {r.penerimaan > 0 ? formatRupiah(r.penerimaan) : '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-red-700">
                          {r.pengeluaran > 0 ? formatRupiah(r.pengeluaran) : '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">
                          {formatRupiah(r.saldoBerjalan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {ledgerSubTab === 'pembantu' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-[#0F294A]">
                  Buku Pembantu Kas Tunai (Saldo: {formatRupiah(ledgers.summary.saldoAkhirTunai)})
                </h4>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left">Tgl / Bukti</th>
                      <th className="py-1.5 text-left">Uraian</th>
                      <th className="py-1.5 text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgers.tunaiRows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-1.5 font-mono text-[11px]">{r.tanggal}</td>
                        <td className="py-1.5">{r.uraian}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">
                          {formatRupiah(r.saldoBerjalan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-[#0F294A]">
                  Buku Pembantu Bank (Saldo: {formatRupiah(ledgers.summary.saldoAkhirBank)})
                </h4>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left">Tgl / Bukti</th>
                      <th className="py-1.5 text-left">Uraian</th>
                      <th className="py-1.5 text-right">Saldo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgers.bankRows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-1.5 font-mono text-[11px]">{r.tanggal}</td>
                        <td className="py-1.5">{r.uraian}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">
                          {formatRupiah(r.saldoBerjalan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {ledgerSubTab === 'pajak' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-3 text-left">Bukti &amp; Uraian</th>
                      <th className="py-2.5 px-3 text-right">PPN</th>
                      <th className="py-2.5 px-3 text-right">PPh 21</th>
                      <th className="py-2.5 px-3 text-right">PPh 22/23</th>
                      <th className="py-2.5 px-3 text-right">Total Pajak</th>
                      <th className="py-2.5 px-3 text-right">Status Setor ke Negara</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgers.pajakRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          Belum ada transaksi dengan pungutan pajak.
                        </td>
                      </tr>
                    ) : (
                      ledgers.pajakRows.map((pRow) => (
                        <tr key={pRow.id}>
                          <td className="py-2 px-3">
                            <strong>{pRow.nomorBukti}</strong> · {pRow.uraian}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatRupiah(pRow.ppn)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatRupiah(pRow.pph21)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatRupiah(pRow.pph22 + pRow.pph23)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">
                            {formatRupiah(pRow.totalPajak)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const nextTxs = workspace.transactions.map((t) =>
                                  t.id === pRow.id
                                    ? {
                                        ...t,
                                        pajakSudahDisetor: !t.pajakSudahDisetor,
                                        tanggalSetorPajak: !t.pajakSudahDisetor ? todayIso : '',
                                      }
                                    : t
                                );
                                void persistWorkspace({ ...workspace, transactions: nextTxs });
                              }}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                                pRow.statusSetor === 'Sudah Disetor'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-800'
                              }`}
                            >
                              {pRow.statusSetor}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {ledgerSubTab === 'ba_kas' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
              <h4 className="text-sm font-bold text-[#0F294A]">
                Simpan Berita Acara Pemeriksaan Kas &amp; Register Penutupan Kas Bulanan
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Periode Bulan</label>
                  <select
                    value={closingMonth}
                    onChange={(e) => setClosingMonth(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        Bulan {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tanggal Penutupan</label>
                  <input
                    type="date"
                    value={closingDate}
                    onChange={(e) => setClosingDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Catatan Pemeriksaan</label>
                  <input
                    type="text"
                    value={closingNote}
                    onChange={(e) => setClosingNote(e.target.value)}
                    placeholder="Saldo fisik dan rekening bank sesuai."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const closing: SiapbosKasClosing = {
                      id: `CLS-${workspace.profile.tahunAnggaran}-${closingMonth}`,
                      periodeBulan: closingMonth,
                      tahunAnggaran: workspace.profile.tahunAnggaran,
                      tanggalPenutupan: closingDate,
                      saldoTunaiFisik: ledgers.summary.saldoAkhirTunai,
                      saldoBankRekening: ledgers.summary.saldoAkhirBank,
                      catatanPemeriksaan: closingNote || 'Sesuai BKU',
                      pecahanUang: [],
                      createdAt: new Date().toISOString(),
                    };
                    const nextClosings = [
                      closing,
                      ...workspace.kasClosings.filter((c) => c.id !== closing.id),
                    ];
                    setSelectedClosingId(closing.id);
                    void persistWorkspace(
                      { ...workspace, kasClosings: nextClosings },
                      `Penutupan Kas Bulan ${closingMonth} berhasil direkam.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#0F294A] rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Rekam Register Penutupan Kas</span>
                </button>
              </div>
            </div>
          )}

          {ledgerSubTab === 'realisasi' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-3 text-left">Komponen BOSP</th>
                      <th className="py-2.5 px-3 text-right">Pagu RKAS</th>
                      <th className="py-2.5 px-3 text-right">Realisasi</th>
                      <th className="py-2.5 px-3 text-right">Sisa</th>
                      <th className="py-2.5 px-3 text-right">Serapan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgers.realisasiByKomponen.map((row) => (
                      <tr key={row.komponen}>
                        <td className="py-2 px-3 font-medium">{row.komponen}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatRupiah(row.anggaranRkas)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                          {formatRupiah(row.realisasiBruto)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatRupiah(row.sisaAnggaran)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">
                          {row.persentaseSerapan}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: CETAK BERKAS SPJ & BUNDEL 1-KLIK ==================== */}
      {activeTab === 'cetak' && (
        <SiapBosDocumentPreviewer
          workspace={workspace}
          schoolSettings={schoolSettings}
          kopSurat={kopSurat}
          paperSize={paperSize}
          onChangePaperSize={updatePaperSize}
          docKind={printDocKind}
          onChangeDocKind={setPrintDocKind}
          selectedTx={selectedPrintTx}
          onSelectTxId={setPrintTxId}
          selectedClosing={selectedClosing}
          cloudSynced={cloudSynced && !savingCloud}
          onNotice={onNotice}
        />
      )}
    </section>
  );
};
