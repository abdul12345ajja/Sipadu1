import React from 'react';
import type { SuratAgendaEntry } from '../../shared/siapbosTypes.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';
import {
  detectOperatorLetterLayout,
  parseOperatorLetterPage,
  splitLetterPages,
} from '../data/operatorLetterTemplates.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';

interface OperatorLetterLiveSheetProps {
  entry: SuratAgendaEntry;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  marginMode: 'normal' | 'narrow';
  compactPreview?: boolean;
}

export const OperatorLetterLiveSheet: React.FC<OperatorLetterLiveSheetProps> = ({
  entry,
  schoolSettings,
  kopSurat,
  paperSize,
  marginMode,
  compactPreview = false,
}) => {
  const isNarrow = marginMode === 'narrow';
  const rawIsi =
    entry.isiSuratResmi?.trim() ||
    entry.ringkasanIsi?.trim() ||
    `Dengan hormat,\n\nBersama surat ini kami sampaikan perihal ${entry.perihal} untuk dapat diperhatikan dan ditindaklanjuti sebagaimana mestinya.\n\nDemikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.`;

  const layout = detectOperatorLetterLayout(entry.perihal, rawIsi);
  const pages = splitLetterPages(rawIsi);
  const showPasfoto = /keterangan lulus|\bSKL\b/i.test(entry.perihal);
  const cityLabel = blankOr(schoolSettings.kotaTempatCetak, 'Tempat Cetak');
  const dateLabel = formatIndonesianDate(entry.tanggalSurat);
  const kepsekName = blankOr(
    entry.disposisiAtauPenandatangan || schoolSettings.namaKepalaSekolah,
    '________________________'
  );
  const kepsekNip = blankOr(schoolSettings.nipKepalaSekolah, '—');

  const sheetPadding = isNarrow
    ? compactPreview
      ? 'px-5 py-4'
      : 'px-6 sm:px-8 py-5 sm:py-6'
    : compactPreview
      ? 'px-6 py-6'
      : 'px-8 sm:px-12 py-8 sm:py-10';

  const bodyTextClass = isNarrow ? 'text-[10.5px] leading-[1.35]' : 'text-[11.5px] leading-[1.5]';
  const spacingClass = isNarrow ? 'space-y-2' : 'space-y-3';

  const renderKop = () =>
    kopSurat.mode === 'image' && kopSurat.bannerImageDataUrl ? (
      <header className="print-avoid-break border-b-[3px] border-double border-slate-900 pb-2.5 break-inside-avoid">
        <img
          src={kopSurat.bannerImageDataUrl}
          alt="Kop Surat Sekolah"
          className="max-h-24 w-full object-contain mx-auto"
        />
      </header>
    ) : (
      <header className="print-avoid-break border-b-[3px] border-double border-slate-900 pb-2.5 flex items-center justify-between gap-3 break-inside-avoid">
        <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
          {kopSurat.logoKiriDataUrl ? (
            <img
              src={kopSurat.logoKiriDataUrl}
              alt="Logo Daerah"
              className="max-h-14 max-w-14 object-contain"
            />
          ) : (
            <svg className="w-10 h-11" viewBox="0 0 64 72" fill="none" aria-hidden="true">
              <path
                d="M32 4L56 12V34C56 50.5 45.2 61.8 32 68C18.8 61.8 8 50.5 8 34V12L32 4Z"
                fill="#EFF6FF"
                stroke="#1E3A8A"
                strokeWidth="2.5"
              />
              <polygon
                points="32,14 34.2,20.2 40.8,20.2 35.5,24 37.5,30.2 32,26.5 26.5,30.2 28.5,24 23.2,20.2 29.8,20.2"
                fill="#D4AF37"
                stroke="#0F172A"
                strokeWidth="0.9"
              />
              <path d="M21 36H43V46C43 50 38 54 32 56C26 54 21 50 21 46V36Z" fill="#1E3A8A" />
            </svg>
          )}
        </div>
        <div className="flex-1 text-center space-y-0.5 leading-tight">
          {kopSurat.headerLine1.trim() ? (
            <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wide text-slate-900">
              {kopSurat.headerLine1}
            </p>
          ) : (
            <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wide text-slate-900">
              PEMERINTAH {(schoolSettings.kotaTempatCetak || 'KABUPATEN/KOTA').toUpperCase()}
            </p>
          )}
          <p className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wide text-slate-900">
            {kopSurat.headerLine2.trim() || 'DINAS PENDIDIKAN'}
          </p>
          <h2 className="text-sm sm:text-base font-bold uppercase text-[#0F294A] font-serif">
            {blankOr(schoolSettings.namaSekolah, 'UPTD SD NEGERI / MADRASAH')}
          </h2>
          <p className="text-[9px] sm:text-[9.5px] text-slate-700 font-sans">
            {blankOr(schoolSettings.alamatSekolah, 'Alamat Satuan Pendidikan')}
            {kopSurat.headerLine3.trim() ? ` · ${kopSurat.headerLine3.trim()}` : ''}
            {schoolSettings.npsn?.trim() ? ` · NPSN ${schoolSettings.npsn}` : ''}
          </p>
          {kopSurat.emailWebsite.trim() && (
            <p className="text-[8.5px] sm:text-[9px] text-slate-600 font-sans">
              {kopSurat.emailWebsite.trim()}
            </p>
          )}
        </div>
        <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
          {kopSurat.logoKananDataUrl ? (
            <img
              src={kopSurat.logoKananDataUrl}
              alt="Logo Sekolah"
              className="max-h-14 max-w-14 object-contain"
            />
          ) : (
            <svg className="w-10 h-11" viewBox="0 0 64 72" fill="none" aria-hidden="true">
              <polygon
                points="32,4 58,20 50,58 32,68 14,58 6,20"
                fill="#ECFDF5"
                stroke="#059669"
                strokeWidth="2.4"
              />
              <path
                d="M21 29C25 27 29 28 32 31C35 28 39 27 43 29V45C39 43 35 44 32 47C29 44 25 43 21 45V29Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              <path d="M32 31V47" stroke="#0F172A" strokeWidth="1.5" />
            </svg>
          )}
        </div>
      </header>
    );

  const renderBlocks = (blocks: ReturnType<typeof parseOperatorLetterPage>) =>
    blocks.map((block, bIdx) => {
      if (block.type === 'lampiran_header') {
        return (
          <div key={bIdx} className="space-y-1 pb-1.5 border-b border-slate-300">
            <p className="font-bold text-[11px] uppercase tracking-wide text-[#0F294A]">
              {block.text}
            </p>
            {block.subtitle && (
              <p className="text-[10.5px] font-sans text-slate-700">{block.subtitle}</p>
            )}
            <table className="text-[10.5px] font-sans mt-0.5">
              <tbody>
                <tr>
                  <td className="pr-2 py-0.5 w-20 font-semibold">Nomor</td>
                  <td className="pr-1.5">:</td>
                  <td className="font-mono">{entry.nomorSurat}</td>
                </tr>
                <tr>
                  <td className="pr-2 py-0.5 font-semibold">Tanggal</td>
                  <td className="pr-1.5">:</td>
                  <td>{dateLabel}</td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      }

      if (block.type === 'center_bold') {
        return (
          <p
            key={bIdx}
            className="text-center font-bold text-xs sm:text-sm tracking-[0.18em] text-[#0F294A] py-0.5"
          >
            {block.text}
          </p>
        );
      }

      if (block.type === 'section_bold') {
        return (
          <p key={bIdx} className="font-bold text-[11px] font-sans text-[#0F294A] pt-1.5">
            {block.text}
          </p>
        );
      }

      if (block.type === 'table' && block.headers) {
        return (
          <div key={bIdx} className="overflow-x-auto py-0.5 print-avoid-break">
            <table className="w-full border-collapse border border-slate-800 text-[10px] font-sans">
              <thead>
                <tr className="bg-slate-100">
                  {block.headers.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="border border-slate-800 px-2 py-1 text-left font-bold text-slate-900"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(block.rows || []).map((row, rIdx) => {
                  const isSummaryRow = row.some((cell) =>
                    /rata[- ]?rata|jumlah|total/i.test(cell)
                  );
                  return (
                    <tr key={rIdx} className={isSummaryRow ? 'bg-slate-50 font-bold' : ''}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`border border-slate-800 px-2 py-0.5 ${
                            cIdx === 0 ? 'text-center w-8 font-mono' : ''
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
        );
      }

      if (block.type === 'kv_list' && block.items) {
        return (
          <table
            key={bIdx}
            className={`w-full font-sans ${isNarrow ? 'text-[10.5px] leading-[1.3]' : 'text-[11px] leading-[1.45]'}`}
          >
            <tbody>
              {block.items.map((item, kIdx) => (
                <tr key={kIdx}>
                  <td className="py-0.5 pr-2 w-40 align-top font-medium text-slate-800">
                    {item.label}
                  </td>
                  <td className="py-0.5 pr-2 w-2.5 align-top">:</td>
                  <td className="py-0.5 align-top text-slate-900">{item.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      }

      if (block.type === 'tembusan') {
        return null;
      }

      return (
        <p key={bIdx} className={`${bodyTextClass} text-justify whitespace-pre-line font-serif`}>
          {block.text}
        </p>
      );
    });

  return (
    <div className="space-y-5">
      {pages.map((pageText, pageIdx) => {
        const blocks = parseOperatorLetterPage(pageText);
        const tembusanBlock = blocks.find((b) => b.type === 'tembusan');
        const isFirstPage = pageIdx === 0;
        const isLastPage = pageIdx === pages.length - 1;
        const showSignature = isLastPage || (isFirstPage && pages.length > 1);

        return (
          <div
            key={pageIdx}
            className={`a4-sheet ${
              paperSize === 'F4' ? 'paper-f4' : 'paper-a4'
            } mx-auto w-full bg-white text-slate-900 border border-slate-300 shadow-md ${sheetPadding} ${spacingClass} ${
              pageIdx > 0 ? 'print:break-before-page' : ''
            }`}
          >
            {renderKop()}

            {isFirstPage &&
              (layout.layoutKind === 'centered_title' ? (
                <div className={`text-center ${isNarrow ? 'pt-1 pb-0.5' : 'pt-2 pb-1'}`}>
                  <h3 className="text-xs sm:text-sm font-bold uppercase underline underline-offset-4 text-[#0F294A] font-serif">
                    {(layout.docTitle || entry.perihal).toUpperCase()}
                  </h3>
                  <p className="text-[10.5px] font-sans text-slate-800 mt-0.5">
                    Nomor: <span className="font-mono font-semibold">{entry.nomorSurat}</span>
                  </p>
                </div>
              ) : (
                <div className="space-y-2 pt-0.5">
                  <div className="flex flex-wrap items-start justify-between gap-2 text-[10.5px] sm:text-[11px] font-sans">
                    <table className="leading-snug">
                      <tbody>
                        <tr>
                          <td className="pr-2 font-medium w-20">Nomor</td>
                          <td className="pr-1.5">:</td>
                          <td className="font-mono font-semibold">{entry.nomorSurat}</td>
                        </tr>
                        <tr>
                          <td className="pr-2 font-medium">Sifat</td>
                          <td className="pr-1.5">:</td>
                          <td>{entry.sifatSurat}</td>
                        </tr>
                        <tr>
                          <td className="pr-2 font-medium">Lampiran</td>
                          <td className="pr-1.5">:</td>
                          <td>{entry.lampiranNama?.trim() || '-'}</td>
                        </tr>
                        <tr>
                          <td className="pr-2 font-medium align-top">Hal</td>
                          <td className="pr-1.5 align-top">:</td>
                          <td className="font-bold text-slate-900">{entry.perihal}</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="text-[10.5px] sm:text-[11px] font-sans text-right whitespace-nowrap">
                      {cityLabel}, {dateLabel}
                    </p>
                  </div>
                  <div className="text-[11px] font-serif leading-snug pt-1">
                    <p>
                      Yth. <strong>{blankOr(entry.asalAtauTujuan, 'Penerima Surat')}</strong>
                    </p>
                    <p>di Tempat</p>
                  </div>
                </div>
              ))}

            <div className={isNarrow ? 'space-y-1.5' : 'space-y-2.5'}>{renderBlocks(blocks)}</div>

            {showSignature && (
              <footer
                className={`print-avoid-break break-inside-avoid font-sans ${
                  isNarrow ? 'pt-3' : 'pt-5'
                }`}
              >
                {/* Row 1: Optional Pasfoto 3x4 + Blok Tanda Tangan di sisi kanan */}
                <div className="flex items-end justify-end gap-5">
                  {showPasfoto && isLastPage && (
                    <div className="w-[70px] h-[94px] border border-dashed border-slate-700 flex flex-col items-center justify-center text-[8.5px] text-slate-500 text-center px-1 shrink-0">
                      <span className="font-semibold text-slate-700">Pasfoto</span>
                      <span>3 × 4 cm</span>
                      <span className="text-[7.5px] mt-1">Cap &amp; TTD</span>
                    </div>
                  )}

                  <div className="w-56 sm:w-60 text-[10.5px] sm:text-[11px] text-left shrink-0">
                    <p>
                      {layout.layoutKind === 'side_memo'
                        ? 'Hormat kami,'
                        : `${cityLabel}, ${dateLabel}`}
                    </p>
                    <p className="font-semibold">
                      {schoolSettings.jenjang === 'MI' ||
                      schoolSettings.jenjang === 'MTs' ||
                      schoolSettings.jenjang === 'MA'
                        ? 'Kepala Madrasah,'
                        : 'Kepala Sekolah,'}
                    </p>
                    <div className={isNarrow ? 'h-10' : 'h-14'} />
                    <p className="font-bold underline">{kepsekName}</p>
                    <p className="font-mono text-[9.5px]">NIP. {kepsekNip}</p>
                  </div>
                </div>

                {/* Row 2: Tembusan rata kiri di bawah baris NIP */}
                {tembusanBlock?.lines && tembusanBlock.lines.length > 0 && (
                  <div className="w-full text-left mt-5 space-y-0.5 text-[9.5px] sm:text-[10px] leading-snug text-slate-800">
                    <p className="font-bold underline">Tembusan:</p>
                    <ol className="list-none space-y-0.5 pl-0">
                      {tembusanBlock.lines.map((line, tIdx) => {
                        const cleanLine = line.trim();
                        const numbered = /^\d+[\.\)]\s+/.test(cleanLine)
                          ? cleanLine
                          : `${tIdx + 1}. ${cleanLine}`;
                        return <li key={tIdx}>{numbered}</li>;
                      })}
                    </ol>
                  </div>
                )}
              </footer>
            )}
          </div>
        );
      })}
    </div>
  );
};
