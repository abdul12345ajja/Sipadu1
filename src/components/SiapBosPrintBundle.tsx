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
  const namaSekolah = blankOr(workspace.profile.namaSekolah, schoolSettings.namaSekolah || 'SATUAN PENDIDIKAN');
  const alamat = blankOr(workspace.profile.alamatSekolah, schoolSettings.alamatSekolah || 'Alamat Sekolah');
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
          <img src={kopSurat.logoKiriDataUrl} alt="Logo Daerah" className="max-h-14 max-w-14 object-contain" />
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
          <img src={kopSurat.logoKananDataUrl} alt="Logo Sekolah" className="max-h-14 max-w-14 object-contain" />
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
  const kota = blankOr(p.kotaKabupaten, schoolSettings.kotaTempatCetak || 'Kota/Kabupaten');
  const namaKepsek = blankOr(p.namaKepalaSekolah, schoolSettings.namaKepalaSekolah || '____________________');
  const nipKepsek = blankOr(p.nipKepalaSekolah, schoolSettings.nipKepalaSekolah || '—');
  const namaBendahara = blankOr(p.namaBendahara, '____________________');
  const nipBendahara = blankOr(p.nipBendahara, '—');
  const namaPengurusBarang = blankOr(p.namaPengurusBarang, namaBendahara);
  const nipPengurusBarang = blankOr(p.nipPengurusBarang, '—');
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
      if (kind === 'kegiatan') return Boolean(tx && (tx.jenisTransaksi === 'KEGIATAN_RAPAT' || tx.dokumentasiPhotos.length > 0));
      return true;
    }
    if (docKind === 'bundle_tx' && tx) {
      if (kind === 'kuitansi' || kind === 'spmu') return true;
      if (kind === 'spk' || kind === 'faktur' || kind === 'bapb' || kind === 'bast') {
        return tx.jenisTransaksi === 'BELANJA_BARANG' || tx.jenisTransaksi === 'JASA_PEMELIHARAAN' || tx.rincianItems.length > 0;
      }
      if (kind === 'honorarium') return tx.jenisTransaksi === 'HONORARIUM' || tx.honorariumRows.length > 0;
      if (kind === 'sppd') return tx.jenisTransaksi === 'PERJALANAN_DINAS';
      if (kind === 'kegiatan') {
        return tx.jenisTransaksi === 'KEGIATAN_RAPAT' || Boolean(tx.kegiatanRapat) || tx.dokumentasiPhotos.length > 0;
      }
      return false;
    }
    return false;
  };

  const renderTxNotice = (label: string) => (
    <div className={sheetClass}>
      <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
      <div className="py-12 text-center text-slate-500">
        Pilih atau simpan minimal satu transaksi di Tab <strong>Input Transaksi Tunggal</strong> untuk
        mencetak <strong>{label}</strong>.
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 15. COVER SPJ, SURAT PENGANTAR & LEMBAR PENGESAHAN */}
      {shouldShow('cover_pengantar') && (
        <>
          <div className={`${sheetClass} flex flex-col justify-between`}>
            <div className="space-y-6 text-center pt-6">
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="py-12 space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
                  DOKUMEN PERTANGGUNGJAWABAN KEUANGAN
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
                  <strong className="text-right">{blankOr(p.namaSekolah, schoolSettings.namaSekolah)}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">NPSN</span>
                  <strong className="font-mono">{blankOr(p.npsn, schoolSettings.npsn)}</strong>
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
              <p className="font-bold uppercase text-[#0F294A]">
                {blankOr(p.namaSekolah, schoolSettings.namaSekolah)}
              </p>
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
                      {tx?.suratPengantarNo || `900/001/SPJ-BOS/${p.kodeSingkatSurat || 'SEK'}/${p.tahunAnggaran}`}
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
                    <td className="font-semibold">Penyampaian Laporan SPJ Dana BOSP {p.tahapAktif} TA {p.tahunAnggaran}</td>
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
                Kepada Yth.<br />
                <strong>Tim Manajemen BOSP Dinas Pendidikan {kota}</strong>
                <br />
                di Tempat
              </p>
              <p className="text-justify">
                Dengan hormat, bersama ini kami sampaikan berkas Laporan Pertanggungjawaban (SPJ)
                Penggunaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) {p.tahapAktif} Tahun
                Anggaran {p.tahunAnggaran} pada {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} (NPSN{' '}
                {blankOr(p.npsn, schoolSettings.npsn)}) dengan rincian realisasi sebesar{' '}
                <strong className="font-mono">{formatRupiah(ledgers.summary.totalBelanjaBruto)}</strong> (
                <em>{terbilangRupiah(ledgers.summary.totalBelanjaBruto)}</em>).
              </p>
              <p className="text-justify">
                Seluruh dokumen bukti pengeluaran, perpajakan, BKU, berita acara pemeriksaan kas, serta
                SPTJM telah disusun sesuai ketentuan pengelolaan Dana BOSP yang berlaku.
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
                    <p className="font-bold underline">{blankOr(p.namaKomiteSekolah, '____________________')}</p>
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
      )}

      {/* 1. KUITANSI DINAS / BUKTI PENGELUARAN KAS */}
      {shouldShow('kuitansi') &&
        (!tx ? (
          renderTxNotice('Kuitansi Dinas')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="flex justify-between items-start border-b border-slate-300 pb-2">
              <div>
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                  KUITANSI / BUKTI PENGELUARAN KAS BOSP
                </h3>
                <p className="text-[11px] text-slate-600">
                  Sumber Dana: BOSP {tx.tahapBosp} · Tahun Anggaran {tx.tahunAnggaran}
                </p>
              </div>
              <div className="text-right text-[11px] font-mono">
                <p>No. Bukti: <strong>{tx.nomorBukti}</strong></p>
                <p>Kode Rek: <strong>{tx.kodeRekening || '-'}</strong></p>
              </div>
            </div>

            <table className="w-full text-xs border-collapse">
              <tbody>
                <tr>
                  <td className="py-1.5 w-44 font-semibold">Sudah Terima Dari</td>
                  <td className="py-1.5 w-4">:</td>
                  <td className="py-1.5">
                    Bendahara Dana BOSP {blankOr(p.namaSekolah, schoolSettings.namaSekolah)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Uang Sebanyak</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 bg-slate-100 px-2 font-bold italic">
                    # {terbilangRupiah(tx.nominalBruto)} #
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Untuk Pembayaran</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5">
                    {tx.uraianKegiatan} ({tx.komponenBosp})
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold">Dibayarkan Kepada</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 font-semibold">{penerimaNama}</td>
                </tr>
              </tbody>
            </table>

            <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500 block">Jumlah Bruto</span>
                <strong className="font-mono tabular-nums">{formatRupiah(tx.nominalBruto)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">PPN ({tx.modePpn === 'BEBAS' ? 0 : tx.ppnRate}%)</span>
                <strong className="font-mono tabular-nums">{formatRupiah(tx.nominalPpn)}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">PPh (21/22/23)</span>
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
                TERBILANG: {formatRupiah(tx.nominalBruto)}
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
                  <p>Setuju Dibayar,</p>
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
                  <p>{rekanan?.noKtp ? `NIK. ${rekanan.noKtp}` : 'Tanda Tangan / Stempel'}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* 6. SURAT PERINTAH MEMBAYAR (SPMU) */}
      {shouldShow('spmu') &&
        (!tx ? (
          renderTxNotice('Surat Perintah Membayar (SPMU)')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                SURAT PERINTAH MEMBAYAR / OTORISASI PENCAIRAN DANA BOSP
              </h3>
              <p className="font-mono text-[11px]">
                Nomor: SPMU/{tx.nomorBukti} · Tanggal: {formatIndonesianDate(tx.tanggalTransaksi)}
              </p>
            </div>
            <table className="doc-table">
              <tbody>
                <tr>
                  <td style={{ width: '34%' }}>Satuan Pendidikan / NPSN</td>
                  <td>
                    {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} (NPSN{' '}
                    {blankOr(p.npsn, schoolSettings.npsn)})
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
                  <td>Nominal Bruto / Netto Transfer</td>
                  <td className="font-mono tabular-nums">
                    Bruto: <strong>{formatRupiah(tx.nominalBruto)}</strong> · Potongan/Pungutan Pajak:{' '}
                    <strong>
                      {formatRupiah(tx.nominalPpn + tx.nominalPph21 + tx.nominalPph22 + tx.nominalPph23)}
                    </strong>{' '}
                    · Netto: <strong>{formatRupiah(tx.nominalNetto)}</strong>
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
                  <p>Telah Diverifikasi,</p>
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
                  <p className="font-semibold">Kuasa Pengguna / Kepala Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaKepsek}</p>
                  <p className="font-mono">NIP. {nipKepsek}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* 2. SURAT PESANAN / SPK */}
      {shouldShow('spk') &&
        (!tx ? (
          renderTxNotice('Surat Pesanan / SPK')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                SURAT PESANAN / SURAT PERINTAH KERJA (SPK)
              </h3>
              <p className="font-mono text-[11px]">
                Nomor: {tx.spkNo || `027/${tx.nomorBukti}/SPK-BOS/${tx.tahunAnggaran}`}
              </p>
            </div>
            <p className="text-justify leading-relaxed">
              Yang bertanda tangan di bawah ini, Kepala {blankOr(p.namaSekolah, schoolSettings.namaSekolah)},
              memerintahkan/memesan pekerjaan/barang kepada{' '}
              <strong>{rekanan?.namaToko || penerimaNama}</strong> ({rekanan?.alamat || 'Alamat Rekanan'})
              untuk keperluan <strong>{tx.uraianKegiatan}</strong> dengan rincian sebagai berikut:
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '7%' }}>No</th>
                  <th style={{ width: '43%' }}>Uraian Barang / Jasa &amp; Spesifikasi</th>
                  <th style={{ width: '14%' }}>Volume</th>
                  <th style={{ width: '18%' }}>Harga Satuan</th>
                  <th style={{ width: '18%' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {(tx.rincianItems.length > 0
                  ? tx.rincianItems
                  : [
                      {
                        id: 'fallback',
                        namaBarang: tx.uraianKegiatan,
                        spesifikasi: tx.komponenBosp,
                        qty: 1,
                        satuan: 'Paket',
                        hargaSatuan: tx.nominalBruto,
                        jumlah: tx.nominalBruto,
                      },
                    ]
                ).map((item, idx) => (
                  <tr key={item.id}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>
                      <strong>{item.namaBarang}</strong>
                      {item.spesifikasi ? <div className="text-[10px] text-slate-600">{item.spesifikasi}</div> : null}
                    </td>
                    <td className="font-mono tabular-nums">
                      {item.qty} {item.satuan}
                    </td>
                    <td className="text-right font-mono tabular-nums">{formatRupiah(item.hargaSatuan)}</td>
                    <td className="text-right font-mono tabular-nums">{formatRupiah(item.jumlah)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={4} className="text-right font-bold">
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

      {/* 3. FAKTUR / NOTA RINCIAN BARANG */}
      {shouldShow('faktur') &&
        (!tx ? (
          renderTxNotice('Faktur / Nota Rincian Barang')
        ) : (
          <div className={sheetClass}>
            <header className="border-b-2 border-slate-800 pb-3 flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold uppercase text-slate-900">
                  {rekanan?.namaToko || 'TOKO / PENYEDIA BARANG & JASA'}
                </h3>
                <p className="text-[11px] text-slate-600">{rekanan?.alamat || 'Alamat Penyedia'}</p>
                {rekanan?.npwp && <p className="text-[11px] font-mono">NPWP: {rekanan.npwp}</p>}
              </div>
              <div className="text-right">
                <h4 className="text-sm font-bold uppercase text-[#0F294A]">FAKTUR / NOTA PENJUALAN</h4>
                <p className="text-[11px] font-mono">No: FKT-{tx.nomorBukti}</p>
                <p className="text-[11px]">Tanggal: {formatIndonesianDate(tx.tanggalTransaksi)}</p>
              </div>
            </header>
            <p className="text-xs">
              Kepada Yth: <strong>{blankOr(p.namaSekolah, schoolSettings.namaSekolah)}</strong> (
              {blankOr(p.alamatSekolah, schoolSettings.alamatSekolah)})
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '7%' }}>No</th>
                  <th style={{ width: '45%' }}>Nama Barang / Jasa</th>
                  <th style={{ width: '12%' }}>Qty</th>
                  <th style={{ width: '18%' }}>Harga</th>
                  <th style={{ width: '18%' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {(tx.rincianItems.length > 0
                  ? tx.rincianItems
                  : [
                      {
                        id: 'f-1',
                        namaBarang: tx.uraianKegiatan,
                        spesifikasi: '',
                        qty: 1,
                        satuan: 'Paket',
                        hargaSatuan: tx.nominalBruto,
                        jumlah: tx.nominalBruto,
                      },
                    ]
                ).map((item, idx) => (
                  <tr key={`fkt-${item.id}`}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>{item.namaBarang}</td>
                    <td className="font-mono tabular-nums">
                      {item.qty} {item.satuan}
                    </td>
                    <td className="text-right font-mono tabular-nums">{formatRupiah(item.hargaSatuan)}</td>
                    <td className="text-right font-mono tabular-nums">{formatRupiah(item.jumlah)}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={4} className="text-right font-bold">
                    TOTAL FAKTUR (DPP {formatRupiah(tx.nominalDpp)} + PPN {formatRupiah(tx.nominalPpn)})
                  </td>
                  <td className="text-right font-bold font-mono tabular-nums">
                    {formatRupiah(tx.nominalBruto)}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="pt-4 flex justify-end text-center text-xs print-avoid-break">
              <div className="w-56 space-y-12">
                <div>
                  <p>Hormat Kami,</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Penyedia'}</p>
                </div>
                <p className="font-bold underline">{rekanan?.namaPemilik || penerimaNama}</p>
              </div>
            </div>
          </div>
        ))}

      {/* 4. BERITA ACARA PEMERIKSAAN BARANG (BAPB) */}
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
              Pada tanggal <strong>{formatIndonesianDate(tx.tanggalTransaksi)}</strong>, Pengurus /
              Panitia Pemeriksa Barang {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} telah
              memeriksa kelengkapan, spesifikasi, dan kondisi barang/jasa yang diserahkan oleh{' '}
              <strong>{rekanan?.namaToko || penerimaNama}</strong> sesuai SPK Nomor{' '}
              <span className="font-mono">{tx.spkNo || tx.nomorBukti}</span> untuk kegiatan{' '}
              <strong>{tx.uraianKegiatan}</strong>, dengan hasil dinyatakan{' '}
              <strong>BAIK, LENGKAP, dan SESUAI PESANAN</strong>.
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '8%' }}>No</th>
                  <th style={{ width: '48%' }}>Nama Barang / Jasa</th>
                  <th style={{ width: '18%' }}>Jumlah</th>
                  <th style={{ width: '26%' }}>Hasil Pemeriksaan</th>
                </tr>
              </thead>
              <tbody>
                {(tx.rincianItems.length > 0
                  ? tx.rincianItems
                  : [{ id: 'b-1', namaBarang: tx.uraianKegiatan, qty: 1, satuan: 'Paket' }]
                ).map((item, idx) => (
                  <tr key={`bapb-${item.id}`}>
                    <td className="text-center font-mono">{idx + 1}</td>
                    <td>{item.namaBarang}</td>
                    <td className="font-mono tabular-nums">
                      {item.qty} {item.satuan}
                    </td>
                    <td>Baik &amp; Sesuai Spesifikasi</td>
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
                  <p>Pemeriksa / Pengurus Barang,</p>
                  <p className="font-semibold">Tim Pemeriksa Sekolah</p>
                </div>
                <div>
                  <p className="font-bold underline">{namaPengurusBarang}</p>
                  <p className="font-mono">NIP. {nipPengurusBarang}</p>
                </div>
              </div>
            </footer>
          </div>
        ))}

      {/* 5. BERITA ACARA SERAH TERIMA (BAST) */}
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
              Pada tanggal <strong>{formatIndonesianDate(tx.tanggalTransaksi)}</strong>, telah dilakukan
              serah terima barang/hasil pekerjaan untuk kegiatan <strong>{tx.uraianKegiatan}</strong>{' '}
              senilai <strong className="font-mono">{formatRupiah(tx.nominalBruto)}</strong> (
              <em>{terbilangRupiah(tx.nominalBruto)}</em>) antara{' '}
              <strong>{rekanan?.namaPemilik || penerimaNama}</strong> ({rekanan?.namaToko || 'Penyedia'})
              sebagai <strong>PIHAK KESATU</strong> kepada <strong>{namaKepsek}</strong> (Kepala{' '}
              {blankOr(p.namaSekolah, schoolSettings.namaSekolah)}) sebagai{' '}
              <strong>PIHAK KEDUA</strong> dalam keadaan baik dan lengkap.
            </p>
            <footer className="pt-6 grid grid-cols-2 gap-8 text-center text-xs print-avoid-break">
              <div className="space-y-12">
                <div>
                  <p>PIHAK KESATU (Yang Menyerahkan)</p>
                  <p className="font-semibold">{rekanan?.namaToko || 'Penyedia'}</p>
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

      {/* 7. DAFTAR PENERIMAAN HONORARIUM */}
      {shouldShow('honorarium') &&
        (!tx ? (
          renderTxNotice('Daftar Penerimaan Honorarium')
        ) : (
          <div className={sheetClass}>
            <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                DAFTAR PENERIMAAN HONORARIUM DANA BOSP
              </h3>
              <p className="text-[11px] text-slate-700">
                Kegiatan: {tx.uraianKegiatan} · {tx.tahapBosp} TA {tx.tahunAnggaran}
              </p>
            </div>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '6%' }}>No</th>
                  <th style={{ width: '24%' }}>Nama / NIP-NUPTK</th>
                  <th style={{ width: '16%' }}>Jabatan / Gol</th>
                  <th style={{ width: '11%' }}>Volume</th>
                  <th style={{ width: '13%' }}>Bruto</th>
                  <th style={{ width: '12%' }}>PPh 21</th>
                  <th style={{ width: '13%' }}>Netto</th>
                  <th style={{ width: '10%' }}>TTD/Rek</th>
                </tr>
              </thead>
              <tbody>
                {tx.honorariumRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-slate-500">
                      Belum ada daftar penerima honorarium pada transaksi ini.
                    </td>
                  </tr>
                ) : (
                  tx.honorariumRows.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="text-center font-mono">{idx + 1}</td>
                      <td>
                        <strong>{row.nama}</strong>
                        <div className="text-[10px] font-mono text-slate-600">{row.nipNuptk || '-'}</div>
                      </td>
                      <td>
                        {row.jabatan} ({row.golongan})
                      </td>
                      <td>{row.volumeLabel}</td>
                      <td className="text-right font-mono tabular-nums">{formatRupiah(row.jumlahBruto)}</td>
                      <td className="text-right font-mono tabular-nums">
                        {formatRupiah(row.potonganPph21)} ({row.tarifPph21Persen}%)
                      </td>
                      <td className="text-right font-mono tabular-nums font-bold">
                        {formatRupiah(row.jumlahNetto)}
                      </td>
                      <td className="text-[10px] font-mono">{row.noRekening || `${idx + 1}. _____`}</td>
                    </tr>
                  ))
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

      {/* 8. SURAT TUGAS & SPPD (DEPAN - BELAKANG - RINCIAN BIAYA) */}
      {shouldShow('sppd') &&
        (!tx ? (
          renderTxNotice('Surat Tugas & SPPD')
        ) : (
          <>
            <div className={sheetClass}>
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="text-center space-y-0.5">
                <h3 className="text-sm font-bold uppercase underline text-[#0F294A]">SURAT TUGAS</h3>
                <p className="font-mono text-[11px]">
                  Nomor: {tx.suratTugasNo || `094/${tx.nomorBukti}/ST/${tx.tahunAnggaran}`}
                </p>
              </div>
              <p className="text-justify leading-relaxed">
                Kepala {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} menugaskan kepada:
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
                      {tx.sppdDetail?.pangkatGolongan || '-'} / {tx.sppdDetail?.jabatan || 'Pegawai'}
                    </td>
                  </tr>
                  <tr>
                    <td>Maksud Perjalanan Dinas</td>
                    <td>{tx.sppdDetail?.maksudPerjalanan || tx.uraianKegiatan}</td>
                  </tr>
                  <tr>
                    <td>Tujuan &amp; Waktu</td>
                    <td>
                      {tx.sppdDetail?.instansiTujuan || tx.sppdDetail?.tempatTujuan || 'Tempat Tujuan'} ·{' '}
                      {tx.sppdDetail?.tanggalBerangkat || tx.tanggalTransaksi} s.d.{' '}
                      {tx.sppdDetail?.tanggalKembali || tx.tanggalTransaksi} ({tx.sppdDetail?.lamaHari || 1}{' '}
                      hari)
                    </td>
                  </tr>
                </tbody>
              </table>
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

            <div className={sheetClass}>
              <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
              <div className="text-center space-y-0.5">
                <h3 className="text-sm font-bold uppercase text-[#0F294A]">
                  SURAT PERJALANAN DINAS (SPPD) &amp; RINCIAN BIAYA
                </h3>
                <p className="font-mono text-[11px]">
                  Nomor: {tx.sppdNo || `094/${tx.nomorBukti}/SPPD/${tx.tahunAnggaran}`}
                </p>
              </div>
              <table className="doc-table">
                <tbody>
                  <tr>
                    <td style={{ width: '36%' }}>Pejabat Memberi Perintah</td>
                    <td>Kepala {blankOr(p.namaSekolah, schoolSettings.namaSekolah)}</td>
                  </tr>
                  <tr>
                    <td>Pelaksana Perjalanan Dinas</td>
                    <td>
                      {tx.sppdDetail?.namaPegawai || penerimaNama} ({tx.sppdDetail?.jabatan || 'Pegawai'})
                    </td>
                  </tr>
                  <tr>
                    <td>Alat Angkut / Tempat Tujuan</td>
                    <td>
                      {tx.sppdDetail?.alatAngkut || 'Kendaraan Umum'} ·{' '}
                      {tx.sppdDetail?.tempatBerangkat || kota} →{' '}
                      {tx.sppdDetail?.tempatTujuan || 'Tujuan'}
                    </td>
                  </tr>
                  <tr>
                    <td>Visum Kedatangan (Halaman Belakang)</td>
                    <td>
                      Tiba di: {tx.sppdDetail?.instansiTujuan || 'Instansi Tujuan'} pada tanggal{' '}
                      {tx.sppdDetail?.tanggalBerangkat || tx.tanggalTransaksi}. Pejabat Tujuan:{' '}
                      <strong>{tx.sppdDetail?.pejabatTujuanNama || '____________________'}</strong> (
                      {tx.sppdDetail?.pejabatTujuanJabatan || 'Pejabat Setempat'}).
                    </td>
                  </tr>
                </tbody>
              </table>
              <h4 className="font-bold text-[#0F294A] pt-2">Rincian Biaya Perjalanan Dinas</h4>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Komponen Biaya</th>
                    <th>Perhitungan</th>
                    <th style={{ width: '24%' }}>Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Uang Harian</td>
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
                    <td>Biaya Transportasi PP</td>
                    <td>Tiket / BBM / Angkutan</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(tx.sppdDetail?.biayaTransport || 0)}
                    </td>
                  </tr>
                  <tr>
                    <td>Biaya Penginapan &amp; Lainnya</td>
                    <td>Akomodasi Resmi</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatRupiah(
                        (tx.sppdDetail?.biayaPenginapan || 0) + (tx.sppdDetail?.biayaLainnya || 0)
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="text-right font-bold">
                      TOTAL RINCIAN BIAYA SPPD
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
                    <p>Yang Menerima Biaya Perjalanan,</p>
                    <p className="font-semibold">Pelaksana SPPD</p>
                  </div>
                  <p className="font-bold underline">{tx.sppdDetail?.namaPegawai || penerimaNama}</p>
                </div>
              </footer>
            </div>
          </>
        ))}

      {/* 9. DAFTAR HADIR, NOTULEN & DOKUMENTASI FOTO */}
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
                {tx.kegiatanRapat?.waktuTempat || blankOr(p.namaSekolah, schoolSettings.namaSekolah)}
              </p>
            </div>
            <table className="doc-table">
              <thead>
                <tr>
                  <th style={{ width: '8%' }}>No</th>
                  <th style={{ width: '40%' }}>Nama Peserta</th>
                  <th style={{ width: '32%' }}>Jabatan / Unsur</th>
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
              <h4 className="font-bold text-[#0F294A]">Notulen / Resume Kegiatan:</h4>
              <p className="whitespace-pre-line text-xs">
                {tx.kegiatanRapat?.agendaNotulen ||
                  `Pelaksanaan kegiatan ${tx.uraianKegiatan} berjalan lancar dan sesuai jadwal.`}
              </p>
              {tx.kegiatanRapat?.hasilKeputusan && (
                <p className="pt-1 text-xs">
                  <strong>Hasil / Kesepakatan:</strong> {tx.kegiatanRapat.hasilKeputusan}
                </p>
              )}
            </div>
            {tx.dokumentasiPhotos.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="font-bold text-[#0F294A]">Foto Dokumentasi Kegiatan:</h4>
                <div className="grid grid-cols-2 gap-3">
                  {tx.dokumentasiPhotos.map((ph) => (
                    <div key={ph.id} className="border border-slate-300 rounded p-2 text-center space-y-1">
                      <img
                        src={ph.dataUrl}
                        alt={ph.caption || 'Dokumentasi Kegiatan'}
                        className="max-h-40 w-full object-contain mx-auto"
                      />
                      <p className="text-[10px] text-slate-600">{ph.caption || 'Dokumentasi SPJ'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

      {/* 10. BUKU KAS UMUM (BKU) */}
      {shouldShow('bku') && (
        <div className={sheetClass}>
          <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
          <div className="text-center space-y-0.5">
            <h3 className="text-sm font-bold uppercase text-[#0F294A]">
              BUKU KAS UMUM (BKU) DANA BOSP
            </h3>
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
      )}

      {/* 11. BUKU PEMBANTU KAS TUNAI, BANK & PAJAK */}
      {shouldShow('buku_pembantu') && (
        <div className={sheetClass}>
          <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
          <div className="text-center space-y-0.5">
            <h3 className="text-sm font-bold uppercase text-[#0F294A]">
              BUKU PEMBANTU KAS TUNAI, BANK, DAN PAJAK BOSP
            </h3>
            <p className="text-[11px] text-slate-600">Tahun Anggaran {p.tahunAnggaran}</p>
          </div>
          <h4 className="font-bold text-[#0F294A]">A. Buku Pembantu Pajak (PPN, PPh 21, PPh 22, PPh 23)</h4>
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
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="border border-slate-300 rounded p-3">
              <strong>Saldo Pembantu Kas Tunai:</strong>{' '}
              <span className="font-mono tabular-nums">{formatRupiah(ledgers.summary.saldoAkhirTunai)}</span>
            </div>
            <div className="border border-slate-300 rounded p-3">
              <strong>Saldo Pembantu Bank BOSP:</strong>{' '}
              <span className="font-mono tabular-nums">{formatRupiah(ledgers.summary.saldoAkhirBank)}</span>
            </div>
          </div>
        </div>
      )}

      {/* 12. BERITA ACARA PEMERIKSAAN KAS & PENUTUPAN KAS */}
      {shouldShow('ba_kas') && (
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
            Pada tanggal{' '}
            <strong>
              {formatIndonesianDate(
                selectedClosing?.tanggalPenutupan || new Date().toISOString().slice(0, 10)
              )}
            </strong>
            , Kepala {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} melakukan pemeriksaan kas
            terhadap pengurusan Dana BOSP oleh Bendahara BOSP ({namaBendahara}) dengan hasil:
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
      )}

      {/* 13. LAPORAN REALISASI PENGGUNAAN DANA PER KOMPONEN BOSP */}
      {shouldShow('realisasi') && (
        <div className={sheetClass}>
          <SheetKopHeader kopSurat={kopSurat} workspace={workspace} schoolSettings={schoolSettings} />
          <div className="text-center space-y-0.5">
            <h3 className="text-sm font-bold uppercase text-[#0F294A]">
              LAPORAN REALISASI PENGGUNAAN DANA BOSP PER KOMPONEN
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
      )}

      {/* 14. SPTJM (SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK) */}
      {shouldShow('sptjm') && (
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
                    {blankOr(p.namaSekolah, schoolSettings.namaSekolah)} / NPSN{' '}
                    <span className="font-mono">{blankOr(p.npsn, schoolSettings.npsn)}</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <p>Menyatakan dengan sesungguhnya bahwa:</p>
            <ol className="doc-ordered-list space-y-1.5">
              <li>
                Dana BOSP {p.tahapAktif} Tahun Anggaran {p.tahunAnggaran} yang telah diterima sebesar{' '}
                <strong className="font-mono">{formatRupiah(ledgers.summary.totalPenerimaanBosp)}</strong> dan
                direalisasikan sebesar{' '}
                <strong className="font-mono">{formatRupiah(ledgers.summary.totalBelanjaBruto)}</strong> telah
                digunakan sesuai Rencana Kegiatan dan Anggaran Sekolah (RKAS) yang berlaku.
              </li>
              <li>
                Seluruh bukti pengeluaran, pemotongan dan penyetoran pajak negara, serta dokumen pendukung
                SPJ disimpan secara tertib dan lengkap di sekolah untuk keperluan audit dan pemeriksaan.
              </li>
              <li>
                Saya bertanggung jawab penuh secara formal dan material atas kebenaran penggunaan dana BOSP
                tersebut sesuai peraturan perundang-undangan.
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
      )}
    </div>
  );
};
