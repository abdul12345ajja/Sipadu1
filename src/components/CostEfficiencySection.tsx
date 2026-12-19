import React from 'react';
import { CheckCircle2, Info, TrendingDown } from 'lucide-react';

interface EfficiencyRow {
  aspek: string;
  manual: React.ReactNode;
  sipadu: React.ReactNode;
  highlightRow?: boolean;
}

const EFFICIENCY_ROWS: EfficiencyRow[] = [
  {
    aspek: 'Jumlah Tenaga',
    manual: '2 Orang (1 Operator Surat/Dapodik + 1 Staf khusus BOS/SPJ)',
    sipadu: (
      <>
        <strong className="font-bold text-[#0B192C]">1 Orang Operator Utama</strong> (dibantu
        otomatisasi SIPADU)
      </>
    ),
  },
  {
    aspek: 'Beban Gaji / Bulan',
    manual: (
      <>
        Rp 1.000.000 &times; 2 ={' '}
        <strong className="font-bold text-slate-900 tabular-nums">Rp 2.000.000 / bulan</strong>
      </>
    ),
    sipadu: (
      <>
        <strong className="font-extrabold text-[#059669] tabular-nums">
          Rp 1.700.000 / bulan
        </strong>{' '}
        (untuk 1 operator)
      </>
    ),
  },
  {
    aspek: 'Kesejahteraan Operator',
    manual: 'Gaji terasa kecil (Rp 1 juta/orang), rawan kurang fokus atau sering berganti orang',
    sipadu: (
      <>
        <strong className="font-bold text-[#0B192C]">Operator jauh lebih sejahtera</strong>{' '}
        (<span className="font-semibold text-[#059669]">+Rp 700.000/bulan lebih tinggi</span>),
        lebih loyal &amp; semangat
      </>
    ),
  },
  {
    aspek: 'Penguasaan Dana BOS & Pajak',
    manual:
      'Operator surat sering tidak paham rumus pajak BOS, harus lembur atau minta bantuan pihak luar',
    sipadu: (
      <>
        <strong className="font-bold text-[#0B192C]">Mudah &amp; Otomatis:</strong> Kalkulator
        Pajak (PPN/PPh) &amp; format SPJ siap audit sudah tersedia di SIPADU
      </>
    ),
  },
  {
    aspek: 'Penghematan Sekolah',
    manual: 'Rp 0 (Pengeluaran maksimal Rp 24 juta / tahun)',
    sipadu: (
      <>
        <strong className="font-extrabold text-[#059669] tabular-nums">
          Hemat Rp 300.000 / bulan (Rp 3.600.000 / tahun)
        </strong>{' '}
        &mdash; biaya langganan SIPADU langsung tertutup!
      </>
    ),
    highlightRow: true,
  },
];

interface CostEfficiencySectionProps {
  id?: string;
  className?: string;
}

export const CostEfficiencySection: React.FC<CostEfficiencySectionProps> = ({
  id = 'simulasi-efisiensi',
  className = '',
}) => {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`scroll-mt-24 space-y-6 ${className}`}
    >
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2.5">
        <p className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#059669]">
          <TrendingDown className="w-3.5 h-3.5 shrink-0" />
          <span>Simulasi Efisiensi Biaya Sekolah</span>
        </p>
        <h2
          id={`${id}-heading`}
          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B192C] leading-tight text-balance"
        >
          Hemat Anggaran Sekolah Sekaligus Tingkatkan Kesejahteraan Operator
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Banyak sekolah terpaksa mempekerjakan 2 operator sekaligus karena rumitnya administrasi
          surat dan pelaporan dana BOS. Dengan SIPADU, 1 operator saja sanggup menangani keduanya
          dengan rapi, cepat, dan siap audit.
        </p>
      </div>

      {/* Desktop & Tablet Responsive Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th className="w-[22%] px-5 py-4 bg-slate-50 border-b border-r border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-600">
                Aspek
              </th>
              <th className="w-[36%] px-5 py-4 bg-slate-50 border-b border-r border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-700">
                Skema 2 Operator Manual
              </th>
              <th className="w-[42%] px-5 py-4 bg-[#0B192C] border-b-2 border-[#D4AF37] text-xs font-bold uppercase tracking-wide text-white">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Skema 1 Operator + sipadu.my.id</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
            {EFFICIENCY_ROWS.map((row) => (
              <tr
                key={row.aspek}
                className={row.highlightRow ? 'bg-emerald-50/40' : 'bg-white'}
              >
                <th
                  scope="row"
                  className="px-5 py-4 font-bold text-[#0B192C] border-r border-slate-200 align-top"
                >
                  {row.aspek}
                </th>
                <td className="px-5 py-4 text-slate-600 border-r border-slate-200 leading-relaxed align-top">
                  {row.manual}
                </td>
                <td
                  className={`px-5 py-4 text-slate-800 leading-relaxed align-top border-l-2 border-emerald-500 ${
                    row.highlightRow ? 'bg-emerald-50/90' : 'bg-amber-50/35'
                  }`}
                >
                  {row.sipadu}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Comparison Cards (Zero Squished Columns) */}
      <div className="md:hidden space-y-3">
        {EFFICIENCY_ROWS.map((row) => (
          <article
            key={row.aspek}
            className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
          >
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0B192C]">
                {row.aspek}
              </h3>
            </div>
            <div className="p-4 space-y-3 text-xs leading-relaxed">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Skema 2 Operator Manual
                </p>
                <p className="text-slate-600">{row.manual}</p>
              </div>
              <div
                className={`rounded-lg p-3 border ${
                  row.highlightRow
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-amber-50/60 border-amber-200'
                }`}
              >
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#059669] mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Skema 1 Operator + sipadu.my.id</span>
                </p>
                <p className="text-slate-800">{row.sipadu}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Penegas Callout Box */}
      <div className="rounded-xl border border-[#D4AF37]/60 bg-amber-50/70 px-5 py-4 flex items-start gap-3 text-xs sm:text-sm text-[#0B192C] leading-relaxed">
        <Info className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
        <p>
          Angka di atas adalah contoh ilustrasi. Intinya sederhana:{' '}
          <strong className="font-bold">
            Sekolah lebih hemat, kualitas berkas SPJ BOS &amp; surat dinas lebih rapi, dan
            kesejahteraan operator utama meningkat secara nyata.
          </strong>
        </p>
      </div>
    </section>
  );
};
