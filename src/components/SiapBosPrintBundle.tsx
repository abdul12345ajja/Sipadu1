import React from 'react';
import {
  buildSiapbosLedgers,
  formatRupiah,
  terbilangRupiah,
  type SiapbosCloudWorkspace,
  type SiapbosKasClosing,
  type SiapbosTransaction,
} from '../../shared/siapbosTypes.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';

export type SiapbosDocKind =
  | 'kuitansi'
  | 'spk'
  | 'faktur'
  | 'bapb'
  | 'bast'
  | 'spmu'
  | 'honorarium'
  | 'sppd'
  | 'kegiatan'
  | 'bku'
  | 'buku_pembantu'
  | 'ba_kas'
  | 'realisasi'
  | 'sptjm'
  | 'cover_pengantar'
  | 'bundle_tx'
  | 'bundle_all';

export const SIAPBOS_DOC_CATALOG: Array<{
  id: SiapbosDocKind;
  code: string;
  label: string;
  group: 'bundle' | 'transaksi' | 'pembukuan';
}> = [
  { id: 'bundle_tx', code: 'SPJ-TX', label: 'Bundel SPJ Transaksi (6–8 Berkas)', group: 'bundle' },
  { id: 'bundle_all', code: 'SPJ-ALL', label: 'Bundel Audit Lengkap (1 Klik PDF)', group: 'bundle' },
  { id: 'kuitansi', code: 'Dok. A', label: 'Kuitansi Dinas BOSP', group: 'transaksi' },
  { id: 'spk', code: 'Dok. B', label: 'Surat Pesanan / SPK', group: 'transaksi' },
  { id: 'faktur', code: 'Dok. C', label: 'Faktur / Nota Rekanan', group: 'transaksi' },
  { id: 'bapb', code: 'Dok. D', label: 'Berita Acara Pemeriksaan (BAPB)', group: 'transaksi' },
  { id: 'bast', code: 'Dok. E', label: 'Berita Acara Serah Terima (BAST)', group: 'transaksi' },
  { id: 'spmu', code: 'Dok. F', label: 'Surat Perintah Membayar (SPMU)', group: 'transaksi' },
  { id: 'honorarium', code: 'Dok. G', label: 'Daftar Penerimaan Honorarium', group: 'transaksi' },
  { id: 'sppd', code: 'Dok. H', label: 'Surat Tugas & SPPD (3 Halaman)', group: 'transaksi' },
  { id: 'kegiatan', code: 'Dok. I', label: 'Daftar Hadir, Notulen & Foto', group: 'transaksi' },
  { id: 'bku', code: 'Dok. J1', label: 'Buku Kas Umum (BKU)', group: 'pembukuan' },
  { id: 'buku_pembantu', code: 'Dok. J2', label: 'Buku Pembantu Tunai, Bank & Pajak', group: 'pembukuan' },
  { id: 'ba_kas', code: 'Dok. J3', label: 'BA Pemeriksaan & Penutupan Kas', group: 'pembukuan' },
  { id: 'realisasi', code: 'Dok. J4', label: 'Realisasi 12 Komponen BOSP', group: 'pembukuan' },
  { id: 'sptjm', code: 'Dok. J5', label: 'SPTJM Kepala Sekolah', group: 'pembukuan' },
  { id: 'cover_pengantar', code: 'Dok. J6', label: 'Cover, Pengantar & Pengesahan', group: 'pembukuan' },
];

function getIndonesianDayName(dateIso: string): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const parsed = dateIso ? new Date(`${dateIso.slice(0, 10)}T00:00:00`) : new Date();
  return Number.isNaN(parsed.getTime()) ? 'Senin' : days[parsed.getDay()] || 'Senin';
}

function parseQuantityFromVolumeLabel(label: string): number {
  const match = String(label || '').match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return 1;
  const num = Number(match[1].replace(',', '.'));
  return Number.isFinite(num) && num > 0 ? num : 1;
}

interface SiapbosPrintBundleProps {
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  docKind: SiapbosDocKind;
  selectedTx: SiapbosTransaction | null;
  selectedClosing: SiapbosKasClosing | null;
}

const SheetKopHeader: React.FC<{
  kopSurat: KopSuratConfig;
  workspace: SiapbosCloudWorkspace;
  schoolSettings: SchoolSettings;
}> = ({ kopSurat, workspace, schoolSettings }) => {
  const namaSekolah = blankOr(
    workspace.profile.namaSekolah,
    schoolSettings.namaSekolah || 'SATUAN PENDIDIKAN'
  );
  const alamat = blankOr(
    workspace.profile.alamatSekolah,
    schoolSettings.alamatSekolah || 'Alamat Sekolah'
  );
  const npsn = blankOr(workspace.profile.npsn, schoolSettings.npsn || '—');

  if (kopSurat.mode === 'image' && kopSurat.bannerImageDataUrl) {
    return (
      <header className="border-b-2 border-[#0F294A] pb-3">
        <img
          src={kopSurat.bannerImageDataUrl}
          alt="Kop Surat Sekolah"
          className="max-h-24 w-full object-contain mx-auto"
        />
      </header>
    );
  }

  return (
    <header className="border-b-2 border-[#0F294A] pb-3 flex items-center justify-between gap-4">
      <div className="w-14 h-14 flex items-center justify-center shrink-0">
        {kopSurat.logoKiriDataUrl && (
          <img
            src={kopSurat.logoKiriDataUrl}
            alt="Logo Daerah"
            className="max-h-14 max-w-14 object-contain"
          />
        )}
      </div>
      <div className="flex-1 text-center space-y-0.5">
        {kopSurat.headerLine1.trim() && (
          <p className="text-[11px] font-bold uppercase text-[#0F294A]">{kopSurat.headerLine1}</p>
        )}
        {kopSurat.headerLine2.trim() && (
          <p className="text-[11px] font-bold uppercase text-[#0F294A]">{kopSurat.headerLine2}</p>
        )}
        <h2 className="text-base font-bold uppercase text-[#0F294A] font-serif">{namaSekolah}</h2>
        <p className="text-[10px] text-slate-600">
          {alamat} · NPSN {npsn}
          {kopSurat.emailWebsite ? ` · ${kopSurat.emailWebsite}` : ''}
        </p>
      </div>
      <div className="w-14 h-14 flex items-center justify-center shrink-0">
        {kopSurat.logoKananDataUrl && (
          <img
            src={kopSurat.logoKananDataUrl}
            alt="Logo Sekolah"
            className="max-h-14 max-w-14 object-contain"
          />
        )}
      </div>
    </header>
  );
};

export const SiapBosPrintBundle: React.FC<SiapbosPrintBundleProps> = ({
  workspace,
  schoolSettings,
  kopSurat,
  paperSize,
  docKind,
  selectedTx,
  selectedClosing,
}) => {
  const sheetClass = `a4-sheet ${paperSize === 'F4' ? 'paper-f4' : 'paper-a4'} space-y-4 text-slate-900 text-xs`;
  const p = workspace.profile;
  const namaSekolah = blankOr(p.namaSekolah, schoolSettings.namaSekolah || 'SATUAN PENDIDIKAN');
  const alamatSekolah = blankOr(
    p.alamatSekolah,
    schoolSettings.alamatSekolah || 'Alamat Satuan Pendidikan'
  );
  const npsn = blankOr(p.npsn, schoolSettings.npsn || '—');
  const kota = blankOr(p.kotaKabupaten, schoolSettings.kotaTempatCetak || 'Kota/Kabupaten');
  const namaKepsek = blankOr(
    p.namaKepalaSekolah,
    schoolSettings.namaKepalaSekolah || '____________________'
  );
  const nipKepsek = blankOr(p.nipKepalaSekolah, schoolSettings.nipKepalaSekolah || '—');
  const namaBendahara = blankOr(p.namaBendahara, '____________________');
  const nipBendahara = blankOr(p.nipBendahara, '—');
  const namaPengurusBarang = blankOr(p.namaPengurusBarang, namaBendahara);
  const nipPengurusBarang = blankOr(p.nipPengurusBarang, '—');
  const noSkPemeriksa = blankOr(
    p.noSkPemeriksa,
    `421/${p.kodeSingkatSurat || 'SEK'}/SK-TIM/${p.tahunAnggaran}`
  );
  const ledgers = buildSiapbosLedgers(workspace);

  const tx = selectedTx ?? workspace.transactions[0] ?? null;
  const rekanan = tx ? workspace.rekananList.find((r) => r.id === tx.rekananId) : undefined;
  const pegawai = tx ? workspace.pegawaiList.find((pg) => pg.id === tx.pegawaiId) : undefined;
  const penerimaNama =
    rekanan?.namaToko ||
    rekanan?.namaPemilik ||
    pegawai?.nama ||
    tx?.sppdDetail?.namaPegawai ||
    'Penerima Pembayaran';

  const shouldShow = (kind: Exclude<SiapbosDocKind, 'bundle_tx' | 'bundle_all'>): boolean => {
    if (docKind === kind) return true;
    if (docKind === 'bundle_all') {
      if (kind === 'honorarium') return Boolean(tx && tx.honorariumRows.length > 0);
      if (kind === 'sppd') return Boolean(tx && tx.jenisTransaksi === 'PERJALANAN_DINAS');
      if (kind === 'kegiatan') {
        return Boolean(
          tx && (tx.jenisTransaksi === 'KEGIATAN_RAPAT' || tx.dokumentasiPhotos.length > 0)
        );
      }
      return true;
    }
    if (docKind === 'bundle_tx' && tx) {
      if (kind === 'kuitansi' || kind === 'spmu') return true;
      if (kind === 'spk' || kind === 'faktur' || kind === 'bapb' || kind === 'bast') {
        return (
          tx.jenisTransaksi === 'BELANJA_BARANG' ||
          tx.jenisTransaksi === 'JASA_PEMELIHARAAN' ||
          tx.rincianItems.length > 0
        );
      }
      if (kind === 'honorarium') return tx.jenisTransaksi === 'HONORARIUM' || tx.honorariumRows.length > 0;
      if (kind === 'sppd') return tx.jenisTransaksi === 'PERJALANAN_DINAS';
      if (kind === 'kegiatan') {
        return (
          tx.jenisTransaksi === 'KEGIATAN_RAPAT' ||
          Boolean(tx.kegiatanRapat) ||
          tx.dokumentasiPhotos.length > 0
        );
      }
      return false;
    }
    return false;
  };

  const renderTxNotice = (label: string) => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="py-12 text-center text-slate-500">
        Pilih atau simpan minimal satu transaksi di Tab <strong>Input Transaksi Tunggal</strong>{' '}
        untuk mencetak <strong>{label}</strong>.
      </div>
    </div>
  );

  const txItemsList =
    tx && tx.rincianItems.length > 0
      ? tx.rincianItems
      : tx
        ? [
            {
              id: 'fallback-item',
              namaBarang: tx.uraianKegiatan,
              spesifikasi: tx.komponenBosp,
              qty: 1,
              satuan: 'Paket',
              hargaSatuan: tx.nominalBruto,
              jumlah: tx.nominalBruto,
            },
          ]
        : [];

  // In bundle_all mode, follow the strict audit order:
  // Cover -> Pengantar -> SPTJM -> Realisasi -> BKU -> Buku Pembantu -> BA Kas -> Kuitansi -> SPK -> Faktur -> BAPB -> BAST -> SPMU -> Honorarium -> SPPD -> Dokumentasi
  const isAuditFullOrder = docKind === 'bundle_all';

  const renderCoverPengantar = () => (
    <>
      <div className={`${sheetClass} flex flex-col justify-between`}>
        <div className="space-y-6 text-center pt-6">
          <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
          <div className="py-10 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
              DOKUMEN PERTANGGUNGJAWABAN KEUANGAN AUDIT-READY
            </p>
            <h1 className="text-2xl font-bold uppercase text-[#0F294A] font-serif leading-snug">
              SURAT PERTANGGUNGJAWABAN (SPJ)
              <br />
              DANA BANTUAN OPERASIONAL SATUAN PENDIDIKAN (BOSP)
            </h1>
            <p className="text-sm font-bold text-slate-800">
              {p.tahapAktif.toUpperCase()} · TAHUN ANGGARAN {p.tahunAnggaran}
            </p>
          </div>
          <div className="max-w-md mx-auto border border-slate-300 rounded-lg p-5 text-left space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Nama Sekolah</span>
              <strong className="text-right">{namaSekolah}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">NPSN</span>
              <strong className="font-mono">{npsn}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Kepala Sekolah</span>
              <strong>{namaKepsek}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Bendahara BOSP</span>
              <strong>{namaBendahara}</strong>
            </div>
            <div className="flex justify-between gap-2 border-t border-slate-200 pt-2">
              <span className="text-slate-600">Total Realisasi SPJ</span>
              <strong className="font-mono tabular-nums text-[#0F294A]">
                {formatRupiah(ledgers.summary.totalBelanjaBruto)}
              </strong>
            </div>
          </div>
        </div>
        <div className="text-center pb-6 space-y-1">
          <p className="font-bold uppercase text-[#0F294A]">{namaSekolah}</p>
          <p className="text-slate-600">
            {kota} · {p.provinsi || schoolSettings.provinsi || 'Indonesia'} · {p.tahunAnggaran}
          </p>
        </div>
      </div>

      <div className={sheetClass}>
        <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
        <div className="flex justify-between items-start text-xs pt-2">
          <table className="text-xs">
            <tbody>
              <tr>
                <td className="pr-3">Nomor</td>
                <td className="pr-2">:</td>
                <td className="font-mono font-semibold">
                  {tx?.suratPengantarNo ||
                    `900/001/SPJ-BOS/${p.kodeSingkatSurat || 'SEK'}/${p.tahunAnggaran}`}
                </td>
              </tr>
              <tr>
                <td>Lampiran</td>
                <td>:</td>
                <td>1 (Satu) Bundel SPJ Lengkap</td>
              </tr>
              <tr>
                <td>Perihal</td>
                <td>:</td>
                <td className="font-semibold">
                  Penyampaian Laporan SPJ Dana BOSP {p.tahapAktif} TA {p.tahunAnggaran}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="text-right">
            <p>
              {kota}, {formatIndonesianDate(new Date().toISOString().slice(0, 10))}
            </p>
          </div>
        </div>
        <div className="space-y-3 text-xs leading-relaxed pt-3">
          <p>
            Kepada Yth.
            <br />
            <strong>Tim Manajemen BOSP Dinas Pendidikan / Kemenag {kota}</strong>
            <br />
            di Tempat
          </p>
          <p className="text-justify">
            Dengan hormat, bersama ini kami sampaikan berkas Laporan Pertanggungjawaban (SPJ)
            Penggunaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) {p.tahapAktif} Tahun
            Anggaran {p.tahunAnggaran} pada <strong>{namaSekolah}</strong> (NPSN {npsn}) dengan
            rincian realisasi sebesar{' '}
            <strong className="font-mono">{formatRupiah(ledgers.summary.totalBelanjaBruto)}</strong>{' '}
            (<em>{terbilangRupiah(ledgers.summary.totalBelanjaBruto)}</em>).
          </p>
          <p className="text-justify">
            Seluruh dokumen bukti pengeluaran, pemotongan dan penyetoran pajak negara, BKU, buku
            pembantu, berita acara pemeriksaan kas, serta SPTJM telah disusun sesuai juknis
            pengelolaan Dana BOSP dan siap diaudit.
          </p>
        </div>
        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h4 className="text-center font-bold uppercase text-[#0F294A]">LEMBAR PENGESAHAN</h4>
          <div className="grid grid-cols-3 gap-4 text-center text-xs pt-2 print-avoid-break">
            <div className="space-y-12">
              <div>
                <p>Menyetujui,</p>
                <p className="font-semibold">Ketua Komite Sekolah</p>
              </div>
              <div>
                <p className="font-bold underline">
                  {blankOr(p.namaKomiteSekolah, '____________________')}
                </p>
                <p>Komite Sekolah</p>
              </div>
            </div>
            <div className="space-y-12">
              <div>
                <p>Mengetahui / Mengesahkan,</p>
                <p className="font-semibold">Kepala Sekolah</p>
              </div>
              <div>
                <p className="font-bold underline">{namaKepsek}</p>
                <p className="font-mono">NIP. {nipKepsek}</p>
              </div>
            </div>
            <div className="space-y-12">
              <div>
                <p>Disusun Oleh,</p>
                <p className="font-semibold">Bendahara BOSP</p>
              </div>
              <div>
                <p className="font-bold underline">{namaBendahara}</p>
                <p className="font-mono">NIP. {nipBendahara}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const renderSptjm = () => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-bold uppercase text-[#0F294A]">
          SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)
        </h3>
        <p className="text-[11px]">
          PENGGUNAAN DANA BOSP {p.tahapAktif.toUpperCase()} TAHUN ANGGARAN {p.tahunAnggaran}
        </p>
      </div>
      <div className="space-y-3 leading-relaxed text-justify">
        <p>Yang bertanda tangan di bawah ini:</p>
        <table className="text-xs">
          <tbody>
            <tr>
              <td className="pr-4 py-0.5">Nama Kepala Sekolah</td>
              <td className="pr-2">:</td>
              <td className="font-bold">{namaKepsek}</td>
            </tr>
            <tr>
              <td className="pr-4 py-0.5">NIP</td>
              <td className="pr-2">:</td>
              <td className="font-mono">{nipKepsek}</td>
            </tr>
            <tr>
              <td className="pr-4 py-0.5">Satuan Pendidikan / NPSN</td>
              <td className="pr-2">:</td>
              <td>
                {namaSekolah} / NPSN <span className="font-mono">{npsn}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <p>Menyatakan dengan sesungguhnya bahwa:</p>
        <ol className="doc-ordered-list space-y-1.5">
          <li>
            Dana BOSP {p.tahapAktif} Tahun Anggaran {p.tahunAnggaran} yang telah diterima sebesar{' '}
            <strong className="font-mono">{formatRupiah(ledgers.summary.totalPenerimaanBosp)}</strong>{' '}
            dan direalisasikan sebesar{' '}
            <strong className="font-mono">{formatRupiah(ledgers.summary.totalBelanjaBruto)}</strong>{' '}
            (<em>{terbilangRupiah(ledgers.summary.totalBelanjaBruto)}</em>) telah digunakan sesuai
            Rencana Kegiatan dan Anggaran Sekolah (RKAS) dan Petunjuk Teknis BOSP yang berlaku.
          </li>
          <li>
            Seluruh bukti pengeluaran, pemotongan dan penyetoran pajak negara (PPN/PPh 21/22/23),
            serta dokumen pendukung SPJ disimpan secara tertib dan lengkap di sekolah untuk
            keperluan audit Inspektorat dan instansi berwenang.
          </li>
          <li>
            Apabila di kemudian hari ditemukan ketidaksesuaian, saya bertanggung jawab penuh secara
            formal dan material atas penggunaan dana BOSP tersebut sesuai peraturan
            perundang-undangan.
          </li>
        </ol>
      </div>
      <div className="pt-8 flex justify-end text-center text-xs print-avoid-break">
        <div className="w-64 space-y-12">
          <div>
            <p>
              {kota}, {formatIndonesianDate(new Date().toISOString().slice(0, 10))}
            </p>
            <p className="font-semibold">Kepala Sekolah</p>
            <p className="text-[10px] text-slate-500 mt-1">(Materai Rp 10.000)</p>
          </div>
          <div>
            <p className="font-bold underline">{namaKepsek}</p>
            <p className="font-mono">NIP. {nipKepsek}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderRealisasi = () => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-bold uppercase text-[#0F294A]">
          LAPORAN REALISASI PENGGUNAAN DANA BOSP PER 12 KOMPONEN STANDAR
        </h3>
        <p className="text-[11px] text-slate-600">
          {p.tahapAktif} · Tahun Anggaran {p.tahunAnggaran}
        </p>
      </div>
      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: '42%' }}>Komponen Penggunaan Dana BOSP</th>
            <th style={{ width: '18%' }}>Anggaran RKAS</th>
            <th style={{ width: '18%' }}>Realisasi</th>
            <th style={{ width: '14%' }}>Sisa</th>
            <th style={{ width: '8%' }}>%</th>
          </tr>
        </thead>
        <tbody>
          {ledgers.realisasiByKomponen.map((item) => (
            <tr key={item.komponen}>
              <td>{item.komponen}</td>
              <td className="text-right font-mono tabular-nums">{formatRupiah(item.anggaranRkas)}</td>
              <td className="text-right font-mono tabular-nums">{formatRupiah(item.realisasiBruto)}</td>
              <td className="text-right font-mono tabular-nums">{formatRupiah(item.sisaAnggaran)}</td>
              <td className="text-right font-mono tabular-nums">{item.persentaseSerapan}%</td>
            </tr>
          ))}
          <tr>
            <td className="font-bold">TOTAL KESELURUHAN</td>
            <td className="text-right font-bold font-mono tabular-nums">
              {formatRupiah(ledgers.summary.totalAnggaranRkas)}
            </td>
            <td className="text-right font-bold font-mono tabular-nums">
              {formatRupiah(ledgers.summary.totalBelanjaBruto)}
            </td>
            <td className="text-right font-bold font-mono tabular-nums">
              {formatRupiah(ledgers.summary.totalAnggaranRkas - ledgers.summary.totalBelanjaBruto)}
            </td>
            <td className="text-right font-bold font-mono tabular-nums">
              {ledgers.summary.totalAnggaranRkas > 0
                ? Math.round(
                    (ledgers.summary.totalBelanjaBruto / ledgers.summary.totalAnggaranRkas) * 100
                  )
                : 0}
              %
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  const renderBku = () => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-bold uppercase text-[#0F294A]">BUKU KAS UMUM (BKU) DANA BOSP</h3>
        <p className="text-[11px] text-slate-600">
          Tahun Anggaran {p.tahunAnggaran} · {p.tahapAktif}
        </p>
      </div>
      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: '11%' }}>Tanggal</th>
            <th style={{ width: '13%' }}>No. Bukti</th>
            <th style={{ width: '34%' }}>Uraian Transaksi</th>
            <th style={{ width: '14%' }}>Penerimaan</th>
            <th style={{ width: '14%' }}>Pengeluaran</th>
            <th style={{ width: '14%' }}>Saldo</th>
          </tr>
        </thead>
        <tbody>
          {ledgers.bkuRows.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center text-slate-500">
                Belum ada mutasi penerimaan atau belanja pada BKU.
              </td>
            </tr>
          ) : (
            ledgers.bkuRows.map((row) => (
              <tr key={row.id}>
                <td className="font-mono text-[10px] tabular-nums">{row.tanggal}</td>
                <td className="font-mono text-[10px]">{row.nomorBukti}</td>
                <td>{row.uraian}</td>
                <td className="text-right font-mono tabular-nums">
                  {row.penerimaan > 0 ? formatRupiah(row.penerimaan) : '-'}
                </td>
                <td className="text-right font-mono tabular-nums">
                  {row.pengeluaran > 0 ? formatRupiah(row.pengeluaran) : '-'}
                </td>
                <td className="text-right font-mono tabular-nums font-semibold">
                  {formatRupiah(row.saldoBerjalan)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
        <div className="space-y-12">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala Sekolah</p>
          </div>
          <div>
            <p className="font-bold underline">{namaKepsek}</p>
            <p className="font-mono">NIP. {nipKepsek}</p>
          </div>
        </div>
        <div className="space-y-12">
          <div>
            <p>
              {kota}, {formatIndonesianDate(new Date().toISOString().slice(0, 10))}
            </p>
            <p className="font-semibold">Bendahara BOSP</p>
          </div>
          <div>
            <p className="font-bold underline">{namaBendahara}</p>
            <p className="font-mono">NIP. {nipBendahara}</p>
          </div>
        </div>
      </footer>
    </div>
  );

  const renderBukuPembantu = () => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-bold uppercase text-[#0F294A]">
          BUKU PEMBANTU KAS TUNAI, BANK, DAN PAJAK BOSP
        </h3>
        <p className="text-[11px] text-slate-600">Tahun Anggaran {p.tahunAnggaran}</p>
      </div>

      <h4 className="font-bold text-[#0F294A]">A. Buku Pembantu Kas Tunai</h4>
      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: '13%' }}>Tanggal</th>
            <th style={{ width: '15%' }}>No. Bukti</th>
            <th style={{ width: '38%' }}>Uraian</th>
            <th style={{ width: '17%' }}>Mutasi</th>
            <th style={{ width: '17%' }}>Saldo Tunai</th>
          </tr>
        </thead>
        <tbody>
          {ledgers.tunaiRows.length === 0 ? (
            <tr>
              <td colSpan={5} className="text-center text-slate-500">
                Belum ada mutasi kas tunai.
              </td>
            </tr>
          ) : (
            ledgers.tunaiRows.map((row) => (
              <tr key={`prt-tunai-${row.id}`}>
                <td className="font-mono text-[10px]">{row.tanggal}</td>
                <td className="font-mono text-[10px]">{row.nomorBukti}</td>
                <td>{row.uraian}</td>
                <td className="text-right font-mono tabular-nums">
                  {row.penerimaan > 0
                    ? `+${formatRupiah(row.penerimaan)}`
                    : `-${formatRupiah(row.pengeluaran)}`}
                </td>
                <td className="text-right font-mono tabular-nums font-semibold">
                  {formatRupiah(row.saldoBerjalan)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <h4 className="font-bold text-[#0F294A] pt-1">B. Buku Pembantu Bank BOSP</h4>
      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: '13%' }}>Tanggal</th>
            <th style={{ width: '15%' }}>No. Bukti</th>
            <th style={{ width: '38%' }}>Uraian</th>
            <th style={{ width: '17%' }}>Mutasi</th>
            <th style={{ width: '17%' }}>Saldo Bank</th>
          </tr>
        </thead>
        <tbody>
          {ledgers.bankRows.length === 0 ? (
            <tr>
              <td colSpan={5} className="text-center text-slate-500">
                Belum ada mutasi rekening bank.
              </td>
            </tr>
          ) : (
            ledgers.bankRows.map((row) => (
              <tr key={`prt-bank-${row.id}`}>
                <td className="font-mono text-[10px]">{row.tanggal}</td>
                <td className="font-mono text-[10px]">{row.nomorBukti}</td>
                <td>{row.uraian}</td>
                <td className="text-right font-mono tabular-nums">
                  {row.penerimaan > 0
                    ? `+${formatRupiah(row.penerimaan)}`
                    : `-${formatRupiah(row.pengeluaran)}`}
                </td>
                <td className="text-right font-mono tabular-nums font-semibold">
                  {formatRupiah(row.saldoBerjalan)}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <h4 className="font-bold text-[#0F294A] pt-1">
        C. Buku Pembantu Pajak (PPN, PPh 21, PPh 22, PPh 23)
      </h4>
      <table className="doc-table">
        <thead>
          <tr>
            <th>Tanggal &amp; Bukti</th>
            <th>Uraian Belanja</th>
            <th>PPN</th>
            <th>PPh 21</th>
            <th>PPh 22/23</th>
            <th>Status Setor</th>
          </tr>
        </thead>
        <tbody>
          {ledgers.pajakRows.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center text-slate-500">
                Belum ada transaksi berpajak.
              </td>
            </tr>
          ) : (
            ledgers.pajakRows.map((pRow) => (
              <tr key={pRow.id}>
                <td className="font-mono text-[10px]">
                  {pRow.tanggal} · {pRow.nomorBukti}
                </td>
                <td>{pRow.uraian}</td>
                <td className="text-right font-mono tabular-nums">{formatRupiah(pRow.ppn)}</td>
                <td className="text-right font-mono tabular-nums">{formatRupiah(pRow.pph21)}</td>
                <td className="text-right font-mono tabular-nums">
                  {formatRupiah(pRow.pph22 + pRow.pph23)}
                </td>
                <td className="text-[10px]">{pRow.statusSetor}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderBaKas = () => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-bold uppercase text-[#0F294A]">
          BERITA ACARA PEMERIKSAAN KAS &amp; REGISTER PENUTUPAN KAS
        </h3>
        <p className="text-[11px] text-slate-600">
          Periode Penutupan:{' '}
          {selectedClosing
            ? `Bulan ${selectedClosing.periodeBulan} Tahun ${selectedClosing.tahunAnggaran}`
            : `Tahun Anggaran ${p.tahunAnggaran}`}
        </p>
      </div>
      <p className="text-justify leading-relaxed">
        Pada hari ini{' '}
        <strong>
          {getIndonesianDayName(
            selectedClosing?.tanggalPenutupan || new Date().toISOString().slice(0, 10)
          )}
        </strong>
        , tanggal{' '}
        <strong>
          {formatIndonesianDate(
            selectedClosing?.tanggalPenutupan || new Date().toISOString().slice(0, 10)
          )}
        </strong>
        , Kepala {namaSekolah} melakukan pemeriksaan kas terhadap pengurusan Dana BOSP oleh
        Bendahara BOSP ({namaBendahara}) dengan hasil rekonsiliasi saldo akhir sebagai berikut:
      </p>
      <table className="doc-table">
        <tbody>
          <tr>
            <td style={{ width: '55%' }}>Total Penerimaan (Saldo Awal + Pencairan BOSP)</td>
            <td className="text-right font-mono tabular-nums font-semibold">
              {formatRupiah(ledgers.summary.totalPenerimaanBosp)}
            </td>
          </tr>
          <tr>
            <td>Total Pengeluaran / Realisasi Belanja</td>
            <td className="text-right font-mono tabular-nums font-semibold">
              {formatRupiah(ledgers.summary.totalBelanjaBruto)}
            </td>
          </tr>
          <tr>
            <td>Saldo Kas Menurut Buku Pembantu Bank</td>
            <td className="text-right font-mono tabular-nums">
              {formatRupiah(selectedClosing?.saldoBankRekening ?? ledgers.summary.saldoAkhirBank)}
            </td>
          </tr>
          <tr>
            <td>Saldo Kas Tunai di Brankas Bendahara</td>
            <td className="text-right font-mono tabular-nums">
              {formatRupiah(selectedClosing?.saldoTunaiFisik ?? ledgers.summary.saldoAkhirTunai)}
            </td>
          </tr>
          <tr>
            <td className="font-bold">TOTAL SALDO KAS AKHIR BUKU</td>
            <td className="text-right font-mono tabular-nums font-bold">
              {formatRupiah(ledgers.summary.saldoAkhirTotal)}
            </td>
          </tr>
        </tbody>
      </table>
      <footer className="pt-6 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
        <div className="space-y-12">
          <div>
            <p>Pemeriksa Kas,</p>
            <p className="font-semibold">Kepala Sekolah</p>
          </div>
          <div>
            <p className="font-bold underline">{namaKepsek}</p>
            <p className="font-mono">NIP. {nipKepsek}</p>
          </div>
        </div>
        <div className="space-y-12">
          <div>
            <p>Bendahara yang Diperiksa,</p>
            <p className="font-semibold">Bendahara BOSP</p>
          </div>
          <div>
            <p className="font-bold underline">{namaBendahara}</p>
            <p className="font-mono">NIP. {nipBendahara}</p>
          </div>
        </div>
      </footer>
    </div>
  );

  const renderTransactionDocs = () => (
    <>
      {/* DOKUMEN A: KUITANSI DINAS BOSP */}
      {shouldShow('kuitansi') &&
        (!tx ? (
          renderTxNotice('Kuitansi Dinas BOSP')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="flex justify-between items-start border-b border-slate-300 pb-2">
              <div>
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                  KUITANSI DINAS / BUKTI PENGELUARAN KAS BOSP
                </h3>
                <p className="text-[11px] text-slate-600">
                  Sumber Dana: BOSP {tx.tahapBosp} · Tahun Anggaran {tx.tahunAnggaran}
                </p>
              </div>
              <div className="text-right text-[11px] font-mono">
                <p>
                  Kode Rekening: <strong>{tx.kodeRekening || '-'}</strong>
                </p>
                <p>
                  Nomor Bukti: <strong>{tx.nomorBukti}</strong>
                </p>
                <p>
                  Tahun Anggaran: <strong>{tx.tahunAnggaran}</strong>
                </p>
              </div>
            </div>

            <table className="w-full text-xs border-collapse">
              <tbody>
                <tr>
                  <td className="py-1.5 w-44 font-semibold">Sudah terima dari</td>
                  <td className="py-1.5 w-4">:</td>
                  <td className="py-1.5">Bendahara Dana BOSP {namaSekolah}</td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Uang sejumlah</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 bg-slate-100 px-2 font-bold italic">
                    # {terbilangRupiah(tx.nominalBruto)} #
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Untuk pembayaran</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5">
                    {tx.uraianKegiatan} ({tx.komponenBosp})
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Dibayarkan kepada</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 font-semibold">{penerimaNama}</td>
                </tr>
              </tbody>
            </table>

            <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500 block">Nominal Bruto</span>
                <strong className="font-mono tabular-nums">{formatRupiah(tx.nominalBruto)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">
                  PPN ({tx.modePpn === 'BEBAS' ? 0 : tx.ppnRate}%)
                </span>
                <strong className="font-mono tabular-nums">{formatRupiah(tx.nominalPpn)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">PPh (21 / 22 / 23)</span>
                <strong className="font-mono tabular-nums">
                  {formatRupiah(tx.nominalPph21 + tx.nominalPph22 + tx.nominalPph23)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Netto Diterima</span>
                <strong className="font-mono tabular-nums text-[#0F294A]">
                  {formatRupiah(tx.nominalNetto)}
                </strong>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="border-2 border-[#0F294A] px-4 py-2 font-mono text-sm font-bold text-[#0F294A] tabular-nums">
                JUMLAH: {formatRupiah(tx.nominalBruto)}
              </div>
              <div className="text-right text-xs">
                <p>
                  {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                </p>
              </div>
            </div>

            <footer className="pt-4 grid grid-cols-3 gap-4 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>Mengetahui / Setuju Dibayar,</p>
                  <p className="font-semibold">Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p>Lunas Dibayar ({tx.metodePembayaran}),</p>
                  <p className="font-semibold">Bendahara BOSP</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaBendahara}</p>
                  <p className="font-mono">NIP. {nipBendahara}</p>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p>Yang Menerima,</p>
                  <p className="font-semibold">{rekanan ? rekanan.namaToko : 'Penerima'}</p>
                </div>
                <div>
                  <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
                  <p>{rekanan?.noKtp ? `NIK. ${rekanan.noKtp}` : 'Tanda Tangan & Stempel Toko'}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN B: SURAT PESANAN / SPK */}
      {shouldShow('spk') &&
        (!tx ? (
          renderTxNotice('Surat Pesanan / SPK')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="flex justify-between items-start text-xs pt-2">
              <table>
                <tbody>
                  <tr>
                    <td className="pr-3">Nomor</td>
                    <td className="pr-2">:</td>
                    <td className="font-mono font-semibold">
                      {tx.spkNo || `027/${tx.nomorBukti}/SPK-BOS/${tx.tahunAnggaran}`}
                    </td>
                  </tr>
                  <tr>
                    <td>Lampiran</td>
                    <td>:</td>
                    <td>-</td>
                  </tr>
                  <tr>
                    <td>Hal</td>
                    <td>:</td>
                    <td className="font-bold">Pesanan Barang / Jasa (SPK)</td>
                  </tr>
                </tbody>
              </table>
              <div className="text-right">
                <p>
                  {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                </p>
              </div>
            </div>
            <p className="text-xs">
              Kepada Yth. Pimpinan / Pemilik <strong>{rekanan?.namaToko || penerimaNama}</strong>
              <br />
              {rekanan?.alamat || 'di Tempat'}
            </p>
            <p className="text-justify leading-relaxed">
              Yang bertanda tangan di bawah ini Kepala <strong>{namaSekolah}</strong> memerintahkan
              kepada <strong>{rekanan?.namaToko || penerimaNama}</strong> untuk menyediakan
              barang/jasa keperluan <strong>{tx.uraianKegiatan}</strong> dengan rincian tabel
              berikut, paling lambat tanggal{' '}
              <strong>{formatIndonesianDate(tx.tanggalKirim || tx.tanggalTransaksi)}</strong>:
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '6%' }}>No</th>
                  <th style={{ width: '38%' }}>Nama Barang / Jasa</th>
                  <th style={{ width: '8%' }}>Vol</th>
                  <th style={{ width: '12%' }}>Satuan</th>
                  <th style={{ width: '18%' }}>Harga Satuan</th>
                  <th style={{ width: '18%' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {txItemsList.map((item, idx) => (
                  <tr key={`spk-${item.id}`}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>
                      <strong>{item.namaBarang}</strong>
                      {item.spesifikasi ? (
                        <div className="text-[10px] text-slate-600">{item.spesifikasi}</div>
                      ) : null}
                    </td>
                    <td className="text-center font-mono tabular-nums">{item.qty}</td>
                    <td>{item.satuan}</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(item.hargaSatuan)}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(item.jumlah)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={5} className="text-right font-bold">
                    TOTAL NILAI PESANAN / SPK
                  </td>
                  <td className="text-right font-bold font-mono tabular-nums">
                    {formatRupiah(tx.nominalBruto)}
                  </td>
                </tr>
              </tbody>
            </table>
            <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>Sanggup Melaksanakan,</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Penyedia / Rekanan'}</p>
                </div>
                <div>
                  <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
                  <p>Pimpinan / Pemilik</p>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p>
                    {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                  </p>
                  <p className="font-semibold">Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN C: FAKTUR / NOTA RINCIAN BARANG REKANAN */}
      {shouldShow('faktur') &&
        (!tx ? (
          renderTxNotice('Faktur / Nota Rekanan')
        ) : (
          <div className={sheetClass}>
            <header className="border-b-2 border-slate-800 pb-3 flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold uppercase text-slate-900">
                  {rekanan?.namaToko || 'TOKO / PENYEDIA BARANG & JASA'}
                </h3>
                <p className="text-[11px] text-slate-600">
                  {rekanan?.alamat || 'Alamat Penyedia Barang / Jasa'}
                </p>
                <p className="text-[11px] font-mono text-slate-700">
                  {rekanan?.npwp ? `NPWP: ${rekanan.npwp}` : 'Non-NPWP'}
                  {rekanan?.noRekening
                    ? ` · Rek. ${rekanan.bankName} ${rekanan.noRekening}`
                    : ''}
                </p>
              </div>
              <div className="text-right">
                <h4 className="text-sm font-bold uppercase text-[#0F294A]">
                  FAKTUR / NOTA RINCIAN BARANG
                </h4>
                <p className="text-[11px] font-mono">No. Faktur: FKT-{tx.nomorBukti}</p>
                <p className="text-[11px]">Tanggal: {formatIndonesianDate(tx.tanggalTransaksi)}</p>
              </div>
            </header>
            <p className="text-xs">
              Kepada Yth: <strong>{namaSekolah}</strong> ({alamatSekolah})
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '6%' }}>No</th>
                  <th style={{ width: '38%' }}>Nama Barang / Jasa</th>
                  <th style={{ width: '8%' }}>Vol</th>
                  <th style={{ width: '12%' }}>Satuan</th>
                  <th style={{ width: '18%' }}>Harga Satuan</th>
                  <th style={{ width: '18%' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {txItemsList.map((item, idx) => (
                  <tr key={`fkt-${item.id}`}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>{item.namaBarang}</td>
                    <td className="text-center font-mono tabular-nums">{item.qty}</td>
                    <td>{item.satuan}</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(item.hargaSatuan)}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(item.jumlah)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={5} className="text-right font-bold">
                    TOTAL FAKTUR (DPP {formatRupiah(tx.nominalDpp)} + PPN{' '}
                    {formatRupiah(tx.nominalPpn)})
                  </td>
                  <td className="text-right font-bold font-mono tabular-nums">
                    {formatRupiah(tx.nominalBruto)}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="pt-4 flex justify-end text-center text-xs print-avoid-break">
              <div className="w-60 space-y-12">
                <div>
                  <p>Hormat Kami,</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Penyedia / Toko'}</p>
                </div>
                <div>
                  <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
                  <p className="text-[10px] text-slate-500">Stempel &amp; Tanda Tangan Toko</p>
                </div>
              </div>
            </div>
          </div>
        ))}

      {/* DOKUMEN D: BERITA ACARA PEMERIKSAAN BARANG (BAPB) */}
      {shouldShow('bapb') &&
        (!tx ? (
          renderTxNotice('Berita Acara Pemeriksaan Barang (BAPB)')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                BERITA ACARA PEMERIKSAAN BARANG / PEKERJAAN (BAPB)
              </h3>
              <p className="font-mono text-[11px]">Nomor: BAPB/{tx.nomorBukti}</p>
            </div>
            <p className="text-justify leading-relaxed">
              Pada hari ini <strong>{getIndonesianDayName(tx.tanggalTransaksi)}</strong>, tanggal{' '}
              <strong>{formatIndonesianDate(tx.tanggalTransaksi)}</strong>, kami Tim Pemeriksa
              Barang <strong>{namaSekolah}</strong> berdasarkan SK Kepala Sekolah Nomor{' '}
              <strong className="font-mono">{noSkPemeriksa}</strong>, telah memeriksa dengan teliti
              barang/pekerjaan yang diserahkan oleh{' '}
              <strong>{rekanan?.namaToko || penerimaNama}</strong> sesuai SPK Nomor{' '}
              <strong className="font-mono">{tx.spkNo || tx.nomorBukti}</strong> untuk keperluan{' '}
              <strong>{tx.uraianKegiatan}</strong> dengan hasil: <strong>BAIK / LENGKAP 100%</strong>.
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '7%' }}>No</th>
                  <th style={{ width: '43%' }}>Nama Barang / Jasa</th>
                  <th style={{ width: '15%' }}>Vol / Sat</th>
                  <th style={{ width: '35%' }}>Ceklis Kondisi Barang</th>
                </tr>
              </thead>
              <tbody>
                {txItemsList.map((item, idx) => (
                  <tr key={`bapb-${item.id}`}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>{item.namaBarang}</td>
                    <td className="font-mono tabular-nums">
                      {item.qty} {item.satuan}
                    </td>
                    <td>[✓] Baik / Lengkap 100% Sesuai SPK</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>Penyedia Barang / Jasa,</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Rekanan'}</p>
                </div>
                <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
              </div>
              <div className="space-y-12">
                <div>
                  <p>Ketua Tim Pemeriksa Barang,</p>
                  <p className="font-semibold">Pengurus Barang Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaPengurusBarang}</p>
                  <p className="font-mono">NIP. {nipPengurusBarang}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN E: BERITA ACARA SERAH TERIMA (BAST) */}
      {shouldShow('bast') &&
        (!tx ? (
          renderTxNotice('Berita Acara Serah Terima (BAST)')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                BERITA ACARA SERAH TERIMA BARANG / JASA (BAST)
              </h3>
              <p className="font-mono text-[11px]">Nomor: BAST/{tx.nomorBukti}</p>
            </div>
            <p className="text-justify leading-relaxed">
              Pada hari ini <strong>{getIndonesianDayName(tx.tanggalTransaksi)}</strong>, tanggal{' '}
              <strong>{formatIndonesianDate(tx.tanggalTransaksi)}</strong>, kami yang bertanda tangan
              di bawah ini:
            </p>
            <ol className="doc-ordered-list space-y-1 text-xs">
              <li>
                <strong>{rekanan?.namaPemilik || penerimaNama}</strong>, Pimpinan/Pemilik{' '}
                <strong>{rekanan?.namaToko || 'Penyedia'}</strong>, bertindak selaku{' '}
                <strong>PIHAK PERTAMA</strong> (Yang Menyerahkan).
              </li>
              <li>
                <strong>{namaKepsek}</strong> (NIP. <span className="font-mono">{nipKepsek}</span>),
                Kepala <strong>{namaSekolah}</strong>, bertindak selaku{' '}
                <strong>PIHAK KEDUA</strong> (Yang Menerima).
              </li>
            </ol>
            <p className="text-justify leading-relaxed">
              PIHAK PERTAMA menyerahkan hasil pengadaan/pekerjaan{' '}
              <strong>{tx.uraianKegiatan}</strong> sesuai SPK Nomor{' '}
              <span className="font-mono">{tx.spkNo || tx.nomorBukti}</span> senilai{' '}
              <strong className="font-mono">{formatRupiah(tx.nominalBruto)}</strong> (
              <em>{terbilangRupiah(tx.nominalBruto)}</em>) kepada PIHAK KEDUA dalam keadaan baik
              dan lengkap 100%.
            </p>
            <footer className="pt-6 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>PIHAK PERTAMA (Yang Menyerahkan)</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Penyedia / Rekanan'}</p>
                </div>
                <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
              </div>
              <div className="space-y-12">
                <div>
                  <p>PIHAK KEDUA (Yang Menerima)</p>
                  <p className="font-semibold">Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN F: SURAT PERINTAH MEMBAYAR (SPMU) */}
      {shouldShow('spmu') &&
        (!tx ? (
          renderTxNotice('Surat Perintah Membayar (SPMU)')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                SURAT PERINTAH MEMBAYAR (SPMU) DANA BOSP
              </h3>
              <p className="font-mono text-[11px]">
                Nomor: SPMU/{tx.nomorBukti} · Tanggal: {formatIndonesianDate(tx.tanggalTransaksi)}
              </p>
            </div>
            <p className="text-justify leading-relaxed">
              Berdasarkan Berita Acara Serah Terima (BAST) Nomor{' '}
              <strong className="font-mono">BAST/{tx.nomorBukti}</strong>, Kepala{' '}
              <strong>{namaSekolah}</strong> selaku Pengguna Anggaran memerintahkan kepada{' '}
              <strong>Bendahara BOSP ({namaBendahara})</strong> untuk membayarkan belanja berikut:
            </p>
            <table className="doc-table">
              <tbody>
                <tr>
                  <td style={{ width: '34%' }}>Satuan Pendidikan / NPSN</td>
                  <td>
                    {namaSekolah} (NPSN <span className="font-mono">{npsn}</span>)
                  </td>
                </tr>
                <tr>
                  <td>Komponen / Kode Rekening</td>
                  <td>
                    {tx.komponenBosp} · <span className="font-mono">{tx.kodeRekening || '-'}</span>
                  </td>
                </tr>
                <tr>
                  <td>Uraian Keperluan Belanja</td>
                  <td>{tx.uraianKegiatan}</td>
                </tr>
                <tr>
                  <td>Penerima / Rekanan &amp; Rekening</td>
                  <td>
                    <strong>{penerimaNama}</strong>
                    {rekanan?.noRekening
                      ? ` · ${rekanan.bankName} No. Rek ${rekanan.noRekening}`
                      : pegawai?.noRekening
                        ? ` · ${pegawai.bankName} No. Rek ${pegawai.noRekening}`
                        : ''}
                  </td>
                </tr>
                <tr>
                  <td>Bruto / Potongan Pajak / Netto</td>
                  <td className="font-mono tabular-nums">
                    Bruto: <strong>{formatRupiah(tx.nominalBruto)}</strong> · Potongan Pajak:{' '}
                    <strong>
                      {formatRupiah(
                        tx.nominalPpn + tx.nominalPph21 + tx.nominalPph22 + tx.nominalPph23
                      )}
                    </strong>{' '}
                    · Netto Dibayar: <strong>{formatRupiah(tx.nominalNetto)}</strong>
                  </td>
                </tr>
                <tr>
                  <td>Terbilang Netto</td>
                  <td className="italic">{terbilangRupiah(tx.nominalNetto)}</td>
                </tr>
              </tbody>
            </table>
            <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>Telah Diverifikasi &amp; Siap Bayar,</p>
                  <p className="font-semibold">Bendahara BOSP</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaBendahara}</p>
                  <p className="font-mono">NIP. {nipBendahara}</p>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p>
                    {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                  </p>
                  <p className="font-semibold">Kepala Sekolah selaku Pengguna Anggaran</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN G: DAFTAR PENERIMAAN HONORARIUM */}
      {shouldShow('honorarium') &&
        (!tx ? (
          renderTxNotice('Daftar Penerimaan Honorarium')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                DAFTAR PENERIMAAN HONORARIUM (GTT / PTT / NARASUMBER)
              </h3>
              <p className="text-[11px] text-slate-700">
                Kegiatan: {tx.uraianKegiatan} · {tx.tahapBosp} TA {tx.tahunAnggaran}
              </p>
            </div>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '5%' }}>No</th>
                  <th style={{ width: '21%' }}>Nama Penerima</th>
                  <th style={{ width: '14%' }}>Jabatan/Tugas</th>
                  <th style={{ width: '10%' }}>Jml Jam/Bln</th>
                  <th style={{ width: '12%' }}>Honor Satuan</th>
                  <th style={{ width: '12%' }}>Jumlah Bruto</th>
                  <th style={{ width: '10%' }}>PPh 21</th>
                  <th style={{ width: '11%' }}>Diterima Bersih</th>
                  <th style={{ width: '10%' }}>No. Rek / TTD</th>
                </tr>
              </thead>
              <tbody>
                {tx.honorariumRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-slate-500">
                      Belum ada daftar penerima honorarium pada transaksi ini.
                    </td>
                  </tr>
                ) : (
                  <>
                    {tx.honorariumRows.map((row, idx) => {
                      const qty = parseQuantityFromVolumeLabel(row.volumeLabel);
                      const satuan =
                        row.honorSatuan && row.honorSatuan > 0
                          ? row.honorSatuan
                          : Math.round(row.jumlahBruto / qty);
                      return (
                        <tr key={row.id}>
                          <td className="text-center font-mono">{idx + 1}</td>
                          <td>
                            <strong>{row.nama}</strong>
                            <div className="text-[10px] font-mono text-slate-600">
                              {row.nipNuptk || '-'}
                            </div>
                          </td>
                          <td>
                            {row.jabatan} ({row.golongan})
                          </td>
                          <td>{row.volumeLabel}</td>
                          <td className="text-right font-mono tabular-nums">
                            {formatRupiah(satuan)}
                          </td>
                          <td className="text-right font-mono tabular-nums">
                            {formatRupiah(row.jumlahBruto)}
                          </td>
                          <td className="text-right font-mono tabular-nums">
                            {formatRupiah(row.potonganPph21)} ({row.tarifPph21Persen}%)
                          </td>
                          <td className="text-right font-mono tabular-nums font-bold">
                            {formatRupiah(row.jumlahNetto)}
                          </td>
                          <td className="text-[10px] font-mono">
                            {row.noRekening || `${idx + 1}. _____`}
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td colSpan={5} className="text-right font-bold">
                        TOTAL PENERIMAAN HONORARIUM
                      </td>
                      <td className="text-right font-bold font-mono tabular-nums">
                        {formatRupiah(
                          tx.honorariumRows.reduce((s, r) => s + r.jumlahBruto, 0)
                        )}
                      </td>
                      <td className="text-right font-bold font-mono tabular-nums">
                        {formatRupiah(
                          tx.honorariumRows.reduce((s, r) => s + r.potonganPph21, 0)
                        )}
                      </td>
                      <td className="text-right font-bold font-mono tabular-nums">
                        {formatRupiah(
                          tx.honorariumRows.reduce((s, r) => s + r.jumlahNetto, 0)
                        )}
                      </td>
                      <td />
                    </tr>
                  </>
                )}
              </tbody>
            </table>
            <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>Menyetujui,</p>
                  <p className="font-semibold">Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p>
                    {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                  </p>
                  <p className="font-semibold">Bendahara BOSP</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaBendahara}</p>
                  <p className="font-mono">NIP. {nipBendahara}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* DOKUMEN H: SURAT TUGAS, LEMBAR SPPD (KOLOM I-V) & RINCIAN BIAYA (3 HALAMAN) */}
      {shouldShow('sppd') &&
        (!tx ? (
          renderTxNotice('Surat Tugas & SPPD')
        ) : (
          <>
            {/* Halaman 1: Surat Tugas */}
            <div className={sheetClass}>
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="text-center space-y-0.5">
                <h3 className="text-sm font-bold uppercase underline text-[#0F294A]">SURAT TUGAS</h3>
                <p className="font-mono text-[11px]">
                  Nomor: {tx.suratTugasNo || `094/${tx.nomorBukti}/ST/${tx.tahunAnggaran}`}
                </p>
              </div>
              <p className="text-justify leading-relaxed">
                Kepala <strong>{namaSekolah}</strong> dengan ini menugaskan kepada:
              </p>
              <table className="doc-table">
                <tbody>
                  <tr>
                    <td style={{ width: '32%' }}>Nama / NIP</td>
                    <td>
                      <strong>{tx.sppdDetail?.namaPegawai || penerimaNama}</strong> (NIP.{' '}
                      <span className="font-mono">{tx.sppdDetail?.nipPegawai || '-'}</span>)
                    </td>
                  </tr>
                  <tr>
                    <td>Pangkat / Golongan / Jabatan</td>
                    <td>
                      {tx.sppdDetail?.pangkatGolongan || '-'} /{' '}
                      {tx.sppdDetail?.jabatan || 'Pegawai'}
                    </td>
                  </tr>
                  <tr>
                    <td>Maksud Perjalanan Dinas</td>
                    <td>{tx.sppdDetail?.maksudPerjalanan || tx.uraianKegiatan}</td>
                  </tr>
                  <tr>
                    <td>Tempat Tujuan</td>
                    <td>
                      {tx.sppdDetail?.instansiTujuan ||
                        tx.sppdDetail?.tempatTujuan ||
                        'Instansi Tujuan'}
                    </td>
                  </tr>
                  <tr>
                    <td>Tanggal Berangkat – Kembali</td>
                    <td className="font-mono">
                      {formatIndonesianDate(tx.sppdDetail?.tanggalBerangkat || tx.tanggalTransaksi)}{' '}
                      s.d.{' '}
                      {formatIndonesianDate(tx.sppdDetail?.tanggalKembali || tx.tanggalTransaksi)} (
                      {tx.sppdDetail?.lamaHari || 1} hari)
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="text-justify leading-relaxed">
                Demikian Surat Tugas ini diberikan untuk dilaksanakan dengan penuh tanggung jawab
                serta melaporkan hasilnya setelah kembali.
              </p>
              <div className="pt-6 flex justify-end text-center text-xs print-avoid-break">
                <div className="w-64 space-y-12">
                  <div>
                    <p>
                      Ditetapkan di {kota}, {formatIndonesianDate(tx.tanggalTransaksi)}
                    </p>
                    <p className="font-semibold">Kepala Sekolah</p>
                  </div>
                  <div>
                    <p className="font-bold underline">{namaKepsek}</p>
                    <p className="font-mono">NIP. {nipKepsek}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Halaman 2: Lembar SPPD Resmi (Kolom I s.d. V) */}
            <div className={sheetClass}>
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="text-center space-y-0.5">
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                  SURAT PERJALANAN DINAS (SPPD) — LEMBAR KENDALI (I s.d. V)
                </h3>
                <p className="font-mono text-[11px]">
                  Nomor: {tx.sppdNo || `094/${tx.nomorBukti}/SPPD/${tx.tahunAnggaran}`}
                </p>
              </div>
              <table className="doc-table">
                <tbody>
                  <tr>
                    <td style={{ width: '50%' }}>
                      <strong>I.</strong> Berangkat dari: {tx.sppdDetail?.tempatBerangkat || kota}
                      <br />
                      Ke: {tx.sppdDetail?.instansiTujuan || tx.sppdDetail?.tempatTujuan || 'Tujuan'}
                      <br />
                      Pada tanggal:{' '}
                      {formatIndonesianDate(tx.sppdDetail?.tanggalBerangkat || tx.tanggalTransaksi)}
                      <div className="pt-8 text-center">
                        <p>Kepala {namaSekolah}</p>
                        <p className="pt-8 font-bold underline">{namaKepsek}</p>
                        <p className="font-mono text-[10px]">NIP. {nipKepsek}</p>
                      </div>
                    </td>
                    <td style={{ width: '50%' }}>
                      Pelaksana: <strong>{tx.sppdDetail?.namaPegawai || penerimaNama}</strong>
                      <br />
                      NIP: <span className="font-mono">{tx.sppdDetail?.nipPegawai || '-'}</span>
                      <br />
                      Alat Angkut: {tx.sppdDetail?.alatAngkut || 'Kendaraan Umum'}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>II.</strong> Tiba di:{' '}
                      {tx.sppdDetail?.instansiTujuan || 'Instansi Tujuan'}
                      <br />
                      Pada tanggal:{' '}
                      {formatIndonesianDate(tx.sppdDetail?.tanggalBerangkat || tx.tanggalTransaksi)}
                      <div className="pt-6 text-center">
                        <p>{tx.sppdDetail?.pejabatTujuanJabatan || 'Pejabat Instansi Tujuan'}</p>
                        <p className="text-[10px] text-slate-500">(Tanda Tangan &amp; Stempel)</p>
                        <p className="pt-8 font-bold underline">
                          {tx.sppdDetail?.pejabatTujuanNama || '____________________'}
                        </p>
                      </div>
                    </td>
                    <td>
                      Berangkat dari: {tx.sppdDetail?.instansiTujuan || 'Instansi Tujuan'}
                      <br />
                      Ke: {tx.sppdDetail?.tempatBerangkat || kota}
                      <br />
                      Pada tanggal:{' '}
                      {formatIndonesianDate(tx.sppdDetail?.tanggalKembali || tx.tanggalTransaksi)}
                      <div className="pt-6 text-center">
                        <p>{tx.sppdDetail?.pejabatTujuanJabatan || 'Pejabat Instansi Tujuan'}</p>
                        <p className="text-[10px] text-slate-500">(Tanda Tangan &amp; Stempel)</p>
                        <p className="pt-8 font-bold underline">
                          {tx.sppdDetail?.pejabatTujuanNama || '____________________'}
                        </p>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>III.</strong> Tiba di: - (Transit / Tujuan Lanjutan)
                      <br />
                      Pada tanggal: -
                    </td>
                    <td>
                      Berangkat dari: -
                      <br />
                      Ke: -
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>IV.</strong> Tiba kembali di:{' '}
                      {tx.sppdDetail?.tempatBerangkat || namaSekolah}
                      <br />
                      Pada tanggal:{' '}
                      {formatIndonesianDate(tx.sppdDetail?.tanggalKembali || tx.tanggalTransaksi)}
                    </td>
                    <td>
                      Telah diperiksa dengan keterangan bahwa perjalanan tersebut benar dilakukan
                      atas perintah pejabat dan semata-mata untuk kepentingan dinas.
                      <div className="pt-6 text-center">
                        <p>Kepala {namaSekolah}</p>
                        <p className="pt-8 font-bold underline">{namaKepsek}</p>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={2}>
                      <strong>V. Catatan Lain-Lain / Perhatian:</strong> Pejabat yang menerbitkan
                      SPPD, pegawai yang melakukan perjalanan dinas, dan bendahara bertanggung jawab
                      atas kebenaran dokumen perjalanan dinas sesuai ketentuan BOSP.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Halaman 3: Rincian Biaya Perjalanan Dinas */}
            <div className={sheetClass}>
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="text-center space-y-0.5">
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                  RINCIAN BIAYA PERJALANAN DINAS (SPPD)
                </h3>
                <p className="font-mono text-[11px]">
                  Lampiran SPPD Nomor: {tx.sppdNo || `094/${tx.nomorBukti}/SPPD/${tx.tahunAnggaran}`}
                </p>
              </div>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: '8%' }}>No</th>
                    <th style={{ width: '44%' }}>Perincian Biaya</th>
                    <th style={{ width: '24%' }}>Perhitungan</th>
                    <th style={{ width: '24%' }}>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="text-center font-mono">1</td>
                    <td>Uang Harian Perjalanan Dinas</td>
                    <td className="font-mono tabular-nums">
                      {tx.sppdDetail?.lamaHari || 1} hari ×{' '}
                      {formatRupiah(tx.sppdDetail?.uangHarianPerHari || 0)}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(
                        (tx.sppdDetail?.lamaHari || 1) * (tx.sppdDetail?.uangHarianPerHari || 0)
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="text-center font-mono">2</td>
                    <td>Biaya Transportasi (PP)</td>
                    <td>Tiket / BBM / Angkutan</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(tx.sppdDetail?.biayaTransport || 0)}
                    </td>
                  </tr>
                  <tr>
                    <td className="text-center font-mono">3</td>
                    <td>Biaya Penginapan &amp; Akomodasi</td>
                    <td>Sesuai Bukti Riil</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(
                        (tx.sppdDetail?.biayaPenginapan || 0) + (tx.sppdDetail?.biayaLainnya || 0)
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="text-right font-bold">
                      TOTAL BIAYA PERJALANAN DINAS
                    </td>
                    <td className="text-right font-bold font-mono tabular-nums">
                      {formatRupiah(tx.nominalBruto)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="italic">
                      Terbilang: <strong>{terbilangRupiah(tx.nominalBruto)}</strong>
                    </td>
                  </tr>
                </tbody>
              </table>
              <footer className="pt-4 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
                <div className="space-y-12">
                  <div>
                    <p>Telah Dibayar Sejumlah,</p>
                    <p className="font-semibold">Bendahara BOSP</p>
                  </div>
                  <div>
                    <p className="font-bold underline">{namaBendahara}</p>
                    <p className="font-mono">NIP. {nipBendahara}</p>
                  </div>
                </div>
                <div className="space-y-12">
                  <div>
                    <p>Telah Menerima Jumlah Uang Sebesar Tersebut,</p>
                    <p className="font-semibold">Pelaksana SPPD</p>
                  </div>
                  <div>
                    <p className="font-bold underline">{tx.sppdDetail?.namaPegawai || penerimaNama}</p>
                    <p className="font-mono">NIP. {tx.sppdDetail?.nipPegawai || '-'}</p>
                  </div>
                </div>
              </footer>
            </div>
          </>
        ))}

      {/* DOKUMEN I: DAFTAR HADIR, NOTULEN & FOTO DOKUMENTASI KEGIATAN */}
      {shouldShow('kegiatan') &&
        (!tx ? (
          renderTxNotice('Daftar Hadir, Notulen & Dokumentasi')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                DAFTAR HADIR, NOTULEN &amp; DOKUMENTASI KEGIATAN
              </h3>
              <p className="text-[11px] font-semibold">
                {tx.kegiatanRapat?.judulKegiatan || tx.uraianKegiatan}
              </p>
              <p className="text-[10px] text-slate-600">
                {tx.kegiatanRapat?.hariTanggal || formatIndonesianDate(tx.tanggalTransaksi)} ·{' '}
                {tx.kegiatanRapat?.waktuTempat || namaSekolah}
              </p>
            </div>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '8%' }}>No</th>
                  <th style={{ width: '40%' }}>Nama Peserta</th>
                  <th style={{ width: '32%' }}>Unsur / Jabatan</th>
                  <th style={{ width: '20%' }}>Tanda Tangan</th>
                </tr>
              </thead>
              <tbody>
                {(tx.kegiatanRapat?.daftarHadir && tx.kegiatanRapat.daftarHadir.length > 0
                  ? tx.kegiatanRapat.daftarHadir
                  : [
                      { id: 'dh-1', nama: namaKepsek, jabatanUnsur: 'Kepala Sekolah' },
                      { id: 'dh-2', nama: namaBendahara, jabatanUnsur: 'Bendahara BOSP' },
                    ]
                ).map((peserta, idx) => (
                  <tr key={peserta.id}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>{peserta.nama}</td>
                    <td>{peserta.jabatanUnsur}</td>
                    <td className="font-mono text-[10px]">{idx + 1}. ___________</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border border-slate-300 rounded p-3 space-y-1">
              <h4 className="font-bold text-[#0F294A]">Notulen / Resume Rapat:</h4>
              <p className="whitespace-pre-line text-xs">
                {tx.kegiatanRapat?.agendaNotulen ||
                  `Pelaksanaan kegiatan ${tx.uraianKegiatan} berjalan lancar, tertib, dan sesuai RKAS.`}
              </p>
              {tx.kegiatanRapat?.hasilKeputusan && (
                <p className="pt-1 text-xs">
                  <strong>Hasil / Kesepakatan:</strong> {tx.kegiatanRapat.hasilKeputusan}
                </p>
              )}
            </div>
            <div className="space-y-2 pt-2">
              <h4 className="font-bold text-[#0F294A]">Lampiran Foto Dokumentasi Kegiatan:</h4>
              {tx.dokumentasiPhotos.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {tx.dokumentasiPhotos.map((ph) => (
                    <div
                      key={ph.id}
                      className="border border-slate-300 rounded p-2 text-center space-y-1"
                    >
                      <img
                        src={ph.dataUrl}
                        alt={ph.caption || 'Dokumentasi Kegiatan'}
                        className="max-h-40 w-full object-contain mx-auto"
                      />
                      <p className="text-[10px] text-slate-600">{ph.caption || 'Dokumentasi SPJ'}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-28 border border-dashed border-slate-400 rounded flex items-center justify-center text-[10px] text-slate-500">
                    Kotak Lampiran Foto Kegiatan 1
                  </div>
                  <div className="h-28 border border-dashed border-slate-400 rounded flex items-center justify-center text-[10px] text-slate-500">
                    Kotak Lampiran Foto Kegiatan 2
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
    </>
  );

  return (
    <div className="space-y-6">
      {isAuditFullOrder ? (
        <>
          {renderCoverPengantar()}
          {renderSptjm()}
          {renderRealisasi()}
          {renderBku()}
          {renderBukuPembantu()}
          {renderBaKas()}
          {renderTransactionDocs()}
        </>
      ) : (
        <>
          {shouldShow('cover_pengantar') && renderCoverPengantar()}
          {renderTransactionDocs()}
          {shouldShow('bku') && renderBku()}
          {shouldShow('buku_pembantu') && renderBukuPembantu()}
          {shouldShow('ba_kas') && renderBaKas()}
          {shouldShow('realisasi') && renderRealisasi()}
          {shouldShow('sptjm') && renderSptjm()}
        </>
      )}
    </div>
  );
};
