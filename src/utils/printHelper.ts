export type PrintMarginMode = 'normal' | 'narrow';
export type PrintOrientation = 'portrait' | 'landscape';

export interface PrintDocumentOptions {
  onFallbackNotice?: (message: string) => void;
  paperSize?: 'F4' | 'A4';
  marginMode?: PrintMarginMode;
  orientation?: PrintOrientation;
}

export function escapePrintHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPrintableHtmlDocument(params: {
  title: string;
  contentHtml: string;
  stylesHtml: string;
  baseHref?: string;
  paperSize?: 'F4' | 'A4';
  marginMode?: PrintMarginMode;
  orientation?: PrintOrientation;
}): string {
  const safeTitle = escapePrintHtmlText(params.title || 'Dokumen Administrasi Sekolah');
  const baseTag = params.baseHref
    ? `<base href="${escapePrintHtmlText(params.baseHref)}" />`
    : '';
  const isF4 = params.paperSize === 'F4';
  const isLandscape = params.orientation === 'landscape';
  const pageSizeRule = isF4
    ? isLandscape
      ? '330mm 215mm'
      : '215mm 330mm'
    : isLandscape
      ? 'A4 landscape'
      : 'A4 portrait';
  const pageMarginRule =
    params.marginMode === 'narrow' ? '12mm 12mm 12mm 12mm' : '20mm 15mm 20mm 20mm';
  const maxWidthMm = isLandscape ? (isF4 ? '330mm' : '297mm') : isF4 ? '215mm' : '210mm';

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${baseTag}
    <title>${safeTitle}</title>
    ${params.stylesHtml}
    <style data-print-a4-override="true">
      @page {
        size: ${pageSizeRule};
        margin: ${pageMarginRule};
      }

      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      html,
      body {
        background: #ffffff !important;
        color: #000000 !important;
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: none !important;
        overflow: visible !important;
        margin: 0 !important;
        padding: 0 !important;
        display: block !important;
        line-height: ${params.marginMode === 'narrow' ? '1.3' : '1.45'} !important;
      }

      header,
      footer,
      tr,
      .doc-box,
      .print-avoid-break {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      .no-print {
        display: none !important;
      }

      #printable-area,
      .print-container {
        display: block !important;
        width: 100% !important;
        max-width: ${maxWidthMm} !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        padding: 0 !important;
        margin: 0 auto !important;
      }

      .a4-sheet,
      .a4-sheet.paper-f4,
      .a4-sheet.paper-a4 {
        position: relative !important;
        width: 100% !important;
        max-width: ${maxWidthMm} !important;
        min-height: auto !important;
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        margin: 0 auto !important;
        background: #ffffff !important;
      }

      .a4-sheet + .a4-sheet,
      .doc-chapter-break {
        break-before: page !important;
        page-break-before: always !important;
      }

      .doc-page-break {
        break-after: always !important;
        page-break-after: always !important;
      }

      .doc-page-break:last-child {
        break-after: auto !important;
        page-break-after: auto !important;
      }

      .overflow-x-auto {
        overflow: visible !important;
      }

      .doc-prose p {
        line-height: 1.45 !important;
        text-align: justify !important;
      }

      .doc-naskah-dinas,
      .doc-naskah-dinas .doc-prose p,
      .doc-naskah-dinas .doc-prose li {
        font-family: "Times New Roman", Times, Georgia, serif !important;
        font-size: 12pt !important;
        line-height: 1.5 !important;
      }

      .doc-naskah-dinas .doc-subheading,
      .doc-naskah-dinas .doc-chapter-title {
        font-family: "Times New Roman", Times, Georgia, serif !important;
        font-size: 12pt !important;
        font-weight: 700 !important;
        line-height: 1.5 !important;
        break-after: avoid !important;
        page-break-after: avoid !important;
      }

      .doc-ordered-list {
        list-style-type: decimal !important;
        list-style-position: outside !important;
        padding-left: 22pt !important;
      }

      .doc-toc-dots {
        border-bottom: 1.25pt dotted #334155 !important;
      }

      .doc-table {
        width: 100% !important;
        table-layout: fixed !important;
        border-collapse: collapse !important;
        page-break-inside: auto;
        line-height: 1.45 !important;
      }

      .doc-table th,
      .doc-table td {
        border: 1px solid #1e293b !important;
        padding: 6px 8px !important;
      }

      .doc-table thead {
        display: table-header-group;
      }

      .doc-table tr,
      .print-avoid-break,
      header table,
      .a4-sheet > footer {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }

      @media screen {
        body {
          background: #f1f5f9 !important;
          padding: 16px !important;
        }
        #printable-area,
        .print-container {
          background: #ffffff !important;
          padding: 14mm !important;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
        }
      }
    </style>
  </head>
  <body>
    <main id="printable-area" class="print-container">
      ${params.contentHtml}
    </main>
  </body>
</html>`;
}

function collectDocumentStylesHtml(): string {
  const parts: string[] = [];
  const inlinedCssChunks: string[] = [];

  try {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const rules = Array.from(sheet.cssRules || []);
        if (rules.length > 0) {
          inlinedCssChunks.push(rules.map((r) => r.cssText).join('\n'));
        }
      } catch {
        // Cross-origin stylesheet cannot read cssRules; keep <link> below.
      }
    }
  } catch {
    // Ignore styleSheet iteration errors
  }

  if (inlinedCssChunks.length > 0) {
    parts.push(`<style data-inlined-stylesheets="true">\n${inlinedCssChunks.join('\n')}\n</style>`);
  }

  const headNodes = Array.from(document.querySelectorAll('head style, head link[rel="stylesheet"]'));
  for (const node of headNodes) {
    if (node.tagName === 'LINK') {
      const link = node as HTMLLinkElement;
      const href = link.getAttribute('href');
      if (!href) continue;
      try {
        const absHref = new URL(href, window.location.href).href;
        parts.push(`<link rel="stylesheet" href="${escapePrintHtmlText(absHref)}" />`);
      } catch {
        parts.push(node.outerHTML);
      }
    } else if (inlinedCssChunks.length === 0) {
      parts.push(node.outerHTML);
    }
  }

  return parts.join('\n');
}

function cloneAndCleanPrintableHtml(container: HTMLElement): string {
  const clone = container.cloneNode(true) as HTMLElement;
  const hiddenControls = clone.querySelectorAll('.no-print, .print-only-watermark');
  hiddenControls.forEach((el) => el.remove());
  return clone.innerHTML;
}

function runAfterRender(targetWindow: Window, callback: () => void): void {
  let triggered = false;
  const invokeOnce = () => {
    if (triggered) return;
    triggered = true;
    const waitFonts =
      targetWindow.document?.fonts?.ready instanceof Promise
        ? Promise.race([
            targetWindow.document.fonts.ready.catch(() => undefined),
            new Promise<void>((resolve) => globalThis.setTimeout(resolve, 450)),
          ])
        : Promise.resolve();

    void waitFonts.then(() => {
      targetWindow.requestAnimationFrame(() => {
        targetWindow.requestAnimationFrame(() => {
          globalThis.setTimeout(callback, 120);
        });
      });
    });
  };

  if (targetWindow.document?.readyState === 'complete') {
    invokeOnce();
    return;
  }

  targetWindow.addEventListener('load', invokeOnce, { once: true });
  globalThis.setTimeout(invokeOnce, 750);
}

function printViaPopupWindow(
  html: string,
  onPopupBlockedOrFailed: () => void,
  onSandboxBlocked?: () => void
): boolean {
  let printWindow: Window | null = null;
  try {
    printWindow = window.open('', '_blank', 'width=980,height=1120,scrollbars=yes');
  } catch {
    printWindow = null;
  }

  if (!printWindow || printWindow.closed) {
    onPopupBlockedOrFailed();
    return false;
  }

  try {
    const doc = printWindow.document;
    doc.open();
    doc.write(html);
    doc.close();
  } catch {
    try {
      printWindow.close();
    } catch {
      // ignore
    }
    onPopupBlockedOrFailed();
    return false;
  }

  runAfterRender(printWindow, () => {
    try {
      let beforePrintFired = false;
      printWindow?.addEventListener(
        'beforeprint',
        () => {
          beforePrintFired = true;
        },
        { once: true }
      );
      printWindow?.addEventListener(
        'afterprint',
        () => {
          globalThis.setTimeout(() => {
            try {
              if (printWindow && !printWindow.closed) {
                printWindow.close();
              }
            } catch {
              // ignore close errors
            }
          }, 250);
        },
        { once: true }
      );

      printWindow?.focus();
      printWindow?.print();

      globalThis.setTimeout(() => {
        if (!beforePrintFired && window.self !== window.top) {
          onSandboxBlocked?.();
        }
      }, 450);
    } catch {
      try {
        printWindow?.close();
      } catch {
        // ignore
      }
      onPopupBlockedOrFailed();
    }
  });

  return true;
}

function printViaHiddenIframe(
  html: string,
  onIframePrintBlocked?: () => void,
  paperSize: 'F4' | 'A4' = 'A4'
): boolean {
  try {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('title', `Jendela Cetak Dokumen ${paperSize}`);
    iframe.style.position = 'fixed';
    iframe.style.left = '-10000px';
    iframe.style.top = '0';
    iframe.style.width = paperSize === 'F4' ? '813px' : '794px';
    iframe.style.height = paperSize === 'F4' ? '1247px' : '1123px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      globalThis.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1200);
    };

    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = iframe.contentDocument ?? win?.document;
    if (!win || !doc) {
      cleanup();
      onIframePrintBlocked?.();
      return false;
    }

    doc.open();
    doc.write(html);
    doc.close();

    runAfterRender(win, () => {
      try {
        let beforePrintFired = false;
        win.addEventListener(
          'beforeprint',
          () => {
            beforePrintFired = true;
          },
          { once: true }
        );
        win.addEventListener('afterprint', cleanup, { once: true });

        win.focus();
        win.print();

        globalThis.setTimeout(() => {
          if (!beforePrintFired && window.self !== window.top) {
            onIframePrintBlocked?.();
          }
          cleanup();
        }, 450);
      } catch {
        cleanup();
        onIframePrintBlocked?.();
      }
    });

    return true;
  } catch {
    onIframePrintBlocked?.();
    return false;
  }
}

export function printDocumentContainer(
  container: HTMLElement | null,
  documentTitle: string,
  options?: PrintDocumentOptions
): void {
  const isInsideIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (!container) {
    try {
      window.print();
    } catch {
      options?.onFallbackNotice?.(
        'Browser membatasi cetak langsung dari Preview. Silakan klik "Open in new tab" di pojok kanan atas atau gunakan tombol Download PDF.'
      );
    }
    return;
  }

  const stylesHtml = collectDocumentStylesHtml();
  const contentHtml = cloneAndCleanPrintableHtml(container);
  const baseHref = window.location.origin ? `${window.location.origin}/` : undefined;
  const paperSize = options?.paperSize ?? 'A4';
  const marginMode = options?.marginMode ?? 'normal';
  const orientation = options?.orientation ?? 'portrait';
  const html = buildPrintableHtmlDocument({
    title: documentTitle,
    contentHtml,
    stylesHtml,
    baseHref,
    paperSize,
    marginMode,
    orientation,
  });

  const notifySandboxTip = () => {
    options?.onFallbackNotice?.(
      'Mode Pratinjau (iframe) dapat membatasi dialog cetak pop-up. Jika jendela cetak tidak muncul, buka aplikasi di tab baru ("Open in new tab") atau gunakan tombol Download PDF.'
    );
  };

  const triggerIframeFallback = () => {
    if (isInsideIframe) {
      notifySandboxTip();
    } else {
      options?.onFallbackNotice?.(
        'Pop-up cetak diblokir browser — mencetak otomatis lewat bingkai internal.'
      );
    }
    const ok = printViaHiddenIframe(html, notifySandboxTip, paperSize);
    if (!ok) {
      try {
        window.print();
      } catch {
        notifySandboxTip();
      }
    }
  };

  printViaPopupWindow(html, triggerIframeFallback, notifySandboxTip);
}
