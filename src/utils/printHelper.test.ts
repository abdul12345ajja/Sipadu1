import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPrintableHtmlDocument, escapePrintHtmlText } from './printHelper.ts';

test('escapePrintHtmlText escapes HTML metacharacters safely', () => {
  assert.equal(
    escapePrintHtmlText('<script>"A&B"</script>'),
    '&lt;script&gt;&quot;A&amp;B&quot;&lt;/script&gt;'
  );
});

test('buildPrintableHtmlDocument includes A4 @page 20mm 15mm 20mm 20mm, #printable-area, .no-print hide rule, and omits system footer watermarks', () => {
  const html = buildPrintableHtmlDocument({
    title: 'Modul Ajar <Biologi>',
    contentHtml: '<article class="a4-sheet"><h1>Judul Dokumen</h1></article>',
    stylesHtml: '<style>.sample { color: black; }</style>',
    baseHref: 'https://example.test/',
    paperSize: 'A4',
  });

  assert.ok(html.includes('<base href="https://example.test/" />'));
  assert.ok(html.includes('<title>Modul Ajar &lt;Biologi&gt;</title>'));
  assert.ok(html.includes('size: A4 portrait;'));
  assert.ok(html.includes('margin: 20mm 15mm 20mm 20mm;'));
  assert.ok(html.includes('.no-print {\n        display: none !important;'));
  assert.ok(html.includes('id="printable-area"'));
  assert.ok(html.includes('page-break-inside: avoid !important;'));
  assert.equal(html.includes('print-only-watermark'), false);
  assert.equal(html.includes('Dokumen Resmi SIPADU'), false);
  assert.ok(html.includes('<h1>Judul Dokumen</h1>'));
});

test('buildPrintableHtmlDocument emits F4 (215mm x 330mm) precision @page rules when paperSize is F4', () => {
  const html = buildPrintableHtmlDocument({
    title: 'Prota F4',
    contentHtml: '<div class="a4-sheet paper-f4"><p>Konten F4</p></div>',
    stylesHtml: '',
    paperSize: 'F4',
  });

  assert.ok(html.includes('size: 215mm 330mm;'));
  assert.ok(html.includes('margin: 20mm 15mm 20mm 20mm;'));
  assert.ok(html.includes('max-width: 215mm !important;'));
});
