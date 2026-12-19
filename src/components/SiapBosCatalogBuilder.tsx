import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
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

interface SiapBosCatalogBuilderProps {
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  onChangePaperSize: (size: PaperSize) => void;
  isAdminMode: boolean;
  onNotice?: (msg: string | null) => void;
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

  const renderSignatures = (extraThird?: { label?: string; role: string; name: string; sub?: string }) => (
    <footer
      className={`print-avoid-break break-inside-avoid pt-4 grid gap-4 text-[10.5px] font-sans ${
        extraThird ? 'grid-cols-3 text-center' : 'grid-cols-2'
      }`}
    >
      <div>
        <p>{extraThird ? 'Mengetahui,' : 'Menyetujui / Mengetahui,'}</p>
        <p className="font-semibold">Kepala Sekolah,</p>
        <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
        <p className="font-bold underline">{identity.namaKepsek}</p>
        <p className="font-mono text-[9.5px]">NIP. {identity.nipKepsek}</p>
      </div>
      {extraThird && (
        <div>
          <p>{extraThird.label || 'Menyetujui / Memeriksa,'}</p>
          <p className="font-semibold">{extraThird.role}</p>
          <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
          <p className="font-bold underline">{extraThird.name}</p>
          {extraThird.sub && <p className="text-[9px] text-slate-600">{extraThird.sub}</p>}
        </div>
      )}
      <div className={extraThird ? '' : 'text-right'}>
        <p>
          {cityLabel}, {dateLabel}
        </p>
        <p className="font-semibold">Bendahara Dana BOS/BOSP,</p>
        <div className={marginMode === 'narrow' ? 'h-10' : 'h-14'} />
        <p className="font-bold underline">{identity.namaBendahara}</p>
        <p className="font-mono text-[9.5px]">NIP. {identity.nipBendahara}</p>
      </div>
    </footer>
  );

  const renderOfficialDocumentBody = () => {
    switch (activeDoc.id) {
      case 'rkas':
      case 'alokasi_komponen':
      case 'laporan_realisasi': {
        const showRealisasi = activeDoc.id === 'laporan_realisasi';
        const totalPagu = rkasRows.reduce((s, r) => s + r.pagu, 0);
        const totalReal = rkasRows.reduce((s, r) => s + r.real, 0);
        return (
          <div className="space-y-3">
            <div className="text-center space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.title}
              </h3>
              <p className="text-[10px] text-slate-600 font-sans">
                No. {valStr('nomorDokumen', '421.2/001/RKAS/2026')} · TA {valStr('tahunAnggaran', '2026')} ·{' '}
                {valStr('tahap', 'Tahap 1 & Tahap 2')}
              </p>
            </div>
            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
              <thead>
                <tr className="bg-slate-100 print-avoid-break">
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-14">Kode SNP</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left w-28">Kode Rek.</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-left">Uraian Komponen / Kegiatan</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-center w-16">{activeDoc.id === 'alokasi_komponen' ? 'Porsi' : 'Vol'}</th>
                  <th className="border border-slate-800 px-2 py-1.5 text-right w-28">Pagu (Rp)</th>
                  {showRealisasi && (
                    <>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-28">Realisasi (Rp)</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right w-24">Sisa (Rp)</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rkasRows.map((row) => (
                  <tr key={row.kode} className="print-avoid-break">
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">{row.kode}</td>
                    <td className="border border-slate-800 px-2 py-1 font-mono text-[9.5px]">{row.rek}</td>
                    <td className="border border-slate-800 px-2 py-1">{row.komponen}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">
                      {activeDoc.id === 'alokasi_komponen' ? `${row.pct}%` : row.vol}
                    </td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                      {row.pagu.toLocaleString('id-ID')}
                    </td>
                    {showRealisasi && (
                      <>
                        <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                          {row.real.toLocaleString('id-ID')}
                        </td>
                        <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">
                          {(row.pagu - row.real).toLocaleString('id-ID')}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold print-avoid-break">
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
                        {fmt(totalPagu - totalReal)}
                      </td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
            <p className="text-[10px] italic text-slate-700">
              Terbilang: {terbilangRupiah(showRealisasi ? totalReal : totalPagu)}
            </p>
            {formValues.uraianUtama?.trim() && (
              <p className="text-[10px] text-slate-700 font-sans">
                <strong>Catatan Prioritas:</strong> {formValues.uraianUtama}
              </p>
            )}
            {renderSignatures({
              label: 'Menyetujui,',
              role: 'Ketua Komite Sekolah,',
              name: blankOr(workspace.profile.namaKomiteSekolah, 'Nama Ketua Komite Sekolah'),
              sub: 'Tim Pemeriksa / Komite',
            })}
          </div>
        );
      }

      case 'bku':
      case 'buku_pembantu': {
        const lastSaldo = bkuRows[bkuRows.length - 1]?.saldo ?? 0;
        const totDebet = bkuRows.reduce((s, r) => s + r.debet, 0);
        const totKredit = bkuRows.reduce((s, r) => s + r.kredit, 0);
        return (
          <div className="space-y-3">
            <div className="text-center space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.id === 'bku'
                  ? 'BUKU KAS UMUM (BKU) DANA BOS/BOSP'
                  : valStr('jenisBuku', 'BUKU PEMBANTU KAS, BANK & PAJAK')}
              </h3>
              <p className="text-[10px] text-slate-600 font-sans">
                Periode: {valStr('bulanLabel', valStr('tahap', 'Tahap 2'))} · TA {valStr('tahunAnggaran', '2026')}
                {activeDoc.id === 'buku_pembantu' && formValues.namaBank ? ` · ${formValues.namaBank}` : ''}
              </p>
            </div>
            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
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
                  <tr key={i} className="print-avoid-break">
                    <td className="border border-slate-800 px-2 py-1">{r.tgl}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">{r.bukti}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono text-[9.5px]">{r.kode}</td>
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
                <tr className="bg-slate-50 font-bold print-avoid-break">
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
            {renderSignatures()}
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
        return (
          <div className="space-y-3 text-[11px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                {activeDoc.id === 'bapk' ? 'BERITA ACARA PEMERIKSAAN KAS (BAPK)' : 'REGISTER PENUTUPAN KAS'}
              </h3>
              <p className="text-[10px] text-slate-600">
                {activeDoc.id === 'bapk'
                  ? `Nomor: ${valStr('nomorDokumen', '900/012/BAPK/XII/2026')}`
                  : `Periode: ${valStr('bulanLabel', 'Desember 2026')}`}{' '}
                · TA {valStr('tahunAnggaran', '2026')}
              </p>
            </div>
            <p className="text-justify">
              Pada hari ini tanggal {dateLabel}, yang bertanda tangan di bawah ini Kepala Sekolah{' '}
              <strong>{identity.namaSekolah}</strong> bersama Bendahara Dana BOS/BOSP telah
              melakukan pemeriksaan kas secara fisik dan rekonsiliasi saldo buku dengan hasil:
            </p>
            <table className="w-full border-collapse border border-slate-800 text-[10.5px] font-sans">
              <tbody>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5 font-medium">A. Saldo Uang Tunai Fisik di Brankas</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums w-40">{fmt(sTunai)}</td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5 font-medium">B. Saldo Rekening Giro/Tabungan Bank BOS</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(sBank)}</td>
                </tr>
                <tr className="bg-slate-50 font-bold print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">Total Saldo Kas &amp; Bank (A + B)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(totalFisik)}</td>
                </tr>
                <tr className="print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5 font-medium">C. Saldo Menurut Buku Kas Umum (BKU)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums">{fmt(sBuku)}</td>
                </tr>
                <tr className="bg-emerald-50 font-bold print-avoid-break">
                  <td className="border border-slate-800 px-2.5 py-1.5">Selisih Kas (A + B - C)</td>
                  <td className="border border-slate-800 px-2.5 py-1.5 text-right font-mono tabular-nums text-[#059669]">
                    {fmt(selisih)} {selisih === 0 ? '(NIHIL / SESUAI)' : ''}
                  </td>
                </tr>
              </tbody>
            </table>
            {renderSignatures({
              label: 'Turut Memeriksa,',
              role: 'Pemeriksa Kas / Komite Sekolah,',
              name: blankOr(workspace.profile.namaKomiteSekolah, 'Nama Ketua Komite Sekolah'),
              sub: 'Saksi Pemeriksaan Kas',
            })}
          </div>
        );
      }

      case 'bast': {
        const nilai = num('nominalBruto', 3330000);
        return (
          <div className="space-y-3 text-[11px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                BERITA ACARA SERAH TERIMA BARANG / JASA (BAST)
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <span className="font-mono">{valStr('nomorDokumen', '027/014/BAST/XII/2026')}</span>
              </p>
            </div>
            <p className="text-justify">
              Pada tanggal <strong>{dateLabel}</strong>, kami yang bertanda tangan di bawah ini:
            </p>
            <table className="w-full text-[10.5px] font-sans leading-relaxed">
              <tbody>
                <tr>
                  <td className="w-40 font-semibold">PIHAK PERTAMA (Penyedia)</td>
                  <td className="w-3">:</td>
                  <td>{valStr('pemilikRekanan', 'H. Hendra Wijaya')} ({valStr('rekanan', 'CV Mitra Aksara')})</td>
                </tr>
                <tr>
                  <td className="font-semibold">PIHAK KEDUA (Sekolah)</td>
                  <td>:</td>
                  <td>{identity.namaKepsek} (NIP. {identity.nipKepsek}) — {identity.namaSekolah}</td>
                </tr>
              </tbody>
            </table>
            <p className="text-justify">
              PIHAK PERTAMA telah menyerahkan kepada PIHAK KEDUA dalam keadaan lengkap, baik, dan sesuai pesanan: <strong>{valStr('uraianTransaksi', 'Pengadaan perlengkapan pembelajaran dan ATK sekolah.')}</strong> dengan total nilai sebesar <strong className="font-mono">{fmt(nilai)}</strong> (<em>{terbilangRupiah(nilai)}</em>).
            </p>
            {renderSignatures({ role: 'PIHAK PERTAMA (Penyedia),', name: valStr('pemilikRekanan', 'H. Hendra Wijaya') })}
          </div>
        );
      }

      case 'sptjm': {
        const jmlDana = num('jumlahDana', 63000000);
        const sisa = num('saldoSisa', 10100000);
        return (
          <div className="space-y-3 text-[11px] font-serif leading-relaxed">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)
              </h3>
              <p className="text-[10px] text-slate-600">
                Nomor: <span className="font-mono">{valStr('nomorDokumen', '900/020/SPTJM/XII/2026')}</span>
              </p>
            </div>
            <p>Yang bertanda tangan di bawah ini:</p>
            <table className="w-full text-[10.5px] font-sans">
              <tbody>
                <tr><td className="w-36 font-semibold py-0.5">Nama</td><td className="w-3">:</td><td>{identity.namaKepsek}</td></tr>
                <tr><td className="font-semibold py-0.5">NIP</td><td>:</td><td className="font-mono">{identity.nipKepsek}</td></tr>
                <tr><td className="font-semibold py-0.5">Jabatan</td><td>:</td><td>{valStr('jabatanKepsek', 'Kepala Sekolah')} {identity.namaSekolah}</td></tr>
                <tr><td className="font-semibold py-0.5">NPSN</td><td>:</td><td className="font-mono">{identity.npsn}</td></tr>
              </tbody>
            </table>
            <p className="text-justify">
              Menyatakan dengan sesungguhnya bahwa saya bertanggung jawab penuh secara formal dan material atas penggunaan Dana BOS/BOSP {valStr('tahap', 'Tahap 2')} Tahun Anggaran {valStr('tahunAnggaran', '2026')} sebesar <strong className="font-mono">{fmt(jmlDana)}</strong> dengan sisa saldo kas sebesar <strong className="font-mono">{fmt(sisa)}</strong>. Seluruh bukti pengeluaran (SPJ) telah disimpan lengkap di satuan pendidikan dan disusun sesuai ketentuan perundang-undangan yang berlaku.
            </p>
            <footer className="print-avoid-break break-inside-avoid pt-4 flex justify-end font-sans text-[10.5px]">
              <div className="w-60 text-left space-y-1">
                <p>{cityLabel}, {dateLabel}</p>
                <p className="font-semibold">Yang membuat pernyataan,</p>
                <div className="my-2 inline-block border border-dashed border-slate-500 px-3 py-1.5 text-[9px] text-slate-500">
                  Meterai Rp 10.000
                </div>
                <p className="font-bold underline">{identity.namaKepsek}</p>
                <p className="font-mono text-[9.5px]">NIP. {identity.nipKepsek}</p>
              </div>
            </footer>
          </div>
        );
      }

      case 'rekap_pajak': {
        const totPungut = pajakRows.reduce((s, r) => s + r.pungut, 0);
        const totSetor = pajakRows.reduce((s, r) => s + r.setor, 0);
        return (
          <div className="space-y-3">
            <div className="text-center space-y-0.5 font-sans">
              <h3 className="text-xs sm:text-sm font-bold uppercase text-[#0F294A] underline underline-offset-4">
                REKAPITULASI PEMUNGUTAN &amp; PENYETORAN PAJAK DANA BOS
              </h3>
              <p className="text-[10px] text-slate-600">
                No. {valStr('nomorDokumen', '900/027/PAJAK/XII/2026')} · {valStr('tahap', 'Tahap 2')} TA {valStr('tahunAnggaran', '2026')}
              </p>
            </div>
            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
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
                {pajakRows.map((p) => (
                  <tr key={p.no} className="print-avoid-break">
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">{p.no}</td>
                    <td className="border border-slate-800 px-2 py-1">{p.tgl}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono">{p.bukti}</td>
                    <td className="border border-slate-800 px-2 py-1 font-semibold">{p.jenis}</td>
                    <td className="border border-slate-800 px-2 py-1">{p.rekanan}</td>
                    <td className="border border-slate-800 px-2 py-1 text-center font-mono text-[9.5px]">{p.ntpn}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">{p.pungut.toLocaleString('id-ID')}</td>
                    <td className="border border-slate-800 px-2 py-1 text-right font-mono tabular-nums">{p.setor.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold print-avoid-break">
                  <td colSpan={6} className="border border-slate-800 px-2 py-1.5 text-right">
                    TOTAL PAJAK (SISA BELUM DISETOR: {formatRupiah(totPungut - totSetor)})
                  </td>
                  <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums">{fmt(totPungut)}</td>
                  <td className="border border-slate-800 px-2 py-1.5 text-right font-mono tabular-nums text-[#059669]">{fmt(totSetor)}</td>
                </tr>
              </tbody>
            </table>
            {renderSignatures()}
          </div>
        );
      }
    }
  };

  if (view === 'katalog') {
    return (
      <div className="space-y-5">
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
            <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                Identitas Sekolah, NPSN, Kepala Sekolah &amp; Bendahara terkunci otomatis
                {isAdminMode ? ' (Mode Admin Aktif — Dapat Diedit)' : ''}.
              </span>
            </p>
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
                      <span>Lihat Contoh</span>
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
