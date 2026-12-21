import React from 'react';
import {
  NEUTRAL_SCHOOL_IDENTITY,
  type PrincipalOfficialIdentity,
  type PrincipalSampleDoc,
  type PrincipalSamplePage,
  type PrincipalSampleSection,
  type PrincipalSampleTable,
} from '../data/principalSamplePack.ts';

interface PrincipalOfficialDocSheetsProps {
  doc: PrincipalSampleDoc;
  identity?: Partial<PrincipalOfficialIdentity> | null;
  watermarkLabel?: string | null;
  paperSize?: 'F4' | 'A4';
}

function resolveDisplayIdentity(
  custom?: Partial<PrincipalOfficialIdentity> | null
): PrincipalOfficialIdentity {
  const isLegacy = (v?: string) =>
    Boolean(v && /101929|perbaungan|serdang\s*bedagai|sergai|sumatera\s*utara|harapan/i.test(v));
  const pick = (v: string | undefined, fallback: string) => {
    const t = v?.trim();
    if (!t || isLegacy(t)) return fallback;
    return t;
  };
  const schoolName = pick(custom?.schoolName, NEUTRAL_SCHOOL_IDENTITY.schoolName);
  const city = pick(custom?.city, NEUTRAL_SCHOOL_IDENTITY.city);
  const province = pick(custom?.province, NEUTRAL_SCHOOL_IDENTITY.province);
  const pemdaTitle = pick(
    custom?.pemdaTitle,
    city === NEUTRAL_SCHOOL_IDENTITY.city
      ? NEUTRAL_SCHOOL_IDENTITY.pemdaTitle
      : `Pemerintah ${/^(kab\.|kabupaten|kota)\b/i.test(city) ? city : `Kabupaten ${city}`}`
  );
  return {
    pemdaUpper: pick(custom?.pemdaUpper, pemdaTitle.toUpperCase()),
    pemdaTitle,
    dinas: pick(custom?.dinas, NEUTRAL_SCHOOL_IDENTITY.dinas),
    schoolName,
    schoolNameUpper: pick(custom?.schoolNameUpper, schoolName.toUpperCase()),
    npsn: pick(custom?.npsn, NEUTRAL_SCHOOL_IDENTITY.npsn),
    status: pick(custom?.status, NEUTRAL_SCHOOL_IDENTITY.status),
    akreditasi: pick(custom?.akreditasi, NEUTRAL_SCHOOL_IDENTITY.akreditasi),
    addressShort: pick(custom?.addressShort, NEUTRAL_SCHOOL_IDENTITY.addressShort),
    addressFull: pick(custom?.addressFull, NEUTRAL_SCHOOL_IDENTITY.addressFull),
    city,
    provinceUpper: pick(custom?.provinceUpper, province.toUpperCase()),
    province,
    kepalaSekolah: custom?.kepalaSekolah?.trim() || undefined,
    nipKepalaSekolah: custom?.nipKepalaSekolah?.trim() || undefined,
  };
}

const KopSuratBar: React.FC<{ identity: PrincipalOfficialIdentity }> = ({ identity }) => (
  <div className="border-b-[3px] border-double border-emerald-900 pb-2.5 mb-5 text-center space-y-0.5 print-avoid-break break-inside-avoid">
    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-900">
      {identity.pemdaUpper}
    </p>
    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-900">
      {identity.dinas}
    </p>
    <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-emerald-900">
      {identity.schoolNameUpper}
    </p>
    <p className="text-[9.5px] text-slate-600">
      NPSN: {identity.npsn} | Alamat: {identity.addressShort}
    </p>
  </div>
);

const OfficialTableView: React.FC<{ table: PrincipalSampleTable }> = ({ table }) => (
  <div className="space-y-1.5 print-avoid-break break-inside-avoid">
    {table.title && <p className="text-[11px] font-bold text-slate-900">{table.title}</p>}
    <div className="overflow-x-auto">
      <table
        className={`w-full border-collapse border border-slate-300 ${
          table.compact ? 'text-[9.5px] leading-snug' : 'text-[10.5px] leading-snug'
        }`}
      >
        {table.colWidths && table.colWidths.length === table.headers.length && (
          <colgroup>
            {table.colWidths.map((w, idx) => (
              <col key={idx} style={{ width: w }} />
            ))}
          </colgroup>
        )}
        <thead>
          <tr className="bg-emerald-900 text-white">
            {table.headers.map((h, i) => (
              <th
                key={i}
                className={`border border-emerald-900 px-2 py-1.5 font-bold ${
                  table.centerCols?.includes(i)
                    ? 'text-center'
                    : table.numericCols?.includes(i)
                      ? 'text-right'
                      : 'text-left'
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rIdx) => {
            if (row.isSection) {
              return (
                <tr key={rIdx} className="bg-slate-200 font-bold text-slate-900">
                  <td
                    colSpan={table.headers.length}
                    className="border border-slate-300 px-2 py-1 text-left"
                  >
                    {row.cells[0]}
                  </td>
                </tr>
              );
            }
            return (
              <tr
                key={rIdx}
                className={
                  row.isTotal
                    ? 'bg-emerald-50 font-bold text-slate-900'
                    : rIdx % 2 === 1
                      ? 'bg-slate-50/70'
                      : 'bg-white'
                }
              >
                {row.cells.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`border border-slate-300 px-2 py-1 align-top whitespace-pre-line ${
                      table.centerCols?.includes(cIdx)
                        ? 'text-center'
                        : table.numericCols?.includes(cIdx)
                          ? 'text-right tabular-nums whitespace-nowrap'
                          : 'text-left'
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    {table.caption && <p className="text-[9.5px] italic text-slate-600">{table.caption}</p>}
  </div>
);

const OrgChartView: React.FC<{ note: string; identity: PrincipalOfficialIdentity }> = ({
  note,
  identity,
}) => (
  <div className="space-y-3 py-3 print-avoid-break break-inside-avoid">
    <div className="grid grid-cols-3 gap-2 items-stretch text-center text-[10px]">
      <div className="bg-emerald-900 text-white rounded-md p-2.5 flex flex-col justify-center">
        <p className="font-bold uppercase">KEPALA SEKOLAH</p>
        <p className="text-[9px] text-emerald-100 mt-0.5">
          Penanggung Jawab Umum &amp; Supervisi Akademik
        </p>
      </div>
      <div className="bg-white border border-dashed border-emerald-700 text-emerald-900 rounded-md p-2 flex flex-col justify-center">
        <p className="font-bold text-[9.5px]">◀── Koordinasi ──▶</p>
        <p className="text-[8.5px] text-slate-600 mt-0.5">
          Kemitraan &amp; Pengawasan Program Sekolah
        </p>
      </div>
      <div className="bg-emerald-50 border border-emerald-700 text-emerald-950 rounded-md p-2.5 flex flex-col justify-center">
        <p className="font-bold uppercase">KOMITE SEKOLAH</p>
        <p className="text-[9px] text-slate-700 mt-0.5">
          Mitra Pertimbangan &amp; Dukungan Masyarakat
        </p>
      </div>
    </div>

    <div className="text-center text-emerald-900 text-xs font-bold leading-none">▼</div>

    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
      {[
        ['BENDAHARA BOSP', 'Pengelolaan RKAS, BKU & Bukti Transaksi'],
        ['TATA USAHA & OPERATOR', 'Dapodik, ARKAS 4, Surat & Inventaris Aset'],
        ['TIM TPPK & KOMBEL', 'Sekolah Ramah Anak & Belajar Bersama Guru'],
      ].map(([t, s]) => (
        <div key={t} className="bg-slate-50 border border-slate-300 rounded-md p-2.5">
          <p className="font-bold text-slate-900">{t}</p>
          <p className="text-[9px] text-slate-600 mt-0.5">{s}</p>
        </div>
      ))}
    </div>

    <div className="text-center text-emerald-900 text-xs font-bold leading-none">▼</div>

    <div className="grid grid-cols-4 gap-2 text-center text-[9.5px]">
      {[
        ['GURU FASE A', 'Kelas I & II\n(Literasi Permulaan)'],
        ['GURU FASE B', 'Kelas III & IV\n(Transisi Pemahaman)'],
        ['GURU FASE C', 'Kelas V & VI\n(Penalaran & Transisi SMP)'],
        ['GURU MAPEL', 'PAI & PJOK\n(Kelas I–VI)'],
      ].map(([t, s]) => (
        <div key={t} className="bg-emerald-50/60 border border-emerald-200 rounded-md p-2">
          <p className="font-bold text-emerald-950">{t}</p>
          <p className="text-[8.5px] text-slate-700 whitespace-pre-line mt-0.5">{s}</p>
        </div>
      ))}
    </div>

    <div className="text-center text-emerald-900 text-xs font-bold leading-none">▼</div>

    <div className="bg-emerald-900 text-white rounded-md p-2.5 text-center">
      <p className="text-[10.5px] font-bold uppercase">
        PESERTA DIDIK {identity.schoolNameUpper}
      </p>
      <p className="text-[9.5px] text-emerald-100 mt-0.5">
        100 Siswa | 6 Rombongan Belajar (Kelas I sampai dengan Kelas VI)
      </p>
    </div>

    <p className="text-[9.5px] italic text-slate-600 text-center">{note}</p>
  </div>
);

const SectionRenderer: React.FC<{
  section: PrincipalSampleSection;
  identity: PrincipalOfficialIdentity;
}> = ({ section, identity }) => (
  <div className="space-y-2.5">
    {section.heading && (
      <h4 className="text-[11.5px] font-bold text-emerald-950 pt-1">{section.heading}</h4>
    )}
    {section.paragraphs?.map((p, i) => (
      <p key={i} className="text-[10.8px] leading-relaxed text-slate-800 text-justify">
        {p}
      </p>
    ))}
    {section.numbered && (
      <ol className="list-decimal pl-5 space-y-1 text-[10.6px] leading-relaxed text-slate-800 text-justify">
        {section.numbered.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
    )}
    {section.bullets && (
      <ul className="list-disc pl-5 space-y-1 text-[10.6px] leading-relaxed text-slate-800 text-justify">
        {section.bullets.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    )}
    {section.swot && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10px] print-avoid-break break-inside-avoid">
        {[
          { label: 'Kekuatan (Strengths)', items: section.swot.strengths, bg: 'bg-emerald-50 border-emerald-200' },
          { label: 'Kelemahan (Weaknesses)', items: section.swot.weaknesses, bg: 'bg-amber-50 border-amber-200' },
          { label: 'Peluang (Opportunities)', items: section.swot.opportunities, bg: 'bg-sky-50 border-sky-200' },
          { label: 'Tantangan (Threats)', items: section.swot.threats, bg: 'bg-rose-50 border-rose-200' },
        ].map((box) => (
          <div key={box.label} className={`border rounded-md p-2.5 ${box.bg}`}>
            <p className="font-bold text-slate-900 mb-1">{box.label}</p>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
              {box.items.map((it, idx) => (
                <li key={idx}>{it}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )}
    {section.orgChart && <OrgChartView note={section.orgChart.note} identity={identity} />}
    {section.table && <OfficialTableView table={section.table} />}
    {section.note && (
      <p className="text-[10.2px] leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-justify">
        {section.note}
      </p>
    )}
    {section.signatures && (
      <div
        className={`pt-4 grid gap-y-6 gap-x-8 text-[10.5px] text-slate-900 print-avoid-break break-inside-avoid ${
          section.signatures.columns === 1
            ? 'grid-cols-1 max-w-xs ml-auto text-left'
            : section.signatures.columns === 3
              ? 'grid-cols-3 text-center'
              : 'grid-cols-2 text-center'
        }`}
      >
        {section.signatures.items.map((sig, idx) => (
          <div key={idx} className="space-y-0.5">
            {sig.placeDate && <p className="text-slate-700">{sig.placeDate}</p>}
            {sig.roleTop && <p>{sig.roleTop}</p>}
            <p className="font-semibold">{sig.role}</p>
            <div className="h-12" />
            <p className="font-bold tracking-tight">
              ( {sig.nameLine || '....................................'} )
            </p>
            {sig.showNip && (
              <p className="text-[9.5px] text-slate-700 font-mono">
                {sig.nipLine || 'NIP. ..............................'}
              </p>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

const OfficialPageSheet: React.FC<{
  doc: PrincipalSampleDoc;
  page: PrincipalSamplePage;
  pageIndex: number;
  totalPages: number;
  identity: PrincipalOfficialIdentity;
  watermarkLabel?: string | null;
}> = ({ doc, page, pageIndex, totalPages, identity, watermarkLabel }) => {
  const isLandscape = page.orientation === 'landscape';

  if (page.kind === 'cover' && page.coverMeta) {
    return (
      <div
        className={`a4-sheet relative overflow-hidden bg-white border border-slate-300 shadow-sm mx-auto px-8 sm:px-12 py-10 sm:py-12 flex flex-col justify-between min-h-[760px] print:min-h-[260mm] print:shadow-none print:border-0 ${
          pageIndex > 0 ? 'doc-chapter-break print:break-before-page' : ''
        } max-w-[780px]`}
      >
        <div className="text-center space-y-6 pt-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {identity.pemdaUpper}
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {identity.dinas}
            </p>
          </div>

          <p className="text-[10.5px] font-semibold uppercase tracking-widest text-slate-600 pt-2">
            {page.coverMeta.docCategory}
          </p>

          <div className="space-y-2 py-2">
            <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-emerald-950 leading-snug">
              {page.coverMeta.title}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-800">
              {page.coverMeta.period}
            </p>
            <p className="text-xs text-slate-600">{page.coverMeta.subtitle}</p>
          </div>

          <div className="border-2 border-emerald-900 bg-emerald-50/40 rounded-md px-5 py-4 max-w-xl mx-auto space-y-1">
            <p className="text-sm sm:text-base font-extrabold uppercase text-emerald-950">
              {identity.schoolNameUpper}
            </p>
            <p className="text-[11px] font-bold text-slate-800">
              NPSN: {identity.npsn} | Status: {identity.status} | Akreditasi: {identity.akreditasi}
            </p>
          </div>
        </div>

        <div className="py-6">
          <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
            <tbody>
              {page.coverMeta.metaRows.map(([k, v], i) => (
                <tr key={i}>
                  <td className="border border-slate-300 px-3 py-2 font-bold text-slate-800 bg-slate-50 w-48 align-top">
                    {k}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-slate-800 align-top">
                    {v}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="text-center space-y-0.5 text-[11px] font-bold uppercase text-slate-900 pb-2">
          <p>{identity.dinas} {identity.pemdaUpper.replace(/^PEMERINTAH\s+/i, '')}</p>
          <p>{identity.provinceUpper}</p>
          <p>2026</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`a4-sheet relative overflow-hidden bg-white border border-slate-300 shadow-sm mx-auto px-7 sm:px-10 py-8 flex flex-col justify-between min-h-[700px] print:min-h-0 print:shadow-none print:border-0 ${
        pageIndex > 0 ? 'doc-chapter-break print:break-before-page' : ''
      } ${isLandscape ? 'max-w-[1040px]' : 'max-w-[780px]'}`}
    >
      {watermarkLabel && (
        <div className="sipadu-security-watermark" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx}>{watermarkLabel}</span>
          ))}
        </div>
      )}

      <div className="relative z-[1] space-y-3.5">
        {page.showKop && <KopSuratBar identity={identity} />}

        {page.pageTitle && (
          <div
            className={`${
              page.showKop ? 'text-center' : 'border-b-2 border-emerald-900 pb-1.5'
            } space-y-0.5`}
          >
            <h3
              className={`font-extrabold uppercase tracking-tight text-emerald-950 ${
                page.showKop ? 'text-sm' : 'text-[13.5px]'
              }`}
            >
              {page.pageTitle}
            </h3>
            {page.docNumber && (
              <p className="text-[10.5px] font-semibold text-slate-700">{page.docNumber}</p>
            )}
            {page.pageSubtitle && (
              <p className="text-[10.5px] font-semibold text-slate-800 leading-snug">
                {page.pageSubtitle}
              </p>
            )}
          </div>
        )}

        <div className="space-y-3">
          {page.sections?.map((sec, idx) => (
            <SectionRenderer key={idx} section={sec} identity={identity} />
          ))}
        </div>
      </div>

      <div className="relative z-[1] pt-6 mt-6 border-t border-slate-200 flex items-center justify-between text-[9.5px] text-slate-500">
        <span>{doc.footerLabel}</span>
        <span>
          Halaman {pageIndex + 1} dari {totalPages}
          {isLandscape ? ' · Format Landscape' : ''}
        </span>
      </div>
    </div>
  );
};

export const PrincipalOfficialDocSheets: React.FC<PrincipalOfficialDocSheetsProps> = ({
  doc,
  identity: customIdentity,
  watermarkLabel,
}) => {
  const identity = resolveDisplayIdentity(customIdentity);

  return (
    <div className="space-y-6">
      {doc.pages.map((page, idx) => (
        <OfficialPageSheet
          key={page.id}
          doc={doc}
          page={page}
          pageIndex={idx}
          totalPages={doc.pages.length}
          identity={identity}
          watermarkLabel={watermarkLabel}
        />
      ))}
    </div>
  );
};
