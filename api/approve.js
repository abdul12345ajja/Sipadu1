import { URLSearchParams } from 'node:url';
import {
  CPNS_PACKAGES_META,
  SIPADU_SKU_META,
  issueReceiptTokenStandalone,
  issueStatelessActiveToken,
  kvGetJson,
  kvSetJson,
  readSharedDbState,
  resolveSharedDbPath,
  safeEqualStrings,
  verifyApproveKey,
  writeSharedDbState,
} from './_qrisShared.js';

export function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getQueryParam(req, key) {
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal;
  if (Array.isArray(qVal) && qVal[0]) return qVal[0];
  const url = req.url || '';
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return '';
  return new URLSearchParams(url.slice(qIndex + 1)).get(key) || '';
}

function normalizeBuyerWaDigits(rawContact) {
  const text = String(rawContact ?? '');
  const phoneCandidate = text
    .split(/[/,\s]+/)
    .map((part) => part.replace(/[^\d]/g, ''))
    .find((d) => d.length >= 9 && d.length <= 15);
  let digits = phoneCandidate || text.replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8') && digits.length >= 9 && digits.length <= 13) {
    digits = `62${digits}`;
  }
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : '';
}

function formatRupiah(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

function buildBuyerWaHref({ token, paket, totalBayar, idTransaksi, buyerName, buyerWhatsapp, buyerContact }) {
  const digits = normalizeBuyerWaDigits(buyerWhatsapp || buyerContact || '');
  const greetingName = buyerName ? `Bapak/Ibu ${buyerName}` : 'Bapak/Ibu';
  const msg = [
    `Halo ${greetingName}, pembayaran QRIS Anda untuk *${paket}* (${formatRupiah(totalBayar)}) telah *DISETUJUI (LUNAS)*.`,
    '',
    `Kode Token Akses Anda:`,
    `*${token}*`,
    '',
    `ID Transaksi: ${idTransaksi}`,
    '',
    'Halaman Anda akan otomatis aktif. Jika belum terbuka, masukkan kode token di atas pada menu Validasi Token di aplikasi SIPADU. Terima kasih!',
  ].join('\n');

  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function renderApproveSuccessHtml({
  token,
  paket,
  totalBayar,
  idTransaksi,
  buyerName,
  buyerWhatsapp,
  buyerContact,
}) {
  const safeToken = escapeHtml(token);
  const safePaket = escapeHtml(paket);
  const safeNominal = escapeHtml(formatRupiah(totalBayar));
  const safeId = escapeHtml(idTransaksi);
  const safeBuyer = escapeHtml(buyerName || 'Pembeli');
  const safeContact = escapeHtml(buyerWhatsapp || buyerContact || '-');
  const waHref = escapeHtml(
    buildBuyerWaHref({
      token,
      paket,
      totalBayar,
      idTransaksi,
      buyerName,
      buyerWhatsapp,
      buyerContact,
    })
  );

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Pembayaran Disetujui — SIPADU</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #f1f5f9;
        color: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 14px;
      }
      .card {
        width: 100%;
        max-width: 540px;
        background: #ffffff;
        border: 2px solid #10b981;
        border-radius: 20px;
        padding: 24px 20px;
        box-shadow: 0 18px 40px -16px rgba(5, 150, 105, 0.28);
      }
      .banner {
        background: #ecfdf5;
        border: 1.5px solid #6ee7b7;
        border-radius: 16px;
        padding: 18px 16px;
        margin-bottom: 18px;
      }
      .headline {
        margin: 0;
        color: #059669;
        font-size: 21px;
        line-height: 1.45;
        font-weight: 800;
        word-break: break-word;
      }
      .token-box {
        background: #0b192c;
        color: #ffffff;
        border-radius: 14px;
        padding: 18px 16px;
        text-align: center;
        margin-bottom: 18px;
      }
      .token-label {
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #cbd5e1;
        margin-bottom: 8px;
      }
      .token-value {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 22px;
        line-height: 1.4;
        font-weight: 800;
        letter-spacing: 0.04em;
        color: #34d399;
        word-break: break-all;
        user-select: all;
      }
      .details {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 20px;
        font-size: 15px;
        line-height: 1.65;
      }
      .row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 4px 0;
        border-bottom: 1px dashed #e2e8f0;
      }
      .row:last-child { border-bottom: 0; }
      .lbl { color: #475569; }
      .val { font-weight: 700; text-align: right; word-break: break-word; }
      .btn-wa {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        min-height: 58px;
        padding: 14px 18px;
        background: #059669;
        color: #ffffff;
        text-decoration: none;
        font-size: 18px;
        font-weight: 800;
        border-radius: 14px;
        text-align: center;
        margin-bottom: 10px;
      }
      .btn-wa:hover { background: #047857; }
      .btn-copy {
        width: 100%;
        min-height: 48px;
        padding: 12px 16px;
        background: #f8fafc;
        color: #0b192c;
        border: 1.5px solid #cbd5e1;
        border-radius: 12px;
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
      }
      .note {
        margin: 14px 0 0;
        font-size: 13px;
        color: #64748b;
        text-align: center;
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="banner">
        <h1 class="headline">✅ PEMBAYARAN DISETUJUI! Token ${safeToken} untuk ${safePaket} sudah aktif.</h1>
      </div>

      <div class="token-box">
        <div class="token-label">Kode Token Aktif Pembeli</div>
        <div class="token-value">${safeToken}</div>
      </div>

      <div class="details">
        <div class="row"><span class="lbl">Status</span><span class="val" style="color:#059669;">PAID (LUNAS)</span></div>
        <div class="row"><span class="lbl">Paket</span><span class="val">${safePaket}</span></div>
        <div class="row"><span class="lbl">Nominal</span><span class="val">${safeNominal}</span></div>
        <div class="row"><span class="lbl">Pembeli</span><span class="val">${safeBuyer}</span></div>
        <div class="row"><span class="lbl">Email / WA</span><span class="val">${safeContact}</span></div>
        <div class="row"><span class="lbl">ID Transaksi</span><span class="val" style="font-family:monospace;font-size:13px;">${safeId}</span></div>
      </div>

      <a class="btn-wa" href="${waHref}" target="_blank" rel="noopener noreferrer">
        Kirim Token ke Pembeli via WA
      </a>

      <button type="button" class="btn-copy" id="copy-btn" data-token="${safeToken}">
        Salin Kode Token
      </button>

      <p class="note">
        Kirim token di atas ke pembeli via WhatsApp agar pembeli dapat langsung memakainya, atau halaman pembeli akan aktif otomatis dalam beberapa detik.
      </p>
    </main>
    <script>
      (function () {
        var btn = document.getElementById('copy-btn');
        if (!btn) return;
        btn.addEventListener('click', function () {
          var tok = btn.getAttribute('data-token') || '';
          if (navigator.clipboard && tok) {
            navigator.clipboard.writeText(tok).then(function () {
              btn.textContent = 'Token Tersalin ✓';
            }).catch(function () {});
          }
        });
      })();
    </script>
  </body>
</html>`;
}

export function renderApproveErrorHtml(title, message) {
  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Persetujuan Gagal — SIPADU</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #f8fafc;
        color: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 14px;
      }
      .card {
        width: 100%;
        max-width: 480px;
        background: #ffffff;
        border: 2px solid #f87171;
        border-radius: 18px;
        padding: 24px 20px;
        text-align: center;
      }
      h1 { color: #b91c1c; font-size: 22px; margin: 0 0 10px; }
      p { color: #334155; font-size: 16px; line-height: 1.55; margin: 0; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
    </main>
  </body>
</html>`;
}

function sendHtml(res, statusCode, html) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(html);
}

export default async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    sendHtml(res, 405, renderApproveErrorHtml('Metode Tidak Diizinkan', 'Gunakan metode GET dari tautan WhatsApp.'));
    return;
  }

  const idTransaksi = String(getQueryParam(req, 'id') || '').trim();
  const approveKey = String(getQueryParam(req, 'key') || '').trim();

  if (!idTransaksi || !approveKey) {
    sendHtml(
      res,
      400,
      renderApproveErrorHtml(
        'Tautan Tidak Lengkap',
        'Parameter id transaksi atau key persetujuan tidak ditemukan pada tautan.'
      )
    );
    return;
  }

  try {
    const dbPath = resolveSharedDbPath();
    const state = readSharedDbState(dbPath);
    const kvRecord = await kvGetJson(`qris_tx:${idTransaksi}`);
    const dbRecord = state.qrisTransactions[idTransaksi] || null;
    const statelessPayload = verifyApproveKey(idTransaksi, approveKey);

    const existingRecord = kvRecord || dbRecord;

    if (!statelessPayload) {
      if (!existingRecord) {
        sendHtml(
          res,
          404,
          renderApproveErrorHtml(
            'Transaksi Tidak Ditemukan',
            `Transaksi ${idTransaksi} tidak ditemukan atau tautan persetujuan sudah kedaluwarsa.`
          )
        );
        return;
      }
      if (!existingRecord.approve_token || !safeEqualStrings(existingRecord.approve_token, approveKey)) {
        sendHtml(
          res,
          403,
          renderApproveErrorHtml(
            'Kunci Persetujuan Ditolak',
            'Kunci persetujuan (approveToken) tidak cocok dengan transaksi ini.'
          )
        );
        return;
      }
    }

    const baseTarget = existingRecord || {
      id_transaksi: idTransaksi,
      moduleType: statelessPayload.m === 'CPNS' ? 'CPNS' : 'SIPADU',
      userId: statelessPayload.uid || null,
      paket: statelessPayload.pkg || (statelessPayload.m === 'CPNS' ? 'Try Out CAT CPNS' : 'Dokumen SIPADU'),
      sku: statelessPayload.sku || (statelessPayload.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
      documentId: statelessPayload.doc || 'DOC-SIPADU',
      unlockedDocumentIds: Array.isArray(statelessPayload.docs) && statelessPayload.docs.length > 0
        ? statelessPayload.docs
        : [statelessPayload.doc || 'DOC-SIPADU'],
      schoolKey: statelessPayload.sk || undefined,
      harga_dasar: Number(statelessPayload.amt || 0),
      kode_unik: 0,
      total_bayar: Number(statelessPayload.amt || 0),
      qris_dinamis: '',
      status: 'PENDING',
      created_at: new Date(statelessPayload.iat || Date.now()).toISOString(),
      paid_at: null,
      confirmed_at: null,
      buyer_name: statelessPayload.bn || null,
      buyer_whatsapp: statelessPayload.bw || null,
      buyer_contact: statelessPayload.bc || null,
      approve_token: approveKey,
      issued_token: null,
      receipt_token: null,
    };

    if (statelessPayload) {
      if (!baseTarget.buyer_name && statelessPayload.bn) baseTarget.buyer_name = statelessPayload.bn;
      if (!baseTarget.buyer_whatsapp && statelessPayload.bw) baseTarget.buyer_whatsapp = statelessPayload.bw;
      if (!baseTarget.buyer_contact && statelessPayload.bc) baseTarget.buyer_contact = statelessPayload.bc;
    }

    if (
      baseTarget.status === 'LUNAS' &&
      baseTarget.issued_token &&
      (baseTarget.moduleType === 'CPNS' || baseTarget.receipt_token)
    ) {
      await kvSetJson(`qris_tx:${baseTarget.id_transaksi}`, baseTarget);
      sendHtml(
        res,
        200,
        renderApproveSuccessHtml({
          token: baseTarget.issued_token,
          paket: baseTarget.paket,
          totalBayar: baseTarget.total_bayar,
          idTransaksi: baseTarget.id_transaksi,
          buyerName: baseTarget.buyer_name,
          buyerWhatsapp: baseTarget.buyer_whatsapp,
          buyerContact: baseTarget.buyer_contact,
        })
      );
      return;
    }

    const nowMs = Date.now();
    const paidIso = new Date(nowMs).toISOString();
    baseTarget.status = 'LUNAS';
    baseTarget.paid_at = paidIso;

    let finalToken = baseTarget.issued_token;

    if (baseTarget.moduleType === 'CPNS' && baseTarget.userId && CPNS_PACKAGES_META[baseTarget.sku]) {
      const pkg = CPNS_PACKAGES_META[baseTarget.sku];
      const existingCpns = state.transactions[baseTarget.id_transaksi];
      const statelessToken = issueStatelessActiveToken({
        moduleType: 'CPNS',
        idTransaksi: baseTarget.id_transaksi,
        sku: pkg.sku,
        userId: baseTarget.userId,
        quotaTotal: pkg.quota,
        amount: baseTarget.total_bayar,
        paidAtMs: nowMs,
      });
      finalToken =
        (existingCpns?.token && existingCpns.token.length > 20 ? existingCpns.token : null) ||
        (baseTarget.issued_token && baseTarget.issued_token.length > 20 ? baseTarget.issued_token : null) ||
        statelessToken;

      const cpnsRecord = existingCpns
        ? {
            ...existingCpns,
            status: 'PAID',
            token: finalToken,
            quotaRemaining:
              existingCpns.quotaRemaining > 0 ? existingCpns.quotaRemaining : pkg.quota,
            reference: existingCpns.reference || `WA-APPROVE-${nowMs}`,
            paidAt: existingCpns.paidAt || paidIso,
          }
        : {
            merchantOrderId: baseTarget.id_transaksi,
            userId: baseTarget.userId,
            packageSku: pkg.sku,
            packageName: pkg.name,
            amount: baseTarget.total_bayar,
            quotaTotal: pkg.quota,
            quotaRemaining: pkg.quota,
            status: 'PAID',
            token: finalToken,
            paymentMethod: 'QRIS_BRI',
            paymentUrl: null,
            qrString: baseTarget.qris_dinamis || '',
            reference: `WA-APPROVE-${nowMs}`,
            createdAt: baseTarget.created_at,
            paidAt: paidIso,
          };

      state.transactions[baseTarget.id_transaksi] = cpnsRecord;
      state.tokenIndex[finalToken.toUpperCase()] = baseTarget.id_transaksi;
      baseTarget.issued_token = finalToken;
      await kvSetJson(`cpns_tx:${baseTarget.id_transaksi}`, cpnsRecord);
    } else {
      const sku = SIPADU_SKU_META[baseTarget.sku] ? baseTarget.sku : 'TIER_4K';
      const dur = SIPADU_SKU_META[sku].durationMs;
      const subscriptionExpiresAt = dur ? new Date(nowMs + dur).toISOString() : undefined;
      const receiptToken = issueReceiptTokenStandalone({
        merchantOrderId: baseTarget.id_transaksi,
        sku,
        documentId: baseTarget.documentId,
        unlockedDocumentIds: baseTarget.unlockedDocumentIds,
        schoolKey: baseTarget.schoolKey,
        amount: baseTarget.total_bayar,
        reference: `WA-APPROVE-${nowMs}`,
        paidAt: paidIso,
        subscriptionExpiresAt,
      });
      const statelessToken = issueStatelessActiveToken({
        moduleType: 'SIPADU',
        idTransaksi: baseTarget.id_transaksi,
        sku,
        amount: baseTarget.total_bayar,
        documentId: baseTarget.documentId,
        schoolKey: baseTarget.schoolKey,
        paidAtMs: nowMs,
      });
      finalToken =
        (baseTarget.issued_token && baseTarget.issued_token.length > 20 ? baseTarget.issued_token : null) ||
        statelessToken;

      const existingSipadu = state.sipaduAdminTokens[finalToken.toUpperCase()];
      const sipaduRec = {
        token: finalToken,
        sku,
        targetEmail:
          baseTarget.buyer_contact ||
          baseTarget.buyer_whatsapp ||
          existingSipadu?.targetEmail ||
          'qris-buyer',
        targetName: baseTarget.buyer_name || existingSipadu?.targetName || 'Pembeli SIPADU',
        schoolName: baseTarget.schoolKey || baseTarget.paket,
        merchantOrderId: baseTarget.id_transaksi,
        status: existingSipadu?.status === 'USED' ? 'USED' : 'ACTIVE',
        createdAt: existingSipadu?.createdAt || paidIso,
        usedAt: existingSipadu?.usedAt || null,
        receiptToken,
      };
      state.sipaduAdminTokens[finalToken.toUpperCase()] = sipaduRec;
      baseTarget.receipt_token = receiptToken;
      baseTarget.issued_token = finalToken;
      await kvSetJson(`sipadu_tok:${finalToken.toUpperCase()}`, sipaduRec);
    }

    state.qrisTransactions[baseTarget.id_transaksi] = baseTarget;
    writeSharedDbState(state, dbPath);
    await kvSetJson(`qris_tx:${baseTarget.id_transaksi}`, baseTarget);

    sendHtml(
      res,
      200,
      renderApproveSuccessHtml({
        token: finalToken,
        paket: baseTarget.paket,
        totalBayar: baseTarget.total_bayar,
        idTransaksi: baseTarget.id_transaksi,
        buyerName: baseTarget.buyer_name,
        buyerWhatsapp: baseTarget.buyer_whatsapp,
        buyerContact: baseTarget.buyer_contact,
      })
    );
  } catch (err) {
    sendHtml(
      res,
      500,
      renderApproveErrorHtml(
        'Terjadi Kesalahan Server',
        err instanceof Error ? err.message : 'Gagal memproses persetujuan pembayaran.'
      )
    );
  }
}
