import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import type { SuratAgendaEntry } from '../../shared/siapbosTypes.ts';
import type { KopSuratConfig, PaperSize, SchoolSettings } from '../types/schoolAdmin.ts';
import {
  detectOperatorLetterLayout,
  parseOperatorLetterPage,
  splitLetterPages,
} from '../data/operatorLetterTemplates.ts';
import { blankOr, formatIndonesianDate } from '../data/schoolTemplates.ts';

const FONT_SERIF = 'Times New Roman';
const FONT_SANS = 'Calibri';

function mmToTwip(mm: number): number {
  return Math.round(mm * 56.6929);
}

function sanitizeFilePart(raw: string): string {
  return (
    raw
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'Surat_Dinas'
  );
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};

const SOLID_BORDER = { style: BorderStyle.SINGLE, size: 6, color: '1E293B' };
const ALL_SOLID_BORDERS = {
  top: SOLID_BORDER,
  bottom: SOLID_BORDER,
  left: SOLID_BORDER,
  right: SOLID_BORDER,
  insideHorizontal: SOLID_BORDER,
  insideVertical: SOLID_BORDER,
};

function buildKopParagraphs(
  schoolSettings: SchoolSettings,
  kopSurat: KopSuratConfig
): Paragraph[] {
  const paras: Paragraph[] = [];
  if (kopSurat.headerLine1?.trim()) {
    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: kopSurat.headerLine1.trim().toUpperCase(),
            bold: true,
            size: 20,
            font: FONT_SERIF,
          }),
        ],
      })
    );
  }
  if (kopSurat.headerLine2?.trim()) {
    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: kopSurat.headerLine2.trim().toUpperCase(),
            bold: true,
            size: 20,
            font: FONT_SERIF,
          }),
        ],
      })
    );
  }
  paras.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 30 },
      children: [
        new TextRun({
          text: blankOr(schoolSettings.namaSekolah, 'SATUAN PENDIDIKAN').toUpperCase(),
          bold: true,
          size: 26,
          font: FONT_SERIF,
          color: '0F294A',
        }),
      ],
    })
  );

  const addrParts = [
    blankOr(schoolSettings.alamatSekolah, 'Alamat Sekolah'),
    kopSurat.headerLine3?.trim() || '',
    schoolSettings.npsn?.trim() ? `NPSN ${schoolSettings.npsn.trim()}` : '',
  ].filter(Boolean);

  paras.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: kopSurat.emailWebsite?.trim() ? 20 : 120 },
      border: kopSurat.emailWebsite?.trim()
        ? undefined
        : { bottom: { style: BorderStyle.DOUBLE, size: 12, color: '0F172A', space: 4 } },
      children: [
        new TextRun({
          text: addrParts.join(' · '),
          size: 18,
          font: FONT_SANS,
          color: '334155',
        }),
      ],
    })
  );

  if (kopSurat.emailWebsite?.trim()) {
    paras.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        border: { bottom: { style: BorderStyle.DOUBLE, size: 12, color: '0F172A', space: 4 } },
        children: [
          new TextRun({
            text: kopSurat.emailWebsite.trim(),
            size: 17,
            font: FONT_SANS,
            color: '475569',
          }),
        ],
      })
    );
  }

  return paras;
}

export interface OperatorDocxExportInput {
  entry: SuratAgendaEntry;
  schoolSettings: SchoolSettings;
  kopSurat: KopSuratConfig;
  paperSize: PaperSize;
  marginMode?: 'normal' | 'narrow';
}

/**
 * Generates and downloads a real formatted Microsoft Word (.docx) file for
 * official Operator letters including Kop Surat, tables, aligned colon lists,
 * SKL photo box, multi-page lampiran, tembusan, and signature block.
 */
export async function downloadOperatorLetterDocx({
  entry,
  schoolSettings,
  kopSurat,
  paperSize,
  marginMode = 'normal',
}: OperatorDocxExportInput): Promise<void> {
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

  const children: Array<Paragraph | Table> = [];

  pages.forEach((pageText, pageIdx) => {
    const isFirstPage = pageIdx === 0;
    const isLastPage = pageIdx === pages.length - 1;
    const blocks = parseOperatorLetterPage(pageText);
    const tembusanBlock = blocks.find((b) => b.type === 'tembusan');

    if (!isFirstPage) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    children.push(...buildKopParagraphs(schoolSettings, kopSurat));

    if (isFirstPage) {
      if (layout.layoutKind === 'centered_title') {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 140, after: 40 },
            children: [
              new TextRun({
                text: (layout.docTitle || entry.perihal).toUpperCase(),
                bold: true,
                underline: {},
                size: 26,
                font: FONT_SERIF,
                color: '0F294A',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [
              new TextRun({
                text: `Nomor: ${entry.nomorSurat}`,
                size: 21,
                font: FONT_SANS,
              }),
            ],
          })
        );
      } else {
        // Side memo layout (Undangan, Permohonan, Pemberitahuan)
        const metaRows = [
          ['Nomor', entry.nomorSurat],
          ['Lampiran', entry.lampiranNama?.trim() || '-'],
          ['Perihal', entry.perihal],
        ];
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 62, type: WidthType.PERCENTAGE },
                    borders: NO_BORDERS,
                    children: metaRows.map(
                      ([k, v]) =>
                        new Paragraph({
                          spacing: { after: 20 },
                          children: [
                            new TextRun({ text: `${k.padEnd(10, ' ')}: `, bold: k === 'Perihal', size: 21, font: FONT_SANS }),
                            new TextRun({ text: v, bold: k === 'Perihal', size: 21, font: FONT_SANS }),
                          ],
                        })
                    ),
                  }),
                  new TableCell({
                    width: { size: 38, type: WidthType.PERCENTAGE },
                    borders: NO_BORDERS,
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        children: [
                          new TextRun({
                            text: `${cityLabel}, ${dateLabel}`,
                            size: 21,
                            font: FONT_SANS,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 160, after: 40 },
            children: [new TextRun({ text: 'Yth. ' + blankOr(entry.asalAtauTujuan, 'Penerima Surat'), bold: true, size: 21, font: FONT_SERIF })],
          }),
          new Paragraph({
            spacing: { after: 140 },
            children: [new TextRun({ text: 'di Tempat', size: 21, font: FONT_SERIF })],
          })
        );
      }
    }

    blocks.forEach((block) => {
      if (block.type === 'lampiran_header') {
        children.push(
          new Paragraph({
            spacing: { before: 100, after: 20 },
            children: [
              new TextRun({
                text: (block.text || '').toUpperCase(),
                bold: true,
                size: 22,
                font: FONT_SANS,
                color: '0F294A',
              }),
            ],
          })
        );
        if (block.subtitle) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: block.subtitle, size: 20, font: FONT_SANS })],
            })
          );
        }
        children.push(
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `Nomor: ${entry.nomorSurat}   |   Tanggal: ${dateLabel}`,
                size: 19,
                font: FONT_SANS,
                color: '475569',
              }),
            ],
          })
        );
        return;
      }

      if (block.type === 'center_bold') {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 100, after: 100 },
            children: [
              new TextRun({
                text: block.text || '',
                bold: true,
                size: 24,
                font: FONT_SERIF,
                color: '0F294A',
              }),
            ],
          })
        );
        return;
      }

      if (block.type === 'section_bold') {
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 40 },
            children: [
              new TextRun({
                text: block.text || '',
                bold: true,
                size: 21,
                font: FONT_SANS,
                color: '0F294A',
              }),
            ],
          })
        );
        return;
      }

      if (block.type === 'table' && block.headers && block.headers.length > 0) {
        const headerRow = new TableRow({
          tableHeader: true,
          children: block.headers.map(
            (h) =>
              new TableCell({
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.LEFT,
                    children: [new TextRun({ text: h, bold: true, size: 19, font: FONT_SANS })],
                  }),
                ],
              })
          ),
        });

        const dataRows = (block.rows || []).map((row) => {
          const isSummary = row.some((c) => /rata[- ]?rata|jumlah|total/i.test(c));
          return new TableRow({
            children: row.map(
              (cell, cIdx) =>
                new TableCell({
                  shading: isSummary
                    ? { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' }
                    : undefined,
                  margins: { top: 50, bottom: 50, left: 100, right: 100 },
                  children: [
                    new Paragraph({
                      alignment: cIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                      children: [
                        new TextRun({ text: cell, bold: isSummary, size: 19, font: FONT_SANS }),
                      ],
                    }),
                  ],
                })
            ),
          });
        });

        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: ALL_SOLID_BORDERS,
            rows: [headerRow, ...dataRows],
          }),
          new Paragraph({ spacing: { after: 80 }, children: [] })
        );
        return;
      }

      if (block.type === 'kv_list' && block.items && block.items.length > 0) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            rows: block.items.map(
              (item) =>
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 32, type: WidthType.PERCENTAGE },
                      borders: NO_BORDERS,
                      margins: { top: 20, bottom: 20, left: 0, right: 60 },
                      children: [
                        new Paragraph({
                          children: [new TextRun({ text: item.label, size: 21, font: FONT_SANS })],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 3, type: WidthType.PERCENTAGE },
                      borders: NO_BORDERS,
                      margins: { top: 20, bottom: 20, left: 0, right: 40 },
                      children: [
                        new Paragraph({
                          children: [new TextRun({ text: ':', size: 21, font: FONT_SANS })],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 65, type: WidthType.PERCENTAGE },
                      borders: NO_BORDERS,
                      margins: { top: 20, bottom: 20, left: 0, right: 0 },
                      children: [
                        new Paragraph({
                          children: [new TextRun({ text: item.value, size: 21, font: FONT_SANS })],
                        }),
                      ],
                    }),
                  ],
                })
            ),
          }),
          new Paragraph({ spacing: { after: 60 }, children: [] })
        );
        return;
      }

      if (block.type === 'tembusan') {
        return;
      }

      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 90, line: 276 },
          children: [new TextRun({ text: block.text || '', size: 21, font: FONT_SERIF })],
        })
      );
    });

    // Signature (right) + optional Pasfoto 3x4, followed vertically by full-width Tembusan below NIP
    const shouldRenderSig = isLastPage || (isFirstPage && pages.length > 1);
    if (shouldRenderSig) {
      const hasTembusan = Boolean(tembusanBlock?.lines && tembusanBlock.lines.length > 0);
      const keepSigWithTembusan = hasTembusan;

      const sigCells: TableCell[] = [
        new TableCell({
          width: { size: showPasfoto && isLastPage ? 42 : 56, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          children: [new Paragraph({ keepNext: keepSigWithTembusan, children: [] })],
        }),
      ];

      if (showPasfoto && isLastPage) {
        sigCells.push(
          new TableCell({
            width: { size: 18, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.DASHED, size: 6, color: '475569' },
              bottom: { style: BorderStyle.DASHED, size: 6, color: '475569' },
              left: { style: BorderStyle.DASHED, size: 6, color: '475569' },
              right: { style: BorderStyle.DASHED, size: 6, color: '475569' },
            },
            margins: { top: 240, bottom: 240, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepNext: keepSigWithTembusan,
                children: [new TextRun({ text: 'Pasfoto', bold: true, size: 17, font: FONT_SANS })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepNext: keepSigWithTembusan,
                children: [new TextRun({ text: '3 × 4 cm', size: 16, font: FONT_SANS })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepNext: keepSigWithTembusan,
                spacing: { before: 40 },
                children: [new TextRun({ text: 'Cap & TTD', size: 14, font: FONT_SANS, color: '64748B' })],
              }),
            ],
          })
        );
      }

      sigCells.push(
        new TableCell({
          width: { size: showPasfoto && isLastPage ? 40 : 44, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          margins: { left: 160 },
          children: [
            new Paragraph({
              keepNext: keepSigWithTembusan,
              spacing: { before: 120, after: 20 },
              children: [
                new TextRun({
                  text: layout.layoutKind === 'side_memo' ? 'Hormat kami,' : `${cityLabel}, ${dateLabel}`,
                  size: 20,
                  font: FONT_SANS,
                }),
              ],
            }),
            new Paragraph({
              keepNext: keepSigWithTembusan,
              spacing: { after: 640 },
              children: [new TextRun({ text: 'Kepala Sekolah,', bold: true, size: 20, font: FONT_SANS })],
            }),
            new Paragraph({
              keepNext: keepSigWithTembusan,
              spacing: { after: 15 },
              children: [new TextRun({ text: kepsekName, bold: true, underline: {}, size: 20, font: FONT_SANS })],
            }),
            new Paragraph({
              keepNext: keepSigWithTembusan,
              children: [new TextRun({ text: `NIP. ${kepsekNip}`, size: 18, font: FONT_SANS })],
            }),
          ],
        })
      );

      const footerRows: TableRow[] = [
        new TableRow({ cantSplit: true, children: sigCells }),
      ];

      if (hasTembusan && tembusanBlock?.lines) {
        const tembusanChildren: Paragraph[] = [
          new Paragraph({
            spacing: { before: 280, after: 40 },
            alignment: AlignmentType.LEFT,
            keepNext: true,
            children: [
              new TextRun({
                text: 'Tembusan:',
                bold: true,
                underline: {},
                size: 19,
                font: FONT_SANS,
              }),
            ],
          }),
        ];
        tembusanBlock.lines.forEach((line, idx) => {
          const cleanLine = line.trim();
          const numbered = /^\d+[\.\)]\s+/.test(cleanLine)
            ? cleanLine
            : `${idx + 1}. ${cleanLine}`;
          tembusanChildren.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { after: 20 },
              keepNext: idx < tembusanBlock.lines!.length - 1,
              children: [new TextRun({ text: numbered, size: 18, font: FONT_SANS })],
            })
          );
        });

        footerRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                columnSpan: sigCells.length,
                width: { size: 100, type: WidthType.PERCENTAGE },
                borders: NO_BORDERS,
                children: tembusanChildren,
              }),
            ],
          })
        );
      }

      children.push(
        new Paragraph({ spacing: { before: 120 }, keepNext: true, children: [] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: NO_BORDERS,
          rows: footerRows,
        })
      );
    }
  });

  const widthMm = paperSize === 'F4' ? 215 : 210;
  const heightMm = paperSize === 'F4' ? 330 : 297;
  const isNarrow = marginMode === 'narrow';

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: mmToTwip(widthMm),
              height: mmToTwip(heightMm),
            },
            margin: {
              top: mmToTwip(isNarrow ? 10 : 16),
              bottom: mmToTwip(isNarrow ? 10 : 16),
              left: mmToTwip(isNarrow ? 12 : 20),
              right: mmToTwip(isNarrow ? 12 : 16),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(
    blob,
    `${sanitizeFilePart(entry.perihal)}_${entry.nomorAgenda}_${paperSize}.docx`
  );
}
