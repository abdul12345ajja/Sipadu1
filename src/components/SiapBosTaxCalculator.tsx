import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  Copy,
  FileText,
  Info,
  Package,
  Printer,
  RotateCcw,
  Users,
  Wrench,
} from 'lucide-react';
import {
  calculateSiapbosTaxes,
  formatRupiah,
  terbilangRupiah,
  type BospPpnMode,
  type BospTransactionType,
  type SiapbosCloudWorkspace,
} from '../../shared/siapbosTypes.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import { printSchoolDocument } from '../utils/schoolExport.ts';

export type TaxCalcCategory = 'BARANG' | 'JASA' | 'HONOR';

export interface TaxCalculatorApplyPayload {
  category: TaxCalcCategory;
  jenisTransaksi: BospTransactionType;
  nominalBruto: number;
  modePpn: BospPpnMode;
  ppnRate: 0 | 11;
  applyPph21: boolean;
  applyPph22: boolean;
  applyPph23: boolean;
  rekananBerNpwp: boolean;
  pph21RateOverride?: number;
  uraian: string;
  rekanan: string;
  nomorBukti: string;
  ppnModeLabel: string;
  pphModeLabel: string;
}

interface SiapBosTaxCalculatorProps {
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  onApplyToKuitansi: (payload: TaxCalculatorApplyPayload) => void;
  onApplyToTransaction: (payload: TaxCalculatorApplyPayload) => void;
  onNotice?: (msg: string | null) => void;
}

const fmt = (n: number) => formatRupiah(Math.round(n || 0));

const QUICK_AMOUNTS = [1_800_000, 3_850_000, 4_350_000, 9_360_000, 11_100_000];

export const SiapBosTaxCalculator: React.FC<SiapBosTaxCalculatorProps> = ({
  workspace,
  schoolSettings,
  kopSurat,
  paperSize,
  onApplyToKuitansi,
  onApplyToTransaction,
  onNotice,
}) => {
  const [category, setCategory] = useState<TaxCalcCategory>('BARANG');
  const [nominalInput, setNominalInput] = useState<string>('9360000');
  const [ppnMode, setPpnMode] = useState<'INCLUSIVE' | 'EXCLUSIVE' | 'BEBAS'>('BEBAS');
  const [hasNpwp, setHasNpwp] = useState<boolean>(true);
  const [applyPph22, setApplyPph22] = useState<boolean>(true);
  const [jasaApplyPpn, setJasaApplyPpn] = useState<boolean>(false);
  const [pph21Rate, setPph21Rate] = useState<0 | 5 | 15>(5);
  const [uraian, setUraian] = useState<string>(
    'Pengadaan Buku Teks Utama Kurikulum Nasional sebanyak 180 eksemplar @ Rp52.000 (PPN dibebaskan).'
  );
  const [rekanan, setRekanan] = useState<string>('CV Pustaka Edukasi Mandiri');
  const [nomorBukti, setNomorBukti] = useState<string>('BPU-05');
  const [copied, setCopied] = useState(false);

  const slipRef = useRef<HTMLDivElement | null>(null);

  const rawNominal = useMemo(() => {
    const cleaned = Number(nominalInput.replace(/[^\d]/g, ''));
    return Number.isFinite(cleaned) && cleaned > 0 ? Math.round(cleaned) : 0;
  }, [nominalInput]);

  const effectiveModePpn: BospPpnMode = useMemo(() => {
    if (category === 'HONOR') return 'BEBAS';
    if (category === 'JASA' && !jasaApplyPpn) return 'BEBAS';
    return ppnMode;
  }, [category, jasaApplyPpn, ppnMode]);

  const effectivePpnRate: 0 | 11 = effectiveModePpn === 'BEBAS' ? 0 : 11;

  const jenisTransaksi: BospTransactionType =
    category === 'HONOR'
      ? 'HONORARIUM'
      : category === 'JASA'
        ? 'JASA_PEMELIHARAAN'
        : 'BELANJA_BARANG';

  const result = useMemo(
    () =>
      calculateSiapbosTaxes({
        jenisTransaksi,
        nominalBruto: rawNominal,
        modePpn: effectiveModePpn,
        ppnRate: effectivePpnRate,
        applyPph21: category === 'HONOR' && pph21Rate > 0,
        applyPph22: category === 'BARANG' && applyPph22,
        applyPph23: category === 'JASA',
        rekananBerNpwp: hasNpwp,
        pph21RateOverride: category === 'HONOR' ? pph21Rate : undefined,
      }),
    [applyPph22, category, effectiveModePpn, effectivePpnRate, hasNpwp, jenisTransaksi, pph21Rate, rawNominal]
  );

  const pphAmount = result.nominalPph21 + result.nominalPph22 + result.nominalPph23;
  const pphLabel = useMemo(() => {
    if (category === 'BARANG') {
      if (!applyPph22) return 'PPh 22 (Tidak Dipotong)';
      if (result.nominalBruto <= 2_000_000) return 'PPh 22 (Bebas ≤ Rp 2 Jt)';
      return `PPh 22 (${hasNpwp ? '1,5% Ber-NPWP' : '3% Non-NPWP'})`;
    }
    if (category === 'JASA') {
      return `PPh 23 (${hasNpwp ? '2% Ber-NPWP' : '4% Non-NPWP'})`;
    }
    return `PPh 21 (${pph21Rate}%)`;
  }, [applyPph22, category, hasNpwp, pph21Rate, result.nominalBruto]);

  const buildPayload = (): TaxCalculatorApplyPayload => ({
    category,
    jenisTransaksi,
    nominalBruto: result.nominalBruto,
    modePpn: effectiveModePpn,
    ppnRate: effectivePpnRate,
    applyPph21: category === 'HONOR' && pph21Rate > 0,
    applyPph22: category === 'BARANG' && applyPph22,
    applyPph23: category === 'JASA',
    rekananBerNpwp: hasNpwp,
    pph21RateOverride: category === 'HONOR' ? pph21Rate : undefined,
    uraian: uraian.trim() || 'Transaksi Belanja Dana BOS/BOSP',
    rekanan: rekanan.trim() || 'Rekanan / Penerima',
    nomorBukti: nomorBukti.trim() || 'BKU-2026-001',
    ppnModeLabel: effectiveModePpn === 'BEBAS' ? 'Tanpa PPN' : 'Termasuk PPN 11%',
    pphModeLabel:
      category === 'HONOR' && pph21Rate > 0
        ? 'PPh 21 (5% Honor)'
        : category === 'JASA'
          ? 'PPh 23 (2% Jasa)'
          : category === 'BARANG' && applyPph22 && result.nominalBruto > 2_000_000
            ? 'PPh 22 (1,5% Barang)'
            : 'Tanpa PPh',
  });

  const handleCategorySwitch = (next: TaxCalcCategory) => {
    setCategory(next);
    if (next === 'BARANG') {
      setPpnMode('BEBAS');
      setApplyPph22(true);
      setUraian('Pengadaan Buku Teks Utama Kurikulum Nasional sebanyak 180 eksemplar @ Rp52.000 (PPN dibebaskan).');
      setRekanan('CV Pustaka Edukasi Mandiri');
      setNomorBukti('BPU-05');
    } else if (next === 'JASA') {
      setJasaApplyPpn(false);
      setPpnMode('BEBAS');
      setUraian('Servis berkala printer, kipas angin dinding, dan pompa air sanitasi sekolah (SPK 421.2/019/SPK-BOS/2026).');
      setRekanan('CV Teknik Mandiri Sejahtera');
      setNomorBukti('421.2/021/BAST-JASA/BOS/2026');
    } else {
      setPph21Rate(0);
      setUraian('Pembayaran Honor Guru Kelas & Tenaga Kependidikan Non-ASN Bulan Januari 2026.');
      setRekanan('Guru & Tendik Non-ASN');
      setNomorBukti('BPU-09 & 10');
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      `RINCIAN PERHITUNGAN PAJAK DANA BOS/BOSP`,
      `Kategori: ${
        category === 'BARANG'
          ? 'Pembelian Barang / Belanja Modal / ATK'
          : category === 'JASA'
            ? 'Belanja Jasa / Sewa / Konsumsi'
            : 'Honorarium Narasumber / Non-ASN'
      }`,
      `No. Bukti: ${nomorBukti || '-'} | Rekanan/Penerima: ${rekanan || '-'}`,
      `Uraian: ${uraian || '-'}`,
      `----------------------------------`,
      `Total Bruto / Faktur : ${fmt(result.nominalBruto)}`,
      `DPP                  : ${fmt(result.nominalDpp)}`,
      `PPN (11%)            : ${fmt(result.nominalPpn)}`,
      `${pphLabel.padEnd(21)}: ${fmt(pphAmount)}`,
      `Total Pajak Disetor  : ${fmt(result.totalPajak)}`,
      `Dibayarkan Bersih    : ${fmt(result.nominalNetto)}`,
      `Terbilang Bersih     : ${terbilangRupiah(result.nominalNetto)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      onNotice?.('Ringkasan perhitungan pajak berhasil disalin ke clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotice?.('Tidak dapat mengakses clipboard browser. Gunakan tombol Cetak Rincian Pajak.');
    }
  };

  const handlePrintSlip = () => {
    printSchoolDocument(
      slipRef.current,
      `Rincian_Pajak_BOS_${nomorBukti || 'SLIP'}`,
      paperSize,
      onNotice,
      'narrow',
      'portrait'
    );
  };

  const namaSekolah =
    schoolSettings.namaSekolah?.trim() ||
    workspace.profile.namaSekolah?.trim() ||
    'SD Negeri Harapan Nusantara';
  const npsn = schoolSettings.npsn?.trim() || workspace.profile.npsn?.trim() || '00000000 (Contoh)';
  const namaKepsek =
    schoolSettings.namaKepalaSekolah?.trim() ||
    workspace.profile.namaKepalaSekolah?.trim() ||
    'Nama Kepala Sekolah, S.Pd.';
  const nipKepsek =
    schoolSettings.nipKepalaSekolah?.trim() ||
    workspace.profile.nipKepalaSekolah?.trim() ||
    '19800101 200501 1 001';
  const namaBendahara = workspace.profile.namaBendahara?.trim() || 'Nama Bendahara BOS, S.E.';
  const nipBendahara = workspace.profile.nipBendahara?.trim() || '19900101 201501 2 001';
  const cityLabel = blankOr(schoolSettings.kotaTempatCetak, 'Kabupaten / Kota (Contoh)');
  const todayLabel = formatIndonesianDate(new Date().toISOString().slice(0, 10));

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-[#0F294A] flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-700" />
            <span>Kalkulator Pajak BOS Otomatis (PPN, PPh 21, 22, 23)</span>
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            Hitung otomatis DPP, PPN 11%, PPh 21/22/23, total pajak yang wajib disetor ke Kas Negara,
            dan nominal bersih yang dibayarkan kepada toko/rekanan. Hasilnya dapat langsung disalin
            ke Kuitansi &amp; BKU atau dicetak sebagai lampiran SPJ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNominalInput('9360000');
            setHasNpwp(true);
            handleCategorySwitch('BARANG');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Simulasi</span>
        </button>
      </div>

      {/* Category Mode Selector */}
      <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-3">
        {(
          [
            {
              id: 'BARANG' as const,
              icon: Package,
              title: 'Pembelian Barang / Modal / ATK',
              desc: 'PPN 11% (Include/Exclude) & PPh 22 (1,5% ber-NPWP / 3% non-NPWP).',
            },
            {
              id: 'JASA' as const,
              icon: Wrench,
              title: 'Belanja Jasa / Sewa / Konsumsi',
              desc: 'PPh 23 (2% ber-NPWP / 4% non-NPWP) + opsi PPN 11%.',
            },
            {
              id: 'HONOR' as const,
              icon: Users,
              title: 'Honorarium Narasumber / Non-ASN',
              desc: 'PPh 21 sesuai status/golongan (0%, 5% Non-PNS/Gol. III, 15% Gol. IV).',
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = category === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleCategorySwitch(item.id)}
              className={`text-left rounded-xl border p-4 transition-all space-y-1.5 ${
                active
                  ? 'bg-[#0F294A] border-[#0F294A] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F294A]/50'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
                <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-emerald-700'}`} />
                <span>{item.title}</span>
              </div>
              <p className={`text-[11px] leading-relaxed ${active ? 'text-slate-200' : 'text-slate-600'}`}>
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Calculator + Live Breakdown */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: INPUT PANEL */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0F294A]">
              Nominal Nota / Bruto (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={rawNominal > 0 ? rawNominal.toLocaleString('id-ID') : ''}
              onChange={(e) => setNominalInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Contoh: 9.360.000"
              className="w-full px-3.5 py-2.5 text-lg font-mono font-bold tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setNominalInput(String(amt))}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors ${
                    rawNominal === amt
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {fmt(amt)}
                </button>
              ))}
            </div>
          </div>

          {/* Mode-specific Toggles */}
          {category === 'BARANG' && (
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-800">Perlakuan PPN 11%</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      ['INCLUSIVE', 'Sudah Termasuk (Include)'],
                      ['EXCLUSIVE', 'Belum Termasuk (Exclude)'],
                      ['BEBAS', 'Bebas / Tanpa PPN'],
                    ] as const
                  ).map(([mode, lbl]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPpnMode(mode)}
                      className={`px-2.5 py-2 rounded-lg font-semibold border text-[11px] transition-colors ${
                        ppnMode === mode
                          ? 'bg-[#0F294A] text-white border-[#0F294A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <label className="flex-1 flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={hasNpwp}
                    onChange={(e) => setHasNpwp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>
                    <strong className="block text-slate-900">Rekanan Ber-NPWP</strong>
                    <span className="text-[11px] text-slate-600">
                      PPh 22: {hasNpwp ? '1,5% (normal)' : '3% (tarif non-NPWP)'}
                    </span>
                  </span>
                </label>

                <label className="flex-1 flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={applyPph22}
                    onChange={(e) => setApplyPph22(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>
                    <strong className="block text-slate-900">Potong PPh Pasal 22</strong>
                    <span className="text-[11px] text-slate-600">
                      Berlaku bila bruto &gt; Rp 2.000.000
                    </span>
                  </span>
                </label>
              </div>
            </div>
          )}

          {category === 'JASA' && (
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row gap-3">
                <label className="flex-1 flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={hasNpwp}
                    onChange={(e) => setHasNpwp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>
                    <strong className="block text-slate-900">Penyedia Ber-NPWP</strong>
                    <span className="text-[11px] text-slate-600">
                      PPh 23: {hasNpwp ? '2% (normal)' : '4% (tarif non-NPWP)'}
                    </span>
                  </span>
                </label>

                <label className="flex-1 flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={jasaApplyPpn}
                    onChange={(e) => setJasaApplyPpn(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>
                    <strong className="block text-slate-900">Kenakan PPN 11%</strong>
                    <span className="text-[11px] text-slate-600">
                      Aktifkan jika penyedia PKP (bukan catering daerah)
                    </span>
                  </span>
                </label>
              </div>

              {jasaApplyPpn && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      ['INCLUSIVE', 'Sudah Termasuk PPN (Include)'],
                      ['EXCLUSIVE', 'Belum Termasuk PPN (Exclude)'],
                    ] as const
                  ).map(([mode, lbl]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPpnMode(mode)}
                      className={`px-3 py-2 rounded-lg font-semibold border text-[11px] transition-colors ${
                        ppnMode === mode
                          ? 'bg-[#0F294A] text-white border-[#0F294A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {category === 'HONOR' && (
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <label className="block text-xs font-semibold text-slate-800">
                Status / Golongan Penerima Honor (Tarif PPh Pasal 21)
              </label>
              <select
                value={pph21Rate}
                onChange={(e) => setPph21Rate(Number(e.target.value) as 0 | 5 | 15)}
                className="w-full px-3 py-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                <option value={0}>0% — PNS Gol. I / II atau Bebas Potongan</option>
                <option value={5}>5% — Non-PNS / Narasumber Umum / PNS Gol. III</option>
                <option value={15}>15% — PNS / Pejabat Golongan IV</option>
              </select>
            </div>
          )}

          {/* Optional Reference Fields for Kuitansi / Slip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                No. Bukti / Kuitansi (Opsional)
              </label>
              <input
                type="text"
                value={nomorBukti}
                onChange={(e) => setNomorBukti(e.target.value)}
                placeholder="BPU-05"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nama Rekanan / Penerima
              </label>
              <input
                type="text"
                value={rekanan}
                onChange={(e) => setRekanan(e.target.value)}
                placeholder="CV Pustaka Edukasi Mandiri"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Uraian Transaksi / Keperluan Belanja
              </label>
              <textarea
                rows={2}
                value={uraian}
                onChange={(e) => setUraian(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE OUTPUT SUMMARY & ACTIONS */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border-2 border-[#0F294A] rounded-xl overflow-hidden shadow-sm">
            <div className="bg-[#0F294A] text-white px-5 py-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                  Hasil Perhitungan Pajak Otomatis
                </p>
                <p className="text-sm font-bold">
                  {category === 'BARANG'
                    ? 'Belanja Barang / Modal / ATK'
                    : category === 'JASA'
                      ? 'Belanja Jasa / Sewa / Konsumsi'
                      : 'Honorarium Narasumber / Non-ASN'}
                </p>
              </div>
              <span className="text-[11px] font-mono bg-white/10 px-2.5 py-1 rounded">
                {effectiveModePpn === 'INCLUSIVE'
                  ? 'Include PPN'
                  : effectiveModePpn === 'EXCLUSIVE'
                    ? 'Exclude PPN'
                    : 'Non-PPN'}
              </span>
            </div>

            <div className="p-5 space-y-3">
              <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Total Nilai Faktur / Bruto</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">
                    {fmt(result.nominalBruto)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-600">Dasar Pengenaan Pajak (DPP)</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-800">
                    {fmt(result.nominalDpp)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    PPN {effectivePpnRate > 0 ? `(${effectivePpnRate}%)` : '(Bebas / Non-PPN)'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-amber-700">
                    {fmt(result.nominalPpn)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-600">{pphLabel}</span>
                  <span className="font-mono font-semibold tabular-nums text-amber-700">
                    {fmt(pphAmount)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2 bg-amber-50/80 px-3 -mx-3 rounded">
                  <span className="font-bold text-amber-900">Total Pajak Wajib Disetor</span>
                  <span className="font-mono font-bold tabular-nums text-amber-900 text-base">
                    {fmt(result.totalPajak)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-2 bg-emerald-50 px-3 -mx-3 rounded-lg mt-2">
                  <div>
                    <p className="font-bold text-emerald-900">Nominal Bersih Dibayarkan</p>
                    <p className="text-[11px] text-emerald-800">
                      Diterima oleh {rekanan.trim() || 'Toko / Rekanan / Penerima'}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-emerald-800 text-lg sm:text-xl">
                    {fmt(result.nominalNetto)}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] space-y-1">
                <p className="text-slate-600">
                  <strong>Terbilang Bersih:</strong>{' '}
                  <em className="text-slate-900">{terbilangRupiah(result.nominalNetto)}</em>
                </p>
                <p className="text-slate-600">
                  <strong>Terbilang Pajak:</strong>{' '}
                  <em className="text-slate-900">{terbilangRupiah(result.totalPajak)}</em>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onApplyToKuitansi(buildPayload())}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#059669] hover:bg-emerald-700 text-white transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Salin Hasil ke Kuitansi / BKU</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintSlip}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-[#0F294A] hover:bg-[#173B69] text-white transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Rincian Pajak</span>
                </button>
                <button
                  type="button"
                  onClick={() => onApplyToTransaction(buildPayload())}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-[#0F294A] hover:bg-slate-50 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>Kirim ke Form Catat Belanja</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Ringkasan Disalin' : 'Salin Teks Ringkasan'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-[11px] text-sky-950 flex items-start gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Catatan Ketentuan Pajak Belanja Dana BOS/BOSP:</p>
              <ul className="list-disc list-inside space-y-0.5 text-sky-900">
                <li>Pembelian barang di atas <strong>Rp 2.000.000</strong> dikenakan PPN 11% dan PPh Pasal 22 (1,5% ber-NPWP, atau 3% jika non-NPWP).</li>
                <li>Belanja jasa / sewa / konsumsi dikenakan PPh Pasal 23 sebesar 2% (ber-NPWP) atau 4% (non-NPWP).</li>
                <li>Honorarium narasumber / tenaga non-ASN dikenakan PPh Pasal 21 sesuai status kepegawaian dan golongan.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* PRINTABLE OFFICIAL TAX CALCULATION SLIP */}
      <div className="hidden print:block">
        <div ref={slipRef} className="print-container">
          <div className="a4-sheet mx-auto bg-white p-6 space-y-4 text-slate-900 text-[11px] font-sans">
            <header className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-2.5 flex items-center justify-between gap-3">
              <div className="w-12 h-12 flex items-center justify-center shrink-0">
                {kopSurat.logoKiriDataUrl && (
                  <img src={kopSurat.logoKiriDataUrl} alt="Logo Daerah" className="max-h-12 max-w-12 object-contain" />
                )}
              </div>
              <div className="flex-1 text-center leading-tight space-y-0.5">
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-800">
                  {kopSurat.headerLine1.trim() || `PEMERINTAH ${cityLabel.toUpperCase()} · DINAS PENDIDIKAN`}
                </p>
                <h2 className="text-base font-bold uppercase text-[#0F294A] font-serif">{namaSekolah}</h2>
                <p className="text-[9px] text-slate-600">
                  {blankOr(schoolSettings.alamatSekolah, 'Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id')} · NPSN: {npsn}
                </p>
              </div>
              <div className="w-12 h-12 flex items-center justify-center shrink-0">
                {kopSurat.logoKananDataUrl && (
                  <img src={kopSurat.logoKananDataUrl} alt="Logo Sekolah" className="max-h-12 max-w-12 object-contain" />
                )}
              </div>
            </header>

            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                LEMBAR RINCIAN PERHITUNGAN PAJAK DANA BOS/BOSP
              </h3>
              <p className="text-[10px] text-slate-600">
                No. Bukti: <strong className="font-mono">{nomorBukti || '-'}</strong> · TA {workspace.profile.tahunAnggaran || 2026}
              </p>
            </div>

            <table className="w-full text-[10.5px] border border-slate-300 bg-slate-50/70">
              <tbody>
                <tr>
                  <td className="w-44 font-semibold px-3 py-1">Kategori Transaksi</td>
                  <td className="w-3">:</td>
                  <td className="px-2 py-1 font-bold">
                    {category === 'BARANG'
                      ? 'Pembelian Barang / Belanja Modal / ATK'
                      : category === 'JASA'
                        ? 'Belanja Jasa / Sewa / Konsumsi'
                        : 'Honorarium Narasumber / Tenaga Non-ASN'}
                  </td>
                </tr>
                <tr>
                  <td className="font-semibold px-3 py-1">Rekanan / Penerima</td>
                  <td>:</td>
                  <td className="px-2 py-1">{rekanan || '-'} ({hasNpwp ? 'Ber-NPWP' : 'Non-NPWP'})</td>
                </tr>
                <tr>
                  <td className="font-semibold px-3 py-1 align-top">Uraian Belanja</td>
                  <td className="align-top">:</td>
                  <td className="px-2 py-1">{uraian || '-'}</td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-3 py-1.5 text-left">Komponen Perhitungan</th>
                  <th className="border border-slate-800 px-3 py-1.5 text-center w-32">Tarif / Ket.</th>
                  <th className="border border-slate-800 px-3 py-1.5 text-right w-40">Nominal (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-3 py-1.5 font-semibold">Total Nilai Faktur / Bruto</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-center">
                    {effectiveModePpn === 'INCLUSIVE' ? 'Include PPN' : effectiveModePpn === 'EXCLUSIVE' ? 'Exclude PPN' : 'Non-PPN'}
                  </td>
                  <td className="border border-slate-800 px-3 py-1.5 text-right font-mono tabular-nums font-bold">
                    {fmt(result.nominalBruto)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-1.5">Dasar Pengenaan Pajak (DPP)</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-center">100 / {100 + effectivePpnRate}</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-right font-mono tabular-nums">
                    {fmt(result.nominalDpp)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-1.5">Pajak Pertambahan Nilai (PPN)</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-center">{effectivePpnRate}%</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-right font-mono tabular-nums">
                    {fmt(result.nominalPpn)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-3 py-1.5">{pphLabel}</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-center">{hasNpwp ? 'Ber-NPWP' : 'Non-NPWP'}</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-right font-mono tabular-nums">
                    {fmt(pphAmount)}
                  </td>
                </tr>
                <tr className="bg-slate-100 font-bold">
                  <td className="border border-slate-800 px-3 py-1.5" colSpan={2}>Total Pajak Wajib Disetor ke Kas Negara</td>
                  <td className="border border-slate-800 px-3 py-1.5 text-right font-mono tabular-nums">
                    {fmt(result.totalPajak)}
                  </td>
                </tr>
                <tr className="bg-emerald-50 font-bold">
                  <td className="border border-slate-800 px-3 py-2" colSpan={2}>Nominal Bersih Dibayarkan kepada Rekanan / Penerima</td>
                  <td className="border border-slate-800 px-3 py-2 text-right font-mono tabular-nums text-[#059669]">
                    {fmt(result.nominalNetto)}
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-[10px] italic bg-slate-50 border border-slate-300 px-3 py-1.5">
              Terbilang Dibayarkan Bersih: <strong>{terbilangRupiah(result.nominalNetto)}</strong>
            </p>

            <footer className="print-avoid-break break-inside-avoid pt-4 grid grid-cols-2 gap-4 text-[10px]">
              <div>
                <p>Mengetahui / Menyetujui,</p>
                <p className="font-semibold">Kepala Sekolah,</p>
                <div className="h-12" />
                <p className="font-bold underline">{namaKepsek}</p>
                <p className="font-mono text-[9.5px]">NIP. {nipKepsek}</p>
              </div>
              <div className="text-right">
                <p>{cityLabel}, {todayLabel}</p>
                <p className="font-semibold">Bendahara Dana BOS/BOSP,</p>
                <div className="h-12" />
                <p className="font-bold underline">{namaBendahara}</p>
                <p className="font-mono text-[9.5px]">NIP. {nipBendahara}</p>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
};
