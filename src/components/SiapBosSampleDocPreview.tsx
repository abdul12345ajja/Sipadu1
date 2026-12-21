import React from 'react';
import {
  SIAPBOS_BANK_JAN_2026,
  SIAPBOS_BAST_JASA_ITEMS,
  SIAPBOS_BKU_JAN_2026,
  SIAPBOS_BPU01_ITEMS,
  SIAPBOS_BPU05_ITEMS,
  SIAPBOS_COMPONENTS_10_2026,
  SIAPBOS_KAS_TUNAI_JAN_2026,
  SIAPBOS_PAJAK_REKAP_JAN_2026,
  SIAPBOS_PAJAK_TOTAL_DPP_JAN_2026,
  SIAPBOS_PECAHAN_FISIK_JAN_2026,
  SIAPBOS_SAMPLE_IDENTITY,
} from '../data/siapbosSample2026.ts';
import type { SiapbosCatalogDocId } from '../data/siapbosDocCatalog.ts';

function rp(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
}

const KopSiapBos: React.FC<{ subtitle: string }> = ({ subtitle }) => {
  const id = SIAPBOS_SAMPLE_IDENTITY;
  return (
    <div className="border-b-[3px] border-double border-slate-900 pb-2.5 text-center space-y-0.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-800">
        {id.pemdaHeader}
      </p>
      <p className="text-sm sm:text-base font-extrabold uppercase text-[#0B192C]">
        {id.namaSekolah}
      </p>
      <p className="text-[10.5px] text-slate-600">
        NPSN: {id.npsn} · NPWP: {id.npwpSekolah} · Alamat: {id.alamat}
      </p>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800 pt-0.5">
        {subtitle}
      </p>
    </div>
  );
};

/**
 * Renders the early preview pages (Cover/Kop + header metadata + initial rows only)
 * for each of the 11 synchronized SIAP BOS TA 2026 documents.
 * Intended to be passed into <ProtectedSamplePreview /> (never rendered as raw selectable HTML).
 */
export const SiapBosSampleDocPreview: React.FC<{ docId: SiapbosCatalogDocId }> = ({ docId }) => {
  const id = SIAPBOS_SAMPLE_IDENTITY;

  const wrapperCls =
    'max-w-[720px] mx-auto bg-white border border-slate-300 px-6 sm:px-9 py-7 text-slate-900 font-serif text-[11.5px] leading-relaxed space-y-4';

  if (docId === 'rkas') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Dokumen Contoh RKAS Dana BOSP Reguler TA 2026" />
        <div className="text-center space-y-1 py-2">
          <h3 className="text-sm font-extrabold uppercase underline">
            RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS)
          </h3>
          <p className="text-[11px] text-slate-700">
            Acuan: {id.regulasiAcuan} · {id.kepmendikdasmenRef}
          </p>
        </div>
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            {[
              ['Satuan Pendidikan', `${id.namaSekolah} (${id.statusSekolah})`],
              ['Jumlah Murid (Dapodik)', `${id.jumlahMurid} murid`],
              ['Satuan Biaya / Murid / Tahun', rp(id.satuanBiaya)],
              ['Total Pagu 1 Tahun', `${rp(id.totalPaguTahunan)} (Tahap I ${rp(id.paguTahap1)} | Tahap II ${rp(id.paguTahap2)})`],
              ['Tanggal Pengesahan (Contoh)', id.tanggalPengesahanRkas],
            ].map(([k, v]) => (
              <tr key={k} className="border border-slate-300">
                <td className="px-2.5 py-1.5 font-semibold bg-slate-50 w-52">{k}</td>
                <td className="px-2.5 py-1.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-2 py-1.5 text-center w-8">No</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Komponen BOSP</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-24">Tahap I</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-24">Tahap II</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-24">Total</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_COMPONENTS_10_2026.slice(0, 4).map((c) => (
              <tr key={c.no} className="border border-slate-300">
                <td className="border border-slate-300 px-2 py-1 text-center">{c.no}</td>
                <td className="border border-slate-300 px-2 py-1">{c.komponen}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(c.tahap1)}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(c.tahap2)}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold">{rp(c.tahunan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[10px] text-slate-500 italic">
          Cuplikan 4 baris awal dari 10 komponen lengkap RKAS TA 2026.
        </p>
      </div>
    );
  }

  if (docId === 'alokasi_komponen') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Rincian Alokasi 10 Komponen BOSP Reguler TA 2026" />
        <div className="text-center space-y-1">
          <h3 className="text-sm font-extrabold uppercase underline">
            RINCIAN ALOKASI PER KOMPONEN PENGGUNAAN BOS
          </h3>
          <p className="text-[11px] text-slate-600">
            Pagu Tahunan {rp(id.totalPaguTahunan)} · {id.jumlahMurid} murid × {rp(id.satuanBiaya)}
          </p>
        </div>
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-2 py-1.5 w-8">No</th>
              <th className="border border-slate-400 px-2 py-1.5 text-left">Kode &amp; Komponen</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-14">Porsi</th>
              <th className="border border-slate-400 px-2 py-1.5 text-right w-24">Total Pagu</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_COMPONENTS_10_2026.slice(0, 5).map((c) => (
              <tr key={c.no} className="border border-slate-300">
                <td className="border border-slate-300 px-2 py-1 text-center">{c.no}</td>
                <td className="border border-slate-300 px-2 py-1">
                  <span className="font-mono text-[9.5px] text-slate-500 mr-1.5">{c.kode}</span>
                  {c.komponen}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{c.porsi.toFixed(1)}%</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold">{rp(c.tahunan)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'bku') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Buku Kas Umum (BKU) — Format ARKAS 4" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">BUKU KAS UMUM (BKU)</h3>
          <p className="text-[11px] text-slate-600">
            Periode: {id.periodeContoh} · Penutupan Kas: {id.tanggalPenutupanLabel}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono">
          <div className="rounded border border-slate-300 bg-slate-50 p-2">
            <span className="block font-sans text-[10px] text-slate-500">Penerimaan</span>
            <strong className="text-[#0B192C]">{rp(id.totalPenerimaanBku)}</strong>
          </div>
          <div className="rounded border border-slate-300 bg-slate-50 p-2">
            <span className="block font-sans text-[10px] text-slate-500">Pengeluaran</span>
            <strong className="text-[#0B192C]">{rp(id.totalPengeluaranBku)}</strong>
          </div>
          <div className="rounded border border-emerald-300 bg-emerald-50 p-2">
            <span className="block font-sans text-[10px] text-emerald-700">Saldo Akhir</span>
            <strong className="text-emerald-900">{rp(id.saldoAkhirBku)}</strong>
          </div>
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-1.5 py-1">Tgl</th>
              <th className="border border-slate-400 px-1.5 py-1">No. Bukti</th>
              <th className="border border-slate-400 px-1.5 py-1 text-left">Uraian Transaksi</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right">Masuk</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right">Keluar</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_BKU_JAN_2026.slice(0, 6).map((row, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">{row.tgl}</td>
                <td className="border border-slate-300 px-1.5 py-1 font-mono">{row.bukti || '—'}</td>
                <td className="border border-slate-300 px-1.5 py-1">{row.uraian}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{row.debet ? rp(row.debet) : '-'}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{row.kredit ? rp(row.kredit) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'buku_pembantu') {
    let runningKas = 0;
    const kasRows = SIAPBOS_KAS_TUNAI_JAN_2026.slice(0, 4).map((row) => {
      runningKas += row.debet - row.kredit;
      return { ...row, saldo: runningKas };
    });
    let runningBank = 0;
    const bankRows = SIAPBOS_BANK_JAN_2026.slice(0, 2).map((row) => {
      runningBank += row.debet - row.kredit;
      return { ...row, saldo: runningBank };
    });

    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Buku Pembantu Kas (Tunai), Bank & Pajak — Januari 2026" />
        <div className="text-center">
          <h3 className="text-sm font-extrabold uppercase underline">
            BUKU PEMBANTU KAS (TUNAI), BANK &amp; PAJAK
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-2 text-[10.5px] font-mono">
          <div className="rounded border border-slate-300 bg-slate-50 p-2">
            <span className="block font-sans text-[10px] text-slate-500">Kas Tunai</span>
            <strong>{rp(id.saldoTunaiAkhir)}</strong>
          </div>
          <div className="rounded border border-slate-300 bg-slate-50 p-2">
            <span className="block font-sans text-[10px] text-slate-500">Saldo Bank</span>
            <strong>{rp(id.saldoBankAkhir)}</strong>
          </div>
          <div className="rounded border border-emerald-300 bg-emerald-50 p-2">
            <span className="block font-sans text-[10px] text-emerald-700">Total PPh 22</span>
            <strong>{rp(id.pph22Total)}</strong>
          </div>
        </div>
        <p className="text-[11px] font-bold text-[#0B192C]">Cuplikan Buku Pembantu Kas Tunai:</p>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-1.5 py-1">Tgl</th>
              <th className="border border-slate-400 px-1.5 py-1 text-left">Uraian</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {kasRows.map((row, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">{row.tgl}</td>
                <td className="border border-slate-300 px-1.5 py-1">{row.uraian}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{rp(row.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] font-bold text-[#0B192C]">Cuplikan Buku Pembantu Bank ({id.namaBank}):</p>
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            {bankRows.map((row, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">{row.tgl}</td>
                <td className="border border-slate-300 px-1.5 py-1">{row.uraian}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono font-bold">{rp(row.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'kuitansi') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Kuitansi / Bukti Pengeluaran Uang (BPU) — Januari 2026" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">
            KUITANSI / BUKTI PENGELUARAN UANG (BPU-05)
          </h3>
          <p className="text-[10.5px] font-mono text-slate-600">
            Faktur: {id.nomorDokumen.fakturBpu05} · Penyedia: {id.penyediaUtama.nama}
          </p>
        </div>
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-2 py-1 text-left">Uraian Barang (BPU-05)</th>
              <th className="border border-slate-400 px-2 py-1 text-center w-20">Volume</th>
              <th className="border border-slate-400 px-2 py-1 text-right w-24">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_BPU05_ITEMS.slice(0, 2).map((item, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-2 py-1">{item.nama}</td>
                <td className="border border-slate-300 px-2 py-1 text-center">{item.vol}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(item.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[10.5px] text-slate-600">
          Termasuk pula lampiran Kuitansi ATK BPU-01 ({SIAPBOS_BPU01_ITEMS.length} item, Nota {id.nomorDokumen.notaBpu01}) dengan perhitungan pajak &amp; terbilang otomatis.
        </p>
      </div>
    );
  }

  if (docId === 'bapk') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Berita Acara Pemeriksaan Kas (BAPK)" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">
            BERITA ACARA PEMERIKSAAN KAS (BAPK)
          </h3>
          <p className="text-[10.5px] font-mono text-slate-600">Nomor: {id.nomorDokumen.bapk}</p>
        </div>
        <p className="text-[11px] leading-relaxed">
          Pada hari ini {id.hariPenutupan}, tanggal {id.tanggalPenutupanLabel}, telah dilakukan
          pemeriksaan kas atas pengelolaan Dana BOSP Reguler TA {id.tahunAnggaran} pada{' '}
          <strong>{id.namaSekolah}</strong>:
        </p>
        <table className="w-full border-collapse text-[10.5px]">
          <tbody>
            <tr className="border border-slate-300">
              <td className="px-2.5 py-1.5 bg-slate-50 font-semibold">Saldo Menurut Buku Kas Umum (BKU)</td>
              <td className="px-2.5 py-1.5 text-right font-mono font-bold">{rp(id.saldoAkhirBku)}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-2.5 py-1.5 bg-slate-50 font-semibold">Saldo Bank ({id.namaBank})</td>
              <td className="px-2.5 py-1.5 text-right font-mono">{rp(id.saldoBankAkhir)}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-2.5 py-1.5 bg-slate-50 font-semibold">Uang Tunai di Bendahara (Fisik Kas)</td>
              <td className="px-2.5 py-1.5 text-right font-mono">{rp(id.saldoTunaiAkhir)}</td>
            </tr>
            <tr className="border border-emerald-300 bg-emerald-50">
              <td className="px-2.5 py-1.5 font-bold text-emerald-900">Selisih Kas (BKU − Fisik + Bank)</td>
              <td className="px-2.5 py-1.5 text-right font-mono font-bold text-emerald-900">Rp0 (Nihil)</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'bast') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Berita Acara Serah Terima (BAST) Barang & Jasa" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">
            BERITA ACARA SERAH TERIMA (BAST) BARANG &amp; JASA
          </h3>
          <p className="text-[10.5px] font-mono text-slate-600">
            Barang: {id.nomorDokumen.bastBarang} · Jasa: {id.nomorDokumen.bastJasa}
          </p>
        </div>
        <p className="text-[11px] font-bold text-[#0B192C]">Cuplikan BAST Barang ({id.penyediaUtama.nama}):</p>
        <table className="w-full border-collapse text-[10.5px]">
          <tbody>
            {SIAPBOS_BPU05_ITEMS.slice(0, 2).map((item, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-2 py-1">{item.nama}</td>
                <td className="border border-slate-300 px-2 py-1 text-center">{item.vol}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(item.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] font-bold text-[#0B192C]">Cuplikan BAST Jasa ({id.penyediaJasa.nama}):</p>
        <table className="w-full border-collapse text-[10.5px]">
          <tbody>
            {SIAPBOS_BAST_JASA_ITEMS.slice(0, 2).map((item, idx) => (
              <tr key={idx} className="border border-slate-300">
                <td className="border border-slate-300 px-2 py-1">{item.uraian}</td>
                <td className="border border-slate-300 px-2 py-1 text-center">{item.vol}</td>
                <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(item.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'sptjm') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Surat Pernyataan Tanggung Jawab Mutlak (SPTJM)" />
        <div className="text-center space-y-0.5 py-1">
          <h3 className="text-sm font-extrabold uppercase underline">
            SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)
          </h3>
          <p className="text-[10.5px] font-mono text-slate-600">Nomor: {id.nomorDokumen.sptjm}</p>
        </div>
        <p className="text-[11px] leading-relaxed">
          Yang bertanda tangan di bawah ini, Kepala <strong>{id.namaSekolah}</strong> (NPSN:{' '}
          {id.npsn}), menyatakan dengan sesungguhnya bahwa bertanggung jawab penuh atas penggunaan
          Dana BOSP Reguler Tahun Anggaran {id.tahunAnggaran} Periode {id.periodeContoh} dengan
          total penerimaan Tahap I sebesar <strong>{rp(id.paguTahap1)}</strong> dan realisasi
          belanja sebesar <strong>{rp(id.totalRealisasiBelanjaJan)}</strong> ({id.serapanTahap1Persen}).
        </p>
        <p className="text-[10.5px] text-slate-600">
          Dilengkapi pernyataan kepatuhan pajak PPh 22 ({rp(id.pph22Total)}), kelengkapan bukti SPJ,
          serta ruang tanda tangan Kepala Sekolah bermeterai Rp10.000.
        </p>
      </div>
    );
  }

  if (docId === 'laporan_realisasi') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Laporan Realisasi Penggunaan Dana BOSP Reguler TA 2026" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">
            LAPORAN REALISASI PENGGUNAAN DANA BOS / BOSP
          </h3>
          <p className="text-[11px] text-slate-600">
            Realisasi {id.periodeContoh}: {rp(id.totalRealisasiBelanjaJan)} ({id.serapanTahap1Persen} dari Tahap I)
          </p>
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-1.5 py-1 text-left">Komponen</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right w-24">Pagu Thp I</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right w-24">Realisasi</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right w-14">Serap</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_COMPONENTS_10_2026.slice(0, 5).map((c) => (
              <tr key={c.no} className="border border-slate-300">
                <td className="border border-slate-300 px-1.5 py-1">{c.komponen}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{rp(c.tahap1)}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{rp(c.realisasiJan)}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{c.serapLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (docId === 'rekap_pajak') {
    return (
      <div className={wrapperCls}>
        <KopSiapBos subtitle="Rekapitulasi Pemungutan & Penyetoran Pajak — Januari 2026" />
        <div className="text-center space-y-0.5">
          <h3 className="text-sm font-extrabold uppercase underline">
            REKAPITULASI PAJAK BOSP REGULER (PPN / PPh 21 / 22 / 23)
          </h3>
          <p className="text-[11px] text-slate-600">
            Total DPP: {rp(SIAPBOS_PAJAK_TOTAL_DPP_JAN_2026)} · Total PPh 22 Disetor: {rp(id.pph22Total)}
          </p>
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-[#0B192C] text-white">
              <th className="border border-slate-400 px-1.5 py-1">Bukti</th>
              <th className="border border-slate-400 px-1.5 py-1 text-left">Objek Transaksi</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right">DPP</th>
              <th className="border border-slate-400 px-1.5 py-1 text-right">Pajak</th>
            </tr>
          </thead>
          <tbody>
            {SIAPBOS_PAJAK_REKAP_JAN_2026.slice(0, 5).map((r) => (
              <tr key={r.no} className="border border-slate-300">
                <td className="border border-slate-300 px-1.5 py-1 font-mono">{r.bukti}</td>
                <td className="border border-slate-300 px-1.5 py-1">{r.uraian}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{rp(r.dpp)}</td>
                <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{r.pungut ? rp(r.pungut) : 'Rp0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // register_penutupan_kas
  return (
    <div className={wrapperCls}>
      <KopSiapBos subtitle="Register Penutupan Kas — Per 31 Januari 2026" />
      <div className="text-center space-y-0.5">
        <h3 className="text-sm font-extrabold uppercase underline">
          REGISTER PENUTUPAN KAS
        </h3>
        <p className="text-[10.5px] font-mono text-slate-600">Nomor: {id.nomorDokumen.rpk}</p>
      </div>
      <table className="w-full border-collapse text-[10.5px]">
        <thead>
          <tr className="bg-[#0B192C] text-white">
            <th className="border border-slate-400 px-2 py-1 text-left">Pecahan Fisik Uang Tunai</th>
            <th className="border border-slate-400 px-2 py-1 text-center">Jumlah</th>
            <th className="border border-slate-400 px-2 py-1 text-right">Nominal</th>
          </tr>
        </thead>
        <tbody>
          {SIAPBOS_PECAHAN_FISIK_JAN_2026.slice(0, 4).map((p, idx) => (
            <tr key={idx} className="border border-slate-300">
              <td className="border border-slate-300 px-2 py-1">{p.label}</td>
              <td className="border border-slate-300 px-2 py-1 text-center">{p.qty} {p.unit}</td>
              <td className="border border-slate-300 px-2 py-1 text-right font-mono">{rp(p.jumlah)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10.5px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded p-2">
        Saldo Akhir BKU: <strong>{rp(id.saldoAkhirBku)}</strong> = Bank ({rp(id.saldoBankAkhir)}) + Tunai ({rp(id.saldoTunaiAkhir)}) · Selisih Rp0.
      </p>
    </div>
  );
};
