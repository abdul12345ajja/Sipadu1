import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Lock,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  calculateSiapbosTaxes,
  formatRupiah,
  terbilangRupiah,
  type SiapbosCloudWorkspace,
} from '../../shared/siapbosTypes.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';
import {
  getSiapbosCatalogDoc,
  SIAPBOS_CATALOG_DOCS,
  SIAPBOS_CATEGORIES,
  type SiapbosCatalogCategoryId,
  type SiapbosCatalogDocId,
  type SiapbosCatalogDocMeta,
} from '../data/siapbosDocCatalog.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import { downloadSchoolDocumentPdf, printSchoolDocument } from '../utils/schoolExport.ts';
import { ThreeStepWorkflowBar } from './ThreeStepWorkflowBar.tsx';

export interface SiapbosCatalogPrefill {
  docId: SiapbosCatalogDocId;
  values: Record<string, string>;
  seq: number;
}

interface SiapBosCatalogBuilderProps {
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  onChangePaperSize: (size: PaperSize) => void;
  isAdminMode: boolean;
  onNotice?: (msg: string | null) => void;
  onOpenTaxCalculator?: () => void;
  initialPrefill?: SiapbosCatalogPrefill | null;
}

const fmt = (n: number) => `Rp ${Math.round(n || 0).toLocaleString('id-ID')}`;

export const SiapBosCatalogBuilder: React.FC<SiapBosCatalogBuilderProps> = ({
  workspace,
  schoolSettings,
  kopSurat,
  paperSize,
  onChangePaperSize,
  isAdminMode,
  onNotice,
  onOpenTaxCalculator,
  initialPrefill,
}) => {
  const [view, setView] = useState<'katalog' | 'builder'>('katalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | SiapbosCatalogCategoryId>('ALL');

  const [selectedDocId, setSelectedDocId] = useState<SiapbosCatalogDocId>('rkas');
  const activeDoc = useMemo(() => getSiapbosCatalogDoc(selectedDocId), [selectedDocId]);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    activeDoc.defaultOrientation
  );
  const [marginMode, setMarginMode] = useState<'normal' | 'narrow'>('narrow');
  const [mobilePane, setMobilePane] = useState<'form' | 'preview'>('form');
  const [formValues, setFormValues] = useState<Record<string, string>>(
    () => ({ ...activeDoc.sampleValues })
  );
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (!initialPrefill) return;
    const targetDoc = getSiapbosCatalogDoc(initialPrefill.docId);
    setSelectedDocId(targetDoc.id);
    setOrientation(targetDoc.defaultOrientation);
    setFormValues({ ...targetDoc.sampleValues, ...initialPrefill.values });
    setView('builder');
    setMobilePane('preview');
  }, [initialPrefill]);

  // Admin-only editable identity overrides (strictly readOnly when isAdminMode === false)
  const [adminIdentity, setAdminIdentity] = useState({
    namaSekolah: schoolSettings.namaSekolah || workspace.profile.namaSekolah || 'SD/MI PERCONTOHAN SIPADU',
    npsn: schoolSettings.npsn || workspace.profile.npsn || '00000000',
    namaKepsek: schoolSettings.namaKepalaSekolah || workspace.profile.namaKepalaSekolah || 'Nama Kepala Sekolah, S.Pd.',
    nipKepsek: schoolSettings.nipKepalaSekolah || workspace.profile.nipKepalaSekolah || '19800101 200501 1 001',
    namaBendahara: workspace.profile.namaBendahara || 'Nama Bendahara BOS, S.E.',
    nipBendahara: workspace.profile.nipBendahara || '19900101 201501 2 001',
  });

  const identity = isAdminMode
    ? adminIdentity
    : {
        namaSekolah:
          schoolSettings.namaSekolah?.trim() ||
          workspace.profile.namaSekolah?.trim() ||
          'SD/MI PERCONTOHAN SIPADU',
        npsn: schoolSettings.npsn?.trim() || workspace.profile.npsn?.trim() || '00000000',
        namaKepsek:
          schoolSettings.namaKepalaSekolah?.trim() ||
          workspace.profile.namaKepalaSekolah?.trim() ||
          'Nama Kepala Sekolah, S.Pd.',
        nipKepsek:
          schoolSettings.nipKepalaSekolah?.trim() ||
          workspace.profile.nipKepalaSekolah?.trim() ||
          '19800101 200501 1 001',
        namaBendahara: workspace.profile.namaBendahara?.trim() || 'Nama Bendahara BOS, S.E.',
        nipBendahara: workspace.profile.nipBendahara?.trim() || '19900101 201501 2 001',
      };

  const sheetRef = useRef<HTMLDivElement | null>(null);

  const groupedCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SIAPBOS_CATEGORIES.filter((c) => categoryFilter === 'ALL' || c.id === categoryFilter)
      .map((category) => ({
        category,
        items: SIAPBOS_CATALOG_DOCS.filter((doc) => {
          if (doc.category !== category.id) return false;
          if (!q) return true;
          return (
            doc.title.toLowerCase().includes(q) ||
            doc.shortDesc.toLowerCase().includes(q) ||
            doc.badgeCode.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [categoryFilter, searchQuery]);

  const openDocument = (doc: SiapbosCatalogDocMeta, mode: 'sample' | 'blank') => {
    setSelectedDocId(doc.id);
    setOrientation(doc.defaultOrientation);
    setFormValues(mode === 'sample' ? { ...doc.sampleValues } : {});
    setView('builder');
    setMobilePane(mode === 'sample' ? 'preview' : 'form');
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || exportingPdf) return;
    setExportingPdf(true);
    try {
      await downloadSchoolDocumentPdf(
        sheetRef.current,
        `SIAPBOS_${activeDoc.id}_${formValues.tahunAnggaran || '2026'}_${paperSize}`,
        paperSize,
        { marginMode, orientation }
      );
      onNotice?.(`Berhasil mengunduh PDF ${activeDoc.title} (${paperSize} ${orientation}).`);
    } finally {
      setExportingPdf(false);
    }
  };

  // Calculations for dynamic financial documents
  const num = (key: string, fallback = 0) => {
    const parsed = Number(String(formValues[key] ?? '').replace(/[^\d.-]/g, ''));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  const valStr = (key: string, fallback = '-') => formValues[key]?.trim() || fallback;
  const cityLabel = blankOr(schoolSettings.kotaTempatCetak, 'Kota Pendidikan');
  const dateLabel = formValues.tanggalDokumen
    ? formatIndonesianDate(formValues.tanggalDokumen)
    : formatIndonesianDate(new Date().toISOString().slice(0, 10));

  const kuitansiTax = useMemo(() => {
    const bruto = num('nominalBruto', 3330000);
    const hasPpn = formValues.ppnMode === 'Termasuk PPN 11%';
    const pphMode = formValues.pphMode || 'Tanpa PPh';
    const jenisTransaksi = pphMode.includes('21')
      ? 'HONORARIUM'
      : pphMode.includes('23')
        ? 'JASA_PEMELIHARAAN'
        : 'BELANJA_BARANG';
    return calculateSiapbosTaxes({
      jenisTransaksi,
      nominalBruto: bruto,
      modePpn: hasPpn ? 'INCLUSIVE' : 'BEBAS',
      ppnRate: hasPpn ? 11 : 0,
      applyPph21: pphMode.includes('21'),
      applyPph22: pphMode.includes('22'),
      applyPph23: pphMode.includes('23'),
      rekananBerNpwp: true,
    });
  }, [formValues.nominalBruto, formValues.pphMode, formValues.ppnMode]);

  const paguTotal = num('paguTotal', 126000000);
  const realisasiTotal = num('realisasiTotal', Math.round(paguTotal * 0.92));

  const rkasRows = useMemo(
    () => [
      { kode: '05.02', rek: '5.1.02.01.01.0001', komponen: 'Pengembangan Perpustakaan & Buku Teks', vol: '160 Eks', pct: 18, pagu: Math.round(paguTotal * 0.18), real: Math.round(realisasiTotal * 0.19) },
      { kode: '03.05', rek: '5.1.02.01.01.0024', komponen: 'Pelaksanaan Asesmen, KKG & ATK Pembelajaran', vol: '1 Paket', pct: 22, pagu: Math.round(paguTotal * 0.22), real: Math.round(realisasiTotal * 0.22) },
      { kode: '05.05', rek: '5.1.02.02.01.0013', komponen: 'Pembayaran Honorarium & Kegiatan Ekstrakurikuler', vol: '12 Bln', pct: 25, pagu: Math.round(paguTotal * 0.25), real: Math.round(realisasiTotal * 0.24) },
      { kode: '05.08', rek: '5.1.02.03.02.0010', komponen: 'Pemeliharaan Sarana Prasarana Sekolah', vol: '4 Ruang', pct: 17, pagu: Math.round(paguTotal * 0.17), real: Math.round(realisasiTotal * 0.16) },
      { kode: '07.12', rek: '5.1.02.02.01.0061', komponen: 'Langganan Daya, Listrik & Internet Sekolah', vol: '12 Bln', pct: 18, pagu: paguTotal - (Math.round(paguTotal * 0.18) + Math.round(paguTotal * 0.22) + Math.round(paguTotal * 0.25) + Math.round(paguTotal * 0.17)), real: realisasiTotal - (Math.round(realisasiTotal * 0.19) + Math.round(realisasiTotal * 0.22) + Math.round(realisasiTotal * 0.24) + Math.round(realisasiTotal * 0.16)) },
    ],
    [paguTotal, realisasiTotal]
  );

  const bkuRows = useMemo(() => {
    const saldoAwal = num('saldoAwal', 12500000);
    const items = [
      { tgl: '02 Des 2026', bukti: 'BKM-001', kode: '4.1.01', uraian: 'Saldo Awal Kas / Penerimaan BOSP Tahap 2', debet: saldoAwal, kredit: 0 },
      { tgl: '05 Des 2026', bukti: 'BKK-011', kode: '5.1.02.01', uraian: 'Pengadaan Buku Teks Utama & Koleksi Perpustakaan', debet: 0, kredit: 4850000 },
      { tgl: '12 Des 2026', bukti: 'BKK-012', kode: '5.1.02.02', uraian: 'Pembayaran Langganan Internet & Listrik Sekolah', debet: 0, kredit: 1250000 },
      { tgl: '16 Des 2026', bukti: 'BKP-013', kode: '2.1.01', uraian: 'Pungut PPN 11% & PPh 22 Belanja ATK (No. Bukti Kuitansi: BKK-014)', debet: 375000, kredit: 0 },
      { tgl: '19 Des 2026', bukti: 'BKK-014', kode: '5.1.02.01', uraian: 'Belanja Kertas HVS, Tinta Printer & Map Arsip SPJ', debet: 0, kredit: 3330000 },
      { tgl: '22 Des 2026', bukti: 'SSP-014', kode: '2.1.01', uraian: 'Setor Pajak PPN & PPh 22 ke Kas Negara (Ref: BKK-014)', debet: 0, kredit: 375000 },
    ];
    let running = 0;
    return items.map((row) => {
      running = running + row.debet - row.kredit;
      return { ...row, saldo: running };
    });
  }, [formValues.saldoAwal]);

  const pajakRows = useMemo(
    () => [
      { no: 1, tgl: '05 Des 2026', bukti: 'BKK-011', jenis: 'PPN 11%', rekanan: 'Toko Buku Cerdas', ntpn: '7B4C91E2A014', pungut: 480000, setor: 480000 },
      { no: 2, tgl: '05 Des 2026', bukti: 'BKK-011', jenis: 'PPh 22 (1,5%)', rekanan: 'Toko Buku Cerdas', ntpn: '9D2F44C8B112', pungut: 65000, setor: 65000 },
      { no: 3, tgl: '19 Des 2026', bukti: 'BKK-014', jenis: 'PPN 11%', rekanan: 'CV Mitra Aksara', ntpn: '4E8A12D7F091', pungut: 330000, setor: 330000 },
      { no: 4, tgl: '19 Des 2026', bukti: 'BKK-014', jenis: 'PPh 22 (1,5%)', rekanan: 'CV Mitra Aksara', ntpn: '6C1B88E3A554', pungut: 45000, setor: 45000 },
      { no: 5, tgl: '26 Des 2026', bukti: 'BKK-015', jenis: 'PPh 21 (5%)', rekanan: 'Narasumber Workshop', ntpn: '3F7D50C2E881', pungut: 75000, setor: 75000 },
    ],
    []
  );

  const renderKop = () => (
    <header className="print-avoid-break break-inside-avoid border-b-[3px] border-double border-slate-900 pb-2.5 flex items-center justify-between gap-3">
      <div className="w-12 h-12 flex items-center justify-center shrink-0">
        {kopSurat.logoKiriDataUrl ? (
          <img src={kopSurat.logoKiriDataUrl} alt="Logo Daerah" className="max-h-12 max-w-12 object-contain" />
        ) : (
          <svg className="w-10 h-11" viewBox="0 0 64 72" fill="none" aria-hidden="true">
            <path d="M32 4L56 12V34C56 50.5 45.2 61.8 32 68C18.8 61.8 8 50.5 8 34V12L32 4Z" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth="2.5" />
            <polygon points="32,14 34.2,20.2 40.8,20.2 35.5,24 37.5,30.2 32,26.5 26.5,30.2 28.5,24 23.2,20.2 29.8,20.2" fill="#D4AF37" stroke="#0F172A" strokeWidth="0.9" />
            <path d="M21 36H43V46C43 50 38 54 32 56C26 54 21 50 21 46V36Z" fill="#1E3A8A" />
          </svg>
        )}
      </div>
      <div className="flex-1 text-center space-y-0.5 leading-tight">
        <p className="text-[9.5px] font-bold uppercase tracking-wide text-slate-800">
          {kopSurat.headerLine1.trim() || `PEMERINTAH ${cityLabel.toUpperCase()} · DINAS PENDIDIKAN`}
        </p>
        <h2 className="text-sm sm:text-base font-bold uppercase text-[#0F294A] font-serif">
          {identity.namaSekolah}
        </h2>
        <p className="text-[9px] text-slate-600 font-sans">
          {blankOr(schoolSettings.alamatSekolah, 'Jl. Pendidikan Digital No. 01 — Portal sipadu.my.id')} · NPSN: {identity.npsn} · Pengelola Dana BOS/BOSP
        </p>
      </div>
      <div className="w-12 h-12 flex items-center justify-center shrink-0">
        {kopSurat.logoKananDataUrl ? (
          <img src={kopSurat.logoKananDataUrl} alt="Logo Sekolah" className="max-h-12 max-w-12 object-contain" />
        ) : (
          <svg className="w-10 h-11" viewBox="0 0 64 72" fill="none" aria-hidden="true">
            <polygon points="32,4 58,20 50,58 32,68 14,58 6,20" fill="#ECFDF5" stroke="#059669" strokeWidth="2.4" />
            <path d="M21 29C25 27 29 28 32 31C35 28 39 27 43 29V45C39 43 35 44 32 47C29 44 25 43 21 45V29Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" />
          </svg>
        )}
      </div>
    </header>
  );

  const renderMetaGrid = (pairs: Array<[string, string]>) => (
    <div className="print-avoid-break break-inside-avoid border border-slate-300 bg-slate-50/70 rounded px-3 py-2 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[9.5px] font-sans">
      {pairs.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <p className="text-slate-500 uppercase tracking-wider text-[8.5px] font-semibold">
            {label}
          </p>
          <p className="font-semibold text-slate-900 truncate">{value}</p>
        </div>
      ))}
    </div>
  );

  const renderTembusan = (items: string[]) => (
    <div className="w-full text-left pt-4 mt-2 border-t border-dashed border-slate-200 text-[9.5px] font-sans leading-snug text-slate-700">
      <p className="font-semibold text-slate-900 mb-0.5">Tembusan disampaikan kepada Yth.:</p>
      <ol className="list-decimal list-inside space-y-0.5">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ol>
    </div>
  );

  const renderSignatures = (
    extraThird?: { label?: string; role: string; name: string; sub?: string },
    tembusanItems?: string[]
  ) => (
    <div className="print-avoid-break break-inside-avoid pt-3 space-y-2">
      <footer
        className={`grid gap-4 text-[10px] font-sans ${
          extraThird ? 'grid-cols-3 text-center' : 'grid-cols-2'
        }`}
      >
        <div className={extraThird ? 'text-center' : 'text-left'}>
          <p>{extraThird ? 'Mengetahui,' : 'Menyetujui / Mengetahui,'}</p>
          <p className="font-semibold">Kepala Sekolah,</p>
          <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
          <p className="font-bold underline">{identity.namaKepsek}</p>
          <p className="font-mono text-[9.5px]">NIP. {identity.nipKepsek}</p>
        </div>
        {extraThird && (
          <div className="text-center">
            <p>{extraThird.label || 'Menyetujui / Memeriksa,'}</p>
            <p className="font-semibold">{extraThird.role}</p>
            <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
            <p className="font-bold underline">{extraThird.name}</p>
            {extraThird.sub && <p className="text-[9px] text-slate-600">{extraThird.sub}</p>}
          </div>
        )}
        <div className={extraThird ? 'text-center' : 'text-right'}>
          <p>
            {cityLabel}, {dateLabel}
          </p>
          <p className="font-semibold">Bendahara Dana BOS/BOSP,</p>
          <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
          <p className="font-bold underline">{identity.namaBendahara}</p>
          <p className="font-mono text-[9.5px]">NIP. {identity.nipBendahara}</p>
        </div>
      </footer>
      {tembusanItems && tembusanItems.length > 0 && renderTembusan(tembusanItems)}
    </div>
  );

  const renderOfficialDocumentBody = () => {
    switch (activeDoc.id) {
      case 'rkas':
      case 'alokasi_komponen':
      case 'laporan_realisasi': {
        const showRealisasi = activeDoc.id === 'laporan_realisasi';
        const totalPagu = rkasRows.reduce((s, r) => s + r.pagu, 0);
        const totalReal = rkasRows.reduce((s, r) => s + r.real, 0);
        const sisaTotal = totalPagu - totalReal;
        const pctSerapan = totalPagu > 0 ? Math.round((totalReal / totalPagu) * 100) : 0;
        const jumlahSiswa = num('jumlahSiswa', 140);
        return (
          <div className="space-y-3 text-[10.5px] font-sans">
            <div className="text-center space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.title}
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <strong className="font-mono">{valStr('nomorDokumen', '421.2/001/RKAS/2026')}</strong> ·
                Tahun Anggaran {valStr('tahunAnggaran', '2026')} · {valStr('tahap', 'Tahap 1 & Tahap 2')}
              </p>
            </div>

            {renderMetaGrid([
              ['Satuan Pendidikan', identity.namaSekolah],
              ['NPSN', identity.npsn],
              ['Periode / Tahap', valStr('tahap', 'Tahap 1 & Tahap 2')],
              ['Jumlah Peserta Didik', `${jumlahSiswa} Siswa`],
            ])}

            <p className="text-[10.5px] font-serif leading-relaxed text-justify text-slate-800">
              {showRealisasi
                ? `Berdasarkan ketentuan Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) yang berlaku serta realisasi penerimaan dan pengeluaran kas selama ${valStr('tahap', 'Tahap 1 & Tahap 2')} Tahun Anggaran ${valStr('tahunAnggaran', '2026')}, bersama ini disampaikan Laporan Realisasi Penggunaan Dana BOS/BOSP pada ${identity.namaSekolah} dengan rincian per komponen sebagai berikut:`
                : `Menindaklanjuti penyusunan rencana kerja satuan pendidikan dan hasil musyawarah bersama Komite Sekolah serta Dewan Guru, berikut ditetapkan ${activeDoc.title} Dana BOS/BOSP ${identity.namaSekolah} Tahun Anggaran ${valStr('tahunAnggaran', '2026')} sebagai acuan belanja yang transparan, efektif, dan akuntabel:`}
            </p>

            <table className="w-full border-collapse border border-slate-800 text-[9.5px] font-sans">
              <thead>
                <tr className="bg-slate-100 print-avoid-break">
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-14">Kode SNP</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left w-28">Kode Rek.</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left">Uraian Komponen / Kegiatan</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-16">
                    {activeDoc.id === 'alokasi_komponen' ? 'Porsi' : 'Vol'}
                  </th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right w-28">Pagu (Rp)</th>
                  {showRealisasi && (
                    <>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-28">Realisasi (Rp)</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Sisa (Rp)</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center w-14">Serap</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rkasRows.map((row, idx) => {
                  const rowPct = row.pagu > 0 ? Math.round((row.real / row.pagu) * 100) : 0;
                  return (
                    <tr key={row.kode} className={`print-avoid-break ${idx % 2 === 1 ? 'bg-slate-50/50' : ''}`}>
                      <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">{row.kode}</td>
                      <td className="border border-slate-800 px-2 py-1.5 font-mono text-[9px]">{row.rek}</td>
                      <td className="border border-slate-800 px-2 py-1.5">{row.komponen}</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">
                        {activeDoc.id === 'alokasi_komponen' ? `${row.pct}%` : row.vol}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                        {row.pagu.toLocaleString('id-ID')}
                      </td>
                      {showRealisasi && (
                        <>
                          <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                            {row.real.toLocaleString('id-ID')}
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                            {(row.pagu - row.real).toLocaleString('id-ID')}
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums font-semibold">
                            {rowPct}%
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
                <tr className="bg-slate-100 font-bold print-avoid-break">
                  <td colSpan={4} className="border border-slate-800 px-2 py-1.5 text-right">
                    TOTAL ANGGARAN {showRealisasi ? '& REALISASI' : ''}
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                    {fmt(totalPagu)}
                  </td>
                  {showRealisasi && (
                    <>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums text-[#059669]">
                        {fmt(totalReal)}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                        {fmt(sisaTotal)}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center font-mono tabular-nums text-[#0F294A]">
                        {pctSerapan}%
                      </td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>

            <div className="print-avoid-break grid grid-cols-1 sm:grid-cols-3 gap-2 border border-slate-800 bg-slate-50 p-2 text-[9.5px]">
              <div>
                <p className="text-slate-500">Total Pagu BOSP</p>
                <p className="font-mono font-bold tabular-nums text-slate-900">{fmt(totalPagu)}</p>
              </div>
              <div>
                <p className="text-slate-500">{showRealisasi ? 'Total Realisasi Belanja' : 'Rata-rata Alokasi / Siswa'}</p>
                <p className="font-mono font-bold tabular-nums text-[#059669]">
                  {showRealisasi ? `${fmt(totalReal)} (${pctSerapan}%)` : fmt(jumlahSiswa > 0 ? totalPagu / jumlahSiswa : 0)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{showRealisasi ? 'Sisa Saldo Anggaran' : 'Status Validasi'}</p>
                <p className="font-mono font-bold tabular-nums text-[#0F294A]">
                  {showRealisasi ? fmt(sisaTotal) : 'Siap Disahkan / Audit'}
                </p>
              </div>
            </div>

            <p className="text-[10px] italic text-slate-700 bg-slate-50 border border-slate-300 px-2.5 py-1.5">
              Terbilang: <strong>{terbilangRupiah(showRealisasi ? totalReal : totalPagu)}</strong>
            </p>

            {formValues.uraianUtama?.trim() && (
              <p className="text-[10px] text-slate-700 font-serif leading-relaxed">
                <strong>Catatan Prioritas Program:</strong> {formValues.uraianUtama}
              </p>
            )}

            <p className="text-[10px] font-serif leading-relaxed text-justify text-slate-700">
              Demikian dokumen ini disusun dengan sebenarnya untuk dipergunakan sebagai dasar pelaksanaan anggaran, pelaporan kepada Dinas Pendidikan, serta bahan pemeriksaan/audit yang sah.
            </p>

            {renderSignatures(
              {
                label: 'Menyetujui,',
                role: 'Ketua Komite Sekolah,',
                name: blankOr(workspace.profile.namaKomiteSekolah, 'Nama Ketua Komite Sekolah'),
                sub: 'Tim Pemeriksa / Komite',
              },
              [
                'Kepala Dinas Pendidikan / Kemenag Kabupaten/Kota (u.p. Tim Manajemen BOS)',
                'Pengawas Sekolah / Pembina Wilayah',
                'Arsip Keuangan Sekolah (SIAP BOS)',
              ]
            )}
          </div>
        );
      }

      case 'bku':
      case 'buku_pembantu': {
        const lastSaldo = bkuRows[bkuRows.length - 1]?.saldo ?? 0;
        const totDebet = bkuRows.reduce((s, r) => s + r.debet, 0);
        const totKredit = bkuRows.reduce((s, r) => s + r.kredit, 0);
        const jenisBuku = valStr('jenisBuku', 'Semua (Kas, Bank & Pajak)');
        const kasTunaiRows = [
          { tgl: '02 Des 2026', bukti: 'BKM-T01', uraian: 'Tarik Tunai dari Rekening Bank BOS', debet: 4800000, kredit: 0 },
          { tgl: '19 Des 2026', bukti: 'BKK-014', uraian: 'Pembayaran Belanja ATK, HVS & Tinta Printer', debet: 0, kredit: 3330000 },
          { tgl: '23 Des 2026', bukti: 'BKK-015', uraian: 'Belanja Konsumsi Rapat Dewan Guru / Komite', debet: 0, kredit: 450000 },
        ];
        const bankRows = [
          { tgl: '02 Des 2026', bukti: 'BKM-001', uraian: 'Saldo Awal Rekening Giro/Tabungan Bank BOS', debet: num('saldoAwal', 12500000), kredit: 0 },
          { tgl: '02 Des 2026', bukti: 'BKK-T01', uraian: 'Penarikan Tunai Operasional ke Kas Bendahara', debet: 0, kredit: 4800000 },
          { tgl: '05 Des 2026', bukti: 'BKK-011', uraian: 'Transfer Pembayaran Buku Teks Perpustakaan', debet: 0, kredit: 4850000 },
          { tgl: '12 Des 2026', bukti: 'BKK-012', uraian: 'Auto-debet Tagihan Listrik & Internet Sekolah', debet: 0, kredit: 1250000 },
        ];
        const showTunai = activeDoc.id === 'buku_pembantu' && (jenisBuku.includes('Semua') || jenisBuku.includes('Tunai'));
        const showBank = activeDoc.id === 'buku_pembantu' && (jenisBuku.includes('Semua') || jenisBuku.includes('Bank'));
        const showPajak = activeDoc.id === 'buku_pembantu' && (jenisBuku.includes('Semua') || jenisBuku.includes('Pajak'));
        const renderMiniLedger = (
          title: string,
          rows: Array<{ tgl: string; bukti: string; uraian: string; debet: number; kredit: number }>
        ) => {
          let running = 0;
          const computed = rows.map((r) => {
            running += r.debet - r.kredit;
            return { ...r, saldo: running };
          });
          const dSum = rows.reduce((s, r) => s + r.debet, 0);
          const kSum = rows.reduce((s, r) => s + r.kredit, 0);
          return (
            <div className="print-avoid-break space-y-1">
              <p className="text-[10px] font-bold text-[#0F294A] uppercase tracking-wide">{title}</p>
              <table className="w-full border-collapse border border-slate-800 text-[9.5px] font-sans">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-800 px-2 py-1 text-left w-24">Tanggal</th>
                    <th className="border border-slate-800 px-2 py-1 text-center w-20">No. Bukti</th>
                    <th className="border border-slate-800 px-2 py-1 text-left">Uraian Transaksi</th>
                    <th className="border border-slate-800 px-2 py-1 text-right w-24">Debet (Rp)</th>
                    <th className="border border-slate-800 px-2 py-1 text-right w-24">Kredit (Rp)</th>
                    <th className="border border-slate-800 px-2 py-1 text-right w-24">Saldo (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {computed.map((r, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-800 px-2 py-1">{r.tgl}</td>
                      <td className="border border-slate-800 px-2 py-1 text-center font-mono">{r.bukti}</td>
                      <td className="border border-slate-800 px-2 py-1">{r.uraian}</td>
                      <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                        {r.debet ? r.debet.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                        {r.kredit ? r.kredit.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums font-semibold">
                        {r.saldo.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={3} className="border border-slate-800 px-2 py-1 text-right">JUMLAH / SALDO</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">{dSum.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">{kSum.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums text-[#059669]">{fmt(running)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          );
        };

        return (
          <div className="space-y-3 font-sans text-[10.5px]">
            <div className="text-center space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.id === 'bku'
                  ? 'BUKU KAS UMUM (BKU) DANA BOS/BOSP'
                  : `BUKU PEMBANTU KAS, BANK & PAJAK`}
              </h3>
              <p className="text-[10px] text-slate-600">
                Periode: <strong>{valStr('bulanLabel', valStr('tahap', 'Tahap 2'))}</strong> · Tahun Anggaran {valStr('tahunAnggaran', '2026')}
              </p>
            </div>

            {renderMetaGrid([
              ['Satuan Pendidikan', identity.namaSekolah],
              ['NPSN', identity.npsn],
              ['Periode / Tahap', valStr('bulanLabel', valStr('tahap', 'Tahap 2'))],
              ['Rekening Bank', formValues.namaBank?.trim() || 'Rekening Resmi BOSP Sekolah'],
            ])}

            {activeDoc.id === 'bku' ? (
              <>
                <table className="w-full border-collapse border border-slate-800 text-[9.5px]">
                  <thead>
                    <tr className="bg-slate-100 print-avoid-break">
                      <th className="border border-slate-800 px-2 py-1.5 text-left w-24">Tanggal</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center w-20">No. Bukti</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center w-20">Kode</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Uraian Transaksi</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Debet (Rp)</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Kredit (Rp)</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Saldo (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bkuRows.map((r, i) => (
                      <tr key={i} className={`print-avoid-break ${i % 2 === 1 ? 'bg-slate-50/50' : ''}`}>
                        <td className="border border-slate-800 px-2 py-1">{r.tgl}</td>
                        <td className="border border-slate-800 px-2 py-1 text-center font-mono">{r.bukti}</td>
                        <td className="border border-slate-800 px-2 py-1 text-center font-mono text-[9px]">{r.kode}</td>
                        <td className="border border-slate-800 px-2 py-1">{r.uraian}</td>
                        <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                          {r.debet ? r.debet.toLocaleString('id-ID') : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                          {r.kredit ? r.kredit.toLocaleString('id-ID') : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums font-semibold">
                          {r.saldo.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold print-avoid-break">
                      <td colSpan={4} className="border border-slate-800 px-2 py-1.5 text-right">
                        JUMLAH / SALDO AKHIR
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                        {totDebet.toLocaleString('id-ID')}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">
                        {totKredit.toLocaleString('id-ID')}
                      </td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums text-[#059669]">
                        {fmt(lastSaldo)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="print-avoid-break grid grid-cols-3 gap-2 border border-slate-800 bg-slate-50 p-2 text-[9.5px]">
                  <div>
                    <p className="text-slate-500">Total Penerimaan (Debet)</p>
                    <p className="font-mono font-bold tabular-nums">{fmt(totDebet)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Total Pengeluaran (Kredit)</p>
                    <p className="font-mono font-bold tabular-nums">{fmt(totKredit)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Saldo Kas Akhir Buku</p>
                    <p className="font-mono font-bold tabular-nums text-[#059669]">{fmt(lastSaldo)}</p>
                  </div>
                </div>

                <p className="text-[10px] font-serif leading-relaxed text-justify text-slate-800">
                  Pada hari ini tanggal <strong>{dateLabel}</strong>, Buku Kas Umum (BKU) {identity.namaSekolah} ditutup dengan keadaan saldo akhir buku sebesar <strong className="font-mono">{fmt(lastSaldo)}</strong> (<em>{terbilangRupiah(lastSaldo)}</em>). Seluruh bukti penerimaan dan pengeluaran telah dicatat secara kronologis dan disimpan sebagai arsip SPJ resmi.
                </p>
              </>
            ) : (
              <div className="space-y-3">
                {showTunai && renderMiniLedger('I. Buku Pembantu Kas Tunai', kasTunaiRows)}
                {showBank && renderMiniLedger('II. Buku Pembantu Bank (Rekening Giro/Tabungan BOSP)', bankRows)}
                {showPajak &&
                  renderMiniLedger(
                    'III. Buku Pembantu Pajak (PPN / PPh 21 / PPh 22 / PPh 23)',
                    pajakRows.flatMap((p) => [
                      { tgl: p.tgl, bukti: `${p.bukti}/PJK`, uraian: `Pungut ${p.jenis} — ${p.rekanan}`, debet: p.pungut, kredit: 0 },
                      { tgl: p.tgl, bukti: p.ntpn, uraian: `Setor ${p.jenis} ke Kas Negara (NTPN)`, debet: 0, kredit: p.setor },
                    ])
                  )}
                <p className="text-[10px] font-serif leading-relaxed text-justify text-slate-700">
                  Ketiga buku pembantu di atas merupakan rincian rekonsiliasi dari Buku Kas Umum (BKU) dan telah dicocokkan dengan fisik kas brankas, rekening koran bank, serta bukti setor pajak negara (NTPN).
                </p>
              </div>
            )}

            {renderSignatures(undefined, [
              'Kepala Sekolah sebagai Arsip Pengawasan Internal',
              'Berkas Laporan Pertanggungjawaban (LPJ) Dana BOS/BOSP',
            ])}
          </div>
        );
      }

      case 'kuitansi': {
        const bruto = num('nominalBruto', 3330000);
        return (
          <div className="space-y-3 text-[11px] font-sans">
            <div className="flex items-start justify-between border-b border-slate-300 pb-2">
              <div>
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">KUITANSI / BUKTI PEMBAYARAN</h3>
                <p className="text-[10px] text-slate-600">
                  No. Bukti: <strong className="font-mono">{valStr('nomorBukti', 'BKU-2026-014')}</strong> · TA {valStr('tahunAnggaran', '2026')} ({valStr('tahap', 'Tahap 2')})
                </p>
              </div>
              <div className="text-right text-[10px]">
                <p className="text-slate-500">Kode Rekening</p>
                <p className="font-mono font-bold">{valStr('kodeRekening', '5.1.02.01.01.0024')}</p>
              </div>
            </div>
            <table className="w-full leading-relaxed">
              <tbody>
                <tr className="print-avoid-break">
                  <td className="w-40 py-1 font-semibold">Sudah terima dari</td>
                  <td className="w-3">:</td>
                  <td>Bendahara Dana BOS/BOSP {identity.namaSekolah}</td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="py-1 font-semibold">Uang sejumlah</td>
                  <td>:</td>
                  <td className="italic font-semibold bg-slate-50 px-2 border border-slate-300">
                    {terbilangRupiah(bruto)}
                  </td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="py-1 font-semibold align-top">Untuk pembayaran</td>
                  <td className="align-top">:</td>
                  <td>{valStr('uraianTransaksi', 'Pengadaan perlengkapan pembelajaran dan operasional sekolah.')}</td>
                </tr>
              </tbody>
            </table>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-slate-800 bg-slate-50 p-2.5 text-[10.5px] print-avoid-break">
              <div>
                <p className="text-slate-500 text-[9.5px]">Nominal Bruto</p>
                <p className="font-mono font-bold tabular-nums">{fmt(kuitansiTax.nominalBruto)}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[9.5px]">PPN 11%</p>
                <p className="font-mono font-bold tabular-nums">{fmt(kuitansiTax.nominalPpn)}</p>
              </div>
              <div>
                <p className="text-slate-500 text-[9.5px]">PPh (21/22/23)</p>
                <p className="font-mono font-bold tabular-nums">
                  {fmt(kuitansiTax.nominalPph21 + kuitansiTax.nominalPph22 + kuitansiTax.nominalPph23)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 text-[9.5px]">Diterima Bersih</p>
                <p className="font-mono font-bold tabular-nums text-[#059669]">
                  {fmt(kuitansiTax.nominalNetto)}
                </p>
              </div>
            </div>
            {renderSignatures({ role: 'Penerima / Rekanan,', name: valStr('rekanan', 'CV Mitra Aksara') })}
          </div>
        );
      }

      case 'bapk':
      case 'register_penutupan_kas': {
        const sTunai = num('saldoTunai', 1450000);
        const sBank = num('saldoBank', 8650000);
        const sBuku = num('saldoBuku', 10100000);
        const totalFisik = sTunai + sBank;
        const selisih = totalFisik - sBuku;
        const pecahanRows = [
          { nominal: 100000, lembar: Math.floor(sTunai / 100000) },
          { nominal: 50000, lembar: Math.floor((sTunai % 100000) / 50000) },
          { nominal: 20000, lembar: Math.floor((sTunai % 50000) / 20000) },
          { nominal: 10000, lembar: Math.floor((sTunai % 20000) / 10000) },
          { nominal: 5000, lembar: Math.floor((sTunai % 10000) / 5000) },
        ];
        const sisaLogam = sTunai % 5000;
        return (
          <div className="space-y-3 text-[10.5px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.id === 'bapk'
                  ? 'BERITA ACARA PEMERIKSAAN KAS (BAPK)'
                  : 'REGISTER PENUTUPAN KAS BULANAN / TAHUNAN'}
              </h3>
              <p className="text-[10px] text-slate-600">
                {activeDoc.id === 'bapk'
                  ? `Nomor: ${valStr('nomorDokumen', '900/012/BAPK/XII/2026')}`
                  : `Periode Penutupan: ${valStr('bulanLabel', 'Desember 2026')}`}{' '}
                · Tahun Anggaran {valStr('tahunAnggaran', '2026')}
              </p>
            </div>

            {renderMetaGrid([
              ['Satuan Pendidikan', identity.namaSekolah],
              ['NPSN', identity.npsn],
              ['Tanggal Pemeriksaan', dateLabel],
              ['Status Selisih', selisih === 0 ? 'NIHIL / SESUAI' : `Selisih ${fmt(selisih)}`],
            ])}

            <p className="text-justify">
              Pada hari ini tanggal <strong>{dateLabel}</strong>, bertempat di <strong>{identity.namaSekolah}</strong>, kami yang bertanda tangan di bawah ini selaku Kepala Sekolah bersama Bendahara Dana BOS/BOSP dan disaksikan Ketua Komite Sekolah telah melaksanakan pemeriksaan fisik uang tunai di brankas, verifikasi saldo rekening koran bank, serta rekonsiliasi saldo Buku Kas Umum (BKU) dengan hasil sebagai berikut:
            </p>

            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
              <thead>
                <tr className="bg-slate-100 print-avoid-break">
                  <th className="border border-slate-800 px-2.5 py-1.5 text-left">I. Rekapitulasi Posisi Kas &amp; Saldo Buku</th>
                  <th className="border border-slate-800 px-2.5 py-1.5 text-right w-40">Jumlah (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">A. Saldo Uang Tunai Fisik di Brankas Bendahara</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(sTunai)}</td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">B. Saldo Rekening Giro/Tabungan Bank BOSP</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(sBank)}</td>
                </tr>
                <tr className="bg-slate-50 font-bold print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">Total Saldo Kas &amp; Bank (A + B)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(totalFisik)}</td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">C. Saldo Menurut Buku Kas Umum (BKU)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(sBuku)}</td>
                </tr>
                <tr className="bg-emerald-50 font-bold print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">Selisih Kas (A + B − C)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums text-[#059669]">
                    {fmt(selisih)} {selisih === 0 ? '(NIHIL / SESUAI)' : ''}
                  </td>
                </tr>
              </tbody>
            </table>

            <table className="w-full border-collapse border border-slate-800 text-[9.5px] font-sans print-avoid-break">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-800 px-2 py-1 text-left" colSpan={3}>
                    II. Rincian Pecahan Uang Tunai Fisik (Total {fmt(sTunai)})
                  </th>
                </tr>
                <tr className="bg-slate-50">
                  <th className="border border-slate-800 px-2 py-1 text-left">Pecahan Uang</th>
                  <th className="border border-slate-800 px-2 py-1 text-center w-24">Banyaknya</th>
                  <th className="border border-slate-800 px-2 py-1 text-right w-36">Jumlah (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {pecahanRows.map((p) => (
                  <tr key={p.nominal}>
                    <td className="border border-slate-800 px-2 py-1">Uang Kertas {fmt(p.nominal)}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">{p.lembar} lbr</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                      {(p.nominal * p.lembar).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
                {sisaLogam > 0 && (
                  <tr>
                    <td className="border border-slate-800 px-2 py-1">Uang Kertas Kecil / Logam</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">1 pkt</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                      {sisaLogam.toLocaleString('id-ID')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <p className="text-[10px] font-sans italic bg-slate-50 border border-slate-300 px-2.5 py-1.5">
              Terbilang Saldo Kas &amp; Bank: <strong>{terbilangRupiah(totalFisik)}</strong>
            </p>

            <p className="text-justify">
              Demikian {activeDoc.id === 'bapk' ? 'Berita Acara Pemeriksaan Kas' : 'Register Penutupan Kas'} ini dibuat dengan sesungguhnya dalam keadaan sadar dan tanpa paksaan untuk dapat dipergunakan sebagai bukti sah pertanggungjawaban keuangan Dana BOS/BOSP.
            </p>

            {renderSignatures(
              {
                label: 'Turut Memeriksa,',
                role: 'Pemeriksa Kas / Komite Sekolah,',
                name: blankOr(workspace.profile.namaKomiteSekolah, 'Nama Ketua Komite Sekolah'),
                sub: 'Saksi Pemeriksaan Kas',
              },
              [
                'Kepala Dinas Pendidikan / Kemenag Kabupaten/Kota (u.p. Tim Manajemen BOS)',
                'Arsip Pemeriksaan Inspektorat & Bendahara Sekolah',
              ]
            )}
          </div>
        );
      }

      case 'bast': {
        const nilai = num('nominalBruto', 3330000);
        return (
          <div className="space-y-3 text-[10.5px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                BERITA ACARA SERAH TERIMA BARANG / JASA (BAST)
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <strong className="font-mono">{valStr('nomorDokumen', '027/014/BAST/XII/2026')}</strong> · TA {valStr('tahunAnggaran', '2026')} ({valStr('tahap', 'Tahap 2')})
              </p>
            </div>

            {renderMetaGrid([
              ['Satuan Pendidikan', identity.namaSekolah],
              ['NPSN', identity.npsn],
              ['Tanggal Serah Terima', dateLabel],
              ['Nilai Pengadaan', fmt(nilai)],
            ])}

            <p className="text-justify">
              Pada hari ini tanggal <strong>{dateLabel}</strong>, bertempat di <strong>{identity.namaSekolah}</strong>, kami yang bertanda tangan di bawah ini:
            </p>

            <table className="w-full border-collapse border border-slate-300 text-[10px] font-sans leading-relaxed print-avoid-break">
              <tbody>
                <tr className="bg-slate-50">
                  <td className="border border-slate-300 px-2.5 py-1.5 w-44 font-bold text-[#0F294A]">PIHAK PERTAMA (Penyedia)</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    <strong>{valStr('pemilikRekanan', 'H. Hendra Wijaya')}</strong> — Direktur/Pemilik <strong>{valStr('rekanan', 'CV Mitra Aksara')}</strong>, bertindak untuk dan atas nama penyedia barang/jasa.
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-[#0F294A]">PIHAK KEDUA (Sekolah)</td>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    <strong>{identity.namaKepsek}</strong> (NIP. <span className="font-mono">{identity.nipKepsek}</span>) — Kepala Sekolah <strong>{identity.namaSekolah}</strong>, bertindak untuk dan atas nama satuan pendidikan.
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="space-y-2">
              <p className="text-justify">
                <strong>Pasal 1 (Objek Serah Terima):</strong> PIHAK PERTAMA telah menyerahkan kepada PIHAK KEDUA dalam keadaan baru, lengkap, baik, dan sesuai spesifikasi pesanan seluruh barang/jasa sebagaimana tercantum di bawah ini:
              </p>
              <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans print-avoid-break">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-800 px-2 py-1 text-center w-8">No</th>
                    <th className="border border-slate-800 px-2 py-1 text-left">Uraian Barang / Jasa</th>
                    <th className="border border-slate-800 px-2 py-1 text-center w-24">Kondisi</th>
                    <th className="border border-slate-800 px-2 py-1 text-right w-32">Nilai (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">1</td>
                    <td className="border border-slate-800 px-2 py-1.5">
                      {valStr('uraianTransaksi', 'Pengadaan perlengkapan pembelajaran dan ATK sekolah.')}
                    </td>
                    <td className="border border-slate-800 px-2 py-1.5 text-center font-semibold text-[#059669]">Baik / Lengkap</td>
                    <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums font-bold">{fmt(nilai)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[10px] font-sans italic bg-slate-50 border border-slate-300 px-2.5 py-1.5">
                Terbilang: <strong>{terbilangRupiah(nilai)}</strong>
              </p>
              <p className="text-justify">
                <strong>Pasal 2 (Pembayaran &amp; Pencatatan Aset):</strong> PIHAK KEDUA menerima hasil pengadaan tersebut untuk dicatat pada administrasi inventaris/barang milik sekolah dan dibayarkan sesuai bukti kuitansi sah Dana BOS/BOSP Tahun Anggaran {valStr('tahunAnggaran', '2026')}.
              </p>
            </div>

            <p className="text-justify">
              Demikian Berita Acara Serah Terima (BAST) ini dibuat dalam rangkap secukupnya untuk dipergunakan sebagaimana mestinya serta sebagai kelengkapan dokumen SPJ siap audit.
            </p>

            {renderSignatures({
              label: 'Yang Menyerahkan,',
              role: 'PIHAK PERTAMA (Penyedia),',
              name: valStr('pemilikRekanan', 'H. Hendra Wijaya'),
              sub: valStr('rekanan', 'CV Mitra Aksara'),
            })}
          </div>
        );
      }

      case 'sptjm': {
        const jmlDana = num('jumlahDana', 63000000);
        const sisa = num('saldoSisa', 10100000);
        const digunakan = Math.max(0, jmlDana - sisa);
        return (
          <div className="space-y-3 text-[10.5px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <strong className="font-mono">{valStr('nomorDokumen', '900/020/SPTJM/XII/2026')}</strong> · TA {valStr('tahunAnggaran', '2026')}
              </p>
            </div>

            <p>Yang bertanda tangan di bawah ini:</p>
            <table className="w-full text-[10.5px] font-sans border border-slate-300 bg-slate-50/70 print-avoid-break">
              <tbody>
                <tr><td className="w-40 font-semibold px-3 py-1">Nama Lengkap</td><td className="w-3">:</td><td className="font-bold">{identity.namaKepsek}</td></tr>
                <tr><td className="font-semibold px-3 py-1">NIP</td><td>:</td><td className="font-mono">{identity.nipKepsek}</td></tr>
                <tr><td className="font-semibold px-3 py-1">Jabatan</td><td>:</td><td>{valStr('jabatanKepsek', 'Kepala Sekolah')} {identity.namaSekolah}</td></tr>
                <tr><td className="font-semibold px-3 py-1">NPSN / Satuan Pendidikan</td><td>:</td><td className="font-mono">{identity.npsn} — {identity.namaSekolah}</td></tr>
              </tbody>
            </table>

            <p className="text-justify">
              Dengan ini menyatakan secara sadar dan bertanggung jawab penuh secara formal maupun material atas kebenaran pengelolaan Dana BOS/BOSP <strong>{valStr('tahap', 'Tahap 2')}</strong> Tahun Anggaran <strong>{valStr('tahunAnggaran', '2026')}</strong> dengan rincian sebagai berikut:
            </p>

            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans print-avoid-break">
              <tbody>
                <tr>
                  <td className="border border-slate-800 px-2.5 py-1.5">1. Total Dana BOS/BOSP Diterima ({valStr('tahap', 'Tahap 2')})</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums w-40 font-bold">{fmt(jmlDana)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-800 px-2.5 py-1.5">2. Total Penggunaan / Realisasi Belanja Sah</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(digunakan)}</td>
                </tr>
                <tr className="bg-emerald-50 font-bold">
                  <td className="border border-slate-800 px-2.5 py-1.5">3. Sisa Saldo Akhir Periode (Tunai &amp; Bank)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums text-[#059669]">{fmt(sisa)}</td>
                </tr>
              </tbody>
            </table>

            <ol className="list-decimal list-outside pl-5 space-y-1 text-justify">
              <li>Seluruh dana telah digunakan sesuai RKAS serta Petunjuk Teknis Pengelolaan Dana BOSP yang berlaku dan tidak digunakan untuk kepentingan pribadi maupun di luar ketentuan.</li>
              <li>Seluruh bukti pengeluaran (Kuitansi, Nota/Faktur, SPK, BAST, Daftar Hadir/Honor, dan dokumentasi kegiatan) tersimpan lengkap dan tertib di sekolah untuk siap diperiksa sewaktu-waktu.</li>
              <li>Seluruh kewajiban perpajakan (PPN, PPh 21, PPh 22, dan PPh 23) telah dipungut dan disetorkan ke Kas Negara sesuai ketentuan perpajakan yang berlaku.</li>
              <li>Apabila di kemudian hari ditemukan ketidaksesuaian atau kelebihan pembayaran, saya bersedia mempertanggungjawabkan dan menindaklanjuti sesuai peraturan perundang-undangan.</li>
            </ol>

            <div className="print-avoid-break break-inside-avoid pt-3 space-y-2">
              <div className="flex justify-end font-sans text-[10px]">
                <div className="w-64 text-left space-y-1">
                  <p>{cityLabel}, {dateLabel}</p>
                  <p className="font-semibold">Yang membuat pernyataan,</p>
                  <div className="my-2 inline-block border border-dashed border-slate-500 px-3 py-2 text-[9px] text-slate-500">
                    Meterai Rp 10.000
                  </div>
                  <p className="font-bold underline">{identity.namaKepsek}</p>
                  <p className="font-mono text-[9.5px]">NIP. {identity.nipKepsek}</p>
                </div>
              </div>
              {renderTembusan([
                'Kepala Dinas Pendidikan / Kemenag Kabupaten/Kota (u.p. Tim Manajemen BOS)',
                'Inspektorat Daerah sebagai dokumen pendukung audit',
                'Arsip Keuangan Sekolah',
              ])}
            </div>
          </div>
        );
      }

      case 'rekap_pajak': {
        const totPungut = pajakRows.reduce((s, r) => s + r.pungut, 0);
        const totSetor = pajakRows.reduce((s, r) => s + r.setor, 0);
        const sisaPajak = totPungut - totSetor;
        const totPpn = pajakRows.filter((p) => p.jenis.includes('PPN')).reduce((s, r) => s + r.setor, 0);
        const totPph = pajakRows.filter((p) => !p.jenis.includes('PPN')).reduce((s, r) => s + r.setor, 0);
        return (
          <div className="space-y-3 text-[10.5px] font-sans">
            <div className="text-center space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                REKAPITULASI PEMUNGUTAN &amp; PENYETORAN PAJAK DANA BOS
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <strong className="font-mono">{valStr('nomorDokumen', '900/027/PAJAK/XII/2026')}</strong> · {valStr('tahap', 'Tahap 2')} TA {valStr('tahunAnggaran', '2026')}
              </p>
            </div>

            {renderMetaGrid([
              ['Satuan Pendidikan', identity.namaSekolah],
              ['NPSN', identity.npsn],
              ['Periode', valStr('tahap', 'Tahap 2')],
              ['Status Setor', sisaPajak === 0 ? 'LUNAS / 100% DISETOR' : `Sisa ${fmt(sisaPajak)}`],
            ])}

            <p className="font-serif text-justify leading-relaxed text-slate-800">
              Berikut disampaikan rekapitulasi pemungutan dan penyetoran kewajiban perpajakan (PPN, PPh Pasal 21, PPh Pasal 22, dan PPh Pasal 23) atas belanja Dana BOS/BOSP pada <strong>{identity.namaSekolah}</strong> lengkap dengan Nomor Transaksi Penerimaan Negara (NTPN) sebagai bukti setor sah ke Kas Negara:
            </p>

            <table className="w-full border-collapse border border-slate-800 text-[9.5px]">
              <thead>
                <tr className="bg-slate-100 print-avoid-break">
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-8">No</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left w-24">Tanggal</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-20">No. Bukti</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left w-28">Jenis Pajak</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left">Rekanan / Penerima</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-28">NTPN</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Dipungut</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Disetor</th>
                </tr>
              </thead>
              <tbody>
                {pajakRows.map((p, idx) => (
                  <tr key={p.no} className={`print-avoid-break ${idx % 2 === 1 ? 'bg-slate-50/50' : ''}`}>
                    <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">{p.no}</td>
                    <td className="border border-slate-800 px-2 py-1.5">{p.tgl}</td>
                    <td className="border border-slate-800 px-2 py-1.5 text-center font-mono">{p.bukti}</td>
                    <td className="border border-slate-800 px-2 py-1.5 font-semibold">{p.jenis}</td>
                    <td className="border border-slate-800 px-2 py-1.5">{p.rekanan}</td>
                    <td className="border border-slate-800 px-2 py-1.5 text-center font-mono text-[9px]">{p.ntpn}</td>
                    <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">{p.pungut.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">{p.setor.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold print-avoid-break">
                  <td colSpan={6} className="border border-slate-800 px-2 py-1.5 text-right">
                    TOTAL PAJAK (SISA BELUM DISETOR: {formatRupiah(sisaPajak)})
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">{fmt(totPungut)}</td>
                  <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums text-[#059669]">{fmt(totSetor)}</td>
                </tr>
              </tbody>
            </table>

            <div className="print-avoid-break grid grid-cols-2 sm:grid-cols-4 gap-2 border border-slate-800 bg-slate-50 p-2 text-[9.5px]">
              <div>
                <p className="text-slate-500">Total PPN Disetor</p>
                <p className="font-mono font-bold tabular-nums">{fmt(totPpn)}</p>
              </div>
              <div>
                <p className="text-slate-500">Total PPh Disetor</p>
                <p className="font-mono font-bold tabular-nums">{fmt(totPph)}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Keseluruhan</p>
                <p className="font-mono font-bold tabular-nums text-[#059669]">{fmt(totSetor)}</p>
              </div>
              <div>
                <p className="text-slate-500">Sisa Hutang Pajak</p>
                <p className="font-mono font-bold tabular-nums">{fmt(sisaPajak)}</p>
              </div>
            </div>

            <p className="text-[10px] font-sans italic bg-slate-50 border border-slate-300 px-2.5 py-1.5">
              Terbilang Total Pajak Disetor: <strong>{terbilangRupiah(totSetor)}</strong>
            </p>

            {renderSignatures(undefined, [
              'Kantor Pelayanan Pajak (KPP) Pratama setempat (jika diminta)',
              'Tim Manajemen BOS Dinas Pendidikan / Kemenag',
              'Arsip Bendahara Sekolah (Bukti Billing & NTPN terlampir)',
            ])}
          </div>
        );
      }
    }
  };

  if (view === 'katalog') {
    return (
      <div className="space-y-5">
        <ThreeStepWorkflowBar
          currentStep={1}
          step1Label="Pilih Dokumen BOS"
          step2Label="Isi Data / Hitung Pajak"
          step3Label="Cetak / Unduh SPJ"
        />

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari dokumen SIAP BOS (mis. RKAS, BKU, Kuitansi, BAPK, SPTJM...)"
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F294A]/20"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onOpenTaxCalculator && (
                <button
                  type="button"
                  onClick={onOpenTaxCalculator}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Kalkulator Pajak BOS</span>
                </button>
              )}
              <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  Identitas Sekolah, NPSN, Kepala Sekolah &amp; Bendahara terkunci otomatis
                  {isAdminMode ? ' (Mode Admin Aktif — Dapat Diedit)' : ''}.
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === 'ALL'
                  ? 'bg-[#0F294A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua Dokumen ({SIAPBOS_CATALOG_DOCS.length})
            </button>
            {SIAPBOS_CATEGORIES.map((cat) => {
              const count = SIAPBOS_CATALOG_DOCS.filter((d) => d.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-[#0F294A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.shortTitle} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {groupedCatalog.map(({ category, items }) => (
          <section key={category.id} className="space-y-3">
            <div className="border-b border-slate-200 pb-2 flex flex-col sm:flex-row sm:items-end justify-between gap-1">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0F294A]">{category.title}</h3>
                <p className="text-xs text-slate-600">{category.description}</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {items.length} dokumen tersedia
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {items.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#0F294A]/50 hover:shadow-sm transition-all"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${category.accentBg} ${category.accentText} ${category.accentBorder}`}
                      >
                        {doc.badgeCode}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500 capitalize">
                        Default {doc.defaultOrientation}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">{doc.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{doc.shortDesc}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openDocument(doc, 'sample')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat Pratinjau / Contoh Hasil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDocument(doc, 'blank')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Buat →</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  // ==================== BUILDER & LIVE OFFICIAL PREVIEW ====================
  const sheetPad = marginMode === 'narrow' ? 'p-4 sm:p-5' : 'p-6 sm:p-9';

  return (
    <div className="space-y-4">
      <ThreeStepWorkflowBar
        currentStep={2}
        step1Label="Pilih Dokumen BOS"
        step2Label="Isi Data / Hitung Pajak"
        step3Label="Cetak / Unduh SPJ"
        onStepClick={(step) => {
          if (step === 1) setView('katalog');
        }}
      />

      <div className="no-print bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setView('katalog')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Katalog SIAP BOS</span>
          </button>
          <div>
            <p className="text-xs font-bold text-[#0F294A]">{activeDoc.title}</p>
            <p className="text-[11px] text-slate-500">
              Pratinjau resmi Rupiah sejajar &amp; anti-terpotong saat dicetak.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenTaxCalculator && (
            <button
              type="button"
              onClick={onOpenTaxCalculator}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Hitung Pajak Otomatis</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setFormValues({ ...activeDoc.sampleValues })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Isi Contoh Simulasi</span>
          </button>
          <button
            type="button"
            onClick={() => setFormValues({})}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Kosongkan</span>
          </button>
        </div>
      </div>

      {/* Mobile pane toggle */}
      <div className="no-print flex lg:hidden rounded-lg border border-slate-200 bg-white p-1 gap-1">
        <button
          type="button"
          onClick={() => setMobilePane('form')}
          className={`flex-1 py-2 text-xs font-semibold rounded-md ${
            mobilePane === 'form' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
          }`}
        >
          Isi Formulir BOS
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 py-2 text-xs font-semibold rounded-md ${
            mobilePane === 'preview' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
          }`}
        >
          Pratinjau Resmi ({paperSize})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: DYNAMIC FORM */}
        <div
          className={`no-print lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-4 ${
            mobilePane === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Locked Master Identity Block */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F294A]">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>Identitas Master {isAdminMode ? '(Admin Edit)' : '(Terkunci)'}</span>
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 text-[11px]">
              {(
                [
                  ['namaSekolah', 'Nama Sekolah / Madrasah'],
                  ['npsn', 'NPSN'],
                  ['namaKepsek', 'Nama Kepala Sekolah'],
                  ['nipKepsek', 'NIP Kepala Sekolah'],
                  ['namaBendahara', 'Nama Bendahara'],
                  ['nipBendahara', 'NIP Bendahara'],
                ] as const
              ).map(([key, lbl]) => (
                <div key={key}>
                  <label className="text-[10px] font-semibold text-slate-500">{lbl}</label>
                  <input
                    type="text"
                    readOnly={!isAdminMode}
                    value={identity[key]}
                    onChange={(e) =>
                      setAdminIdentity((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className={`w-full px-2.5 py-1 text-[11px] rounded border ${
                      isAdminMode
                        ? 'bg-white border-blue-300 text-slate-900'
                        : 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Fields */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
            <p className="col-span-2 text-xs font-bold text-[#0F294A] flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Rincian Data Dokumen</span>
            </p>
            {activeDoc.fields.map((field) => (
              <div
                key={field.key}
                className={field.colSpan === 2 ? 'col-span-2' : 'col-span-2 sm:col-span-1'}
              >
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {field.label}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    rows={2}
                    value={formValues[field.key] ?? ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                ) : field.type === 'select' ? (
                  <select
                    value={formValues[field.key] ?? field.options?.[0] ?? ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                    value={formValues[field.key] ?? ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: PENGATURAN PRINT + LIVE PREVIEW */}
        <div
          className={`lg:col-span-8 space-y-3 lg:sticky lg:top-20 ${
            mobilePane === 'form' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Pengaturan Print Bar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#0F294A]">Pengaturan Print:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onChangePaperSize('A4')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    paperSize === 'A4' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
                  }`}
                >
                  A4
                </button>
                <button
                  type="button"
                  onClick={() => onChangePaperSize('F4')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    paperSize === 'F4' ? 'bg-[#0F294A] text-white' : 'text-slate-700'
                  }`}
                >
                  F4 / Folio
                </button>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    orientation === 'portrait' ? 'bg-blue-700 text-white' : 'text-slate-700'
                  }`}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    orientation === 'landscape' ? 'bg-blue-700 text-white' : 'text-slate-700'
                  }`}
                >
                  Landscape
                </button>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMarginMode('normal')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    marginMode === 'normal' ? 'bg-emerald-700 text-white' : 'text-slate-700'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setMarginMode('narrow')}
                  className={`px-2 py-1 rounded-md font-semibold ${
                    marginMode === 'narrow' ? 'bg-emerald-700 text-white' : 'text-slate-700'
                  }`}
                >
                  Sempit (1.2 cm)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  printSchoolDocument(
                    sheetRef.current,
                    `SIAPBOS_${activeDoc.id}_${paperSize}`,
                    paperSize,
                    onNotice,
                    marginMode,
                    orientation
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F294A] text-white rounded-lg hover:bg-[#173B69]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 text-[#0F294A] rounded-lg hover:bg-amber-300 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingPdf ? 'Menyusun...' : 'Unduh PDF'}</span>
              </button>
            </div>
          </div>

          {/* Paper Preview Surface */}
          <div className="bg-slate-200/70 border border-slate-300 rounded-xl p-3 sm:p-5 overflow-x-auto">
            <div ref={sheetRef} className="print-container">
              <div
                className={`a4-sheet mx-auto bg-white border border-slate-300 shadow-md ${sheetPad} space-y-3 text-slate-900 ${
                  orientation === 'landscape' ? 'min-w-[780px] max-w-[1040px]' : 'max-w-[720px]'
                }`}
              >
                {renderKop()}
                {renderOfficialDocumentBody()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
