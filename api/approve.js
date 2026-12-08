import { URLSearchParams } from 'node:url';
import {
  CPNS_PACKAGES_META,
  SIPADU_SKU_META,
  deriveDeterministicToken,
  issueReceiptTokenStandalone,
  kvDeleteKey,
  kvGetJson,
  kvSetJson,
  readSharedDbState,
  resolveSharedDbPath,
  safeEqualStrings,
  verifyApproveKey,
  verifyStatelessOrderLink,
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
    `Kode Token Aktif: *${token}*`,
    `Order ID: ${idTransaksi}`,
    '',
    'Silakan masukkan Kode Token Aktif di atas pada halaman pembayaran / validasi token di aplikasi SIPADU. Token berlaku tanpa batas waktu kadaluarsa. Terima kasih!',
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
        background: #ecfdf5;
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
        border: 2.5px solid #059669;
        border-radius: 20px;
        padding: 24px 20px;
        box-shadow: 0 20px 44px -16px rgba(5, 150, 105, 0.35);
      }
      .banner {
        background: #059669;
        color: #ffffff;
        border-radius: 16px;
        padding: 20px 18px;
        margin-bottom: 18px;
        text-align: center;
      }
      .headline {
        margin: 0;
        color: #ffffff;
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
        font-size: 26px;
        line-height: 1.35;
        font-weight: 800;
        letter-spacing: 0.06em;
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
        <h1 class="headline">✅ PEMBAYARAN DISETUJUI! Kode Token Aktif: ${safeToken}</h1>
      </div>

      <div class="token-box">
        <div class="token-label">Kode Token Aktif (${safePaket})</div>
        <div class="token-value">${safeToken}</div>
      </div>

      <div class="details">
        <div class="row"><span class="lbl">Status</span><span class="val" style="color:#059669;">PAID (LUNAS)</span></div>
        <div class="row"><span class="lbl">Paket</span><span class="val">${safePaket}</span></div>
        <div class="row"><span class="lbl">Nominal</span><span class="val">${safeNominal}</span></div>
        <div class="row"><span class="lbl">Pembeli</span><span class="val">${safeBuyer}</span></div>
        <div class="row"><span class="lbl">Email / WA</span><span class="val">${safeContact}</span></div>
        <div class="row"><span class="lbl">Order ID</span><span class="val" style="font-family:monospace;font-size:13px;">${safeId}</span></div>
      </div>

      <a class="btn-wa" href="${waHref}" target="_blank" rel="noopener noreferrer">
        Kirim Kode Token ke Pembeli
      </a>

      <button type="button" class="btn-copy" id="copy-btn" data-token="${safeToken}">
        Salin Kode Token
      </button>

      <p class="note">
        Link dan token ini bersifat deterministik tanpa batas waktu kadaluarsa. Klik tombol di atas untuk mengirim kode token ke WhatsApp pembeli.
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
    sendHtml(
      res,
      405,
      renderApproveErrorHtml('Metode Tidak Diizinkan', 'Gunakan metode GET dari tautan WhatsApp.')
    );
    return;
  }

  const pParam = String(getQueryParam(req, 'p') || '').trim();
  const sParam = String(getQueryParam(req, 's') || '').trim();
  const idTransaksi = String(getQueryParam(req, 'id') || '').trim();
  const approveKey = String(getQueryParam(req, 'key') || '').trim();

  try {
    let verifiedOrder = null;

    if (pParam || sParam) {
      if (!pParam || !sParam) {
        sendHtml(
          res,
          400,
          renderApproveErrorHtml(
            'Tautan Tidak Lengkap',
            'Parameter p dan s pada tautan persetujuan wajib disertakan lengkap.'
          )
        );
        return;
      }
      const signed = verifyStatelessOrderLink(pParam, sParam);
      if (!signed) {
        sendHtml(
          res,
          403,
          renderApproveErrorHtml(
            'Tanda Tangan Tidak Valid',
            'Tanda tangan HMAC (s) tidak cocok dengan payload (p).'
          )
        );
        return;
      }
      verifiedOrder = {
        mode: 'ps',
        orderId: signed.orderId,
        pkg: signed.pkg,
        amount: signed.amount,
        buyer: signed.buyer,
        buyerName: signed.bn || '',
        buyerWhatsapp: signed.wa || signed.buyer || '',
        moduleType: signed.m,
        sku: signed.sku || (signed.m === 'CPNS' ? 'CPNS_REGULER' : 'TIER_4K'),
        documentId: signed.doc || `DOC-${signed.sku || 'SIPADU'}`,
        unlockedDocumentIds:
          Array.isArray(signed.docs) && signed.docs.length > 0
            ? signed.docs
            : [signed.doc || `DOC-${signed.sku || 'SIPADU'}`],
        schoolKey: signed.sk || undefined,
        userId: signed.uid || null,
        approveKey: sParam,
      };
    } else if (idTransaksi && approveKey) {
      const statelessPayload = verifyApproveKey(idTransaksi, approveKey);
      if (statelessPayload) {
        const isCpns = statelessPayload.m === 'CPNS';
        verifiedOrder = {
          mode: 'idkey',
          orderId: idTransaksi,
          pkg: statelessPayload.pkg || (isCpns ? 'Try Out CAT CPNS' : 'Dokumen SIPADU'),
          amount: Number(statelessPayload.amt || 0),
          buyer: statelessPayload.bc || statelessPayload.bw || statelessPayload.bn || '',
          buyerName: statelessPayload.bn || '',
          buyerWhatsapp: statelessPayload.bw || statelessPayload.bc || '',
          moduleType: isCpns ? 'CPNS' : 'SIPADU',
          sku: statelessPayload.sku || (isCpns ? 'CPNS_REGULER' : 'TIER_4K'),
          documentId: statelessPayload.doc || 'DOC-SIPADU',
          unlockedDocumentIds:
            Array.isArray(statelessPayload.docs) && statelessPayload.docs.length > 0
              ? statelessPayload.docs
              : [statelessPayload.doc || 'DOC-SIPADU'],
          schoolKey: statelessPayload.sk || undefined,
          userId: statelessPayload.uid || null,
          approveKey,
        };
      } else {
        // Fallback lookup for legacy DB/KV records created before stateless signing
        const dbPath = resolveSharedDbPath();
        const state = readSharedDbState(dbPath);
        const kvRecord = await kvGetJson(`qris_tx:${idTransaksi}`);
        const existingRecord = kvRecord || state.qrisTransactions[idTransaksi] || null;
        if (!existingRecord) {
          sendHtml(
            res,
            403,
            renderApproveErrorHtml(
              'Kunci Persetujuan Tidak Valid',
              'Tautan persetujuan tidak valid atau tidak memiliki tanda tangan yang sah.'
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
              'Kunci persetujuan tidak cocok dengan transaksi ini.'
            )
          );
          return;
        }
        verifiedOrder = {
          mode: 'legacy_db',
          orderId: existingRecord.id_transaksi,
          pkg: existingRecord.paket,
          amount: Number(existingRecord.total_bayar || 0),
          buyer: existingRecord.buyer_contact || existingRecord.buyer_whatsapp || existingRecord.buyer_name || '',
          buyerName: existingRecord.buyer_name || '',
          buyerWhatsapp: existingRecord.buyer_whatsapp || existingRecord.buyer_contact || '',
          moduleType: existingRecord.moduleType === 'CPNS' ? 'CPNS' : 'SIPADU',
          sku: existingRecord.sku,
          documentId: existingRecord.documentId,
          unlockedDocumentIds: existingRecord.unlockedDocumentIds || [existingRecord.documentId],
          schoolKey: existingRecord.schoolKey || undefined,
          userId: existingRecord.userId || null,
          approveKey,
        };
      }
    } else {
      sendHtml(
        res,
        400,
        renderApproveErrorHtml(
          'Tautan Tidak Lengkap',
          'Parameter persetujuan (p & s) tidak ditemukan pada tautan.'
        )
      );
      return;
    }

    // Derive deterministic active token purely from HMAC-SHA256(orderId + pkg, AUTH_SESSION_SECRET)
    const deterministicToken = deriveDeterministicToken(
      verifiedOrder.orderId,
      verifiedOrder.pkg,
      verifiedOrder.moduleType
    );

    const nowMs = Date.now();
    const paidIso = new Date(nowMs).toISOString();

    // Best-effort sync to KV / local DB when available (never fails or blocks approval)
    try {
      const dbPath = resolveSharedDbPath();
      const state = readSharedDbState(dbPath);
      const kvExisting = await kvGetJson(`qris_tx:${verifiedOrder.orderId}`);
      const existingTx = kvExisting || state.qrisTransactions[verifiedOrder.orderId] || null;

      const updatedQris = {
        ...(existingTx || {}),
        id_transaksi: verifiedOrder.orderId,
        moduleType: verifiedOrder.moduleType,
        userId: existingTx?.userId || verifiedOrder.userId || null,
        paket: verifiedOrder.pkg,
        sku: existingTx?.sku || verifiedOrder.sku,
        documentId: existingTx?.documentId || verifiedOrder.documentId,
        unlockedDocumentIds:
          existingTx?.unlockedDocumentIds || verifiedOrder.unlockedDocumentIds,
        schoolKey: existingTx?.schoolKey || verifiedOrder.schoolKey,
        harga_dasar: existingTx?.harga_dasar ?? verifiedOrder.amount,
        kode_unik: existingTx?.kode_unik ?? 0,
        total_bayar: existingTx?.total_bayar ?? verifiedOrder.amount,
        qris_dinamis: existingTx?.qris_dinamis || '',
        status: 'LUNAS',
        created_at: existingTx?.created_at || paidIso,
        paid_at: existingTx?.paid_at || paidIso,
        confirmed_at: existingTx?.confirmed_at || paidIso,
        buyer_name: existingTx?.buyer_name || verifiedOrder.buyerName || null,
        buyer_whatsapp: existingTx?.buyer_whatsapp || verifiedOrder.buyerWhatsapp || null,
        buyer_contact: existingTx?.buyer_contact || verifiedOrder.buyer || null,
        approve_token: existingTx?.approve_token || verifiedOrder.approveKey,
        issued_token: deterministicToken,
        receipt_token: existingTx?.receipt_token || null,
      };

      if (verifiedOrder.moduleType === 'CPNS' && CPNS_PACKAGES_META[updatedQris.sku]) {
        const pkg = CPNS_PACKAGES_META[updatedQris.sku];
        const existingCpns = state.transactions[verifiedOrder.orderId];
        const cpnsRecord = existingCpns
          ? {
              ...existingCpns,
              status: 'PAID',
              token: deterministicToken,
              quotaRemaining:
                existingCpns.quotaRemaining > 0 ? existingCpns.quotaRemaining : pkg.quota,
              reference: existingCpns.reference || `WA-APPROVE-${nowMs}`,
              paidAt: existingCpns.paidAt || paidIso,
            }
          : updatedQris.userId
            ? {
                merchantOrderId: verifiedOrder.orderId,
                userId: updatedQris.userId,
                packageSku: pkg.sku,
                packageName: pkg.name,
                amount: updatedQris.total_bayar,
                quotaTotal: pkg.quota,
                quotaRemaining: pkg.quota,
                status: 'PAID',
                token: deterministicToken,
                paymentMethod: 'QRIS_BRI',
                paymentUrl: null,
                qrString: updatedQris.qris_dinamis || '',
                reference: `WA-APPROVE-${nowMs}`,
                createdAt: updatedQris.created_at,
                paidAt: paidIso,
              }
            : null;
        if (cpnsRecord) {
          state.transactions[verifiedOrder.orderId] = cpnsRecord;
          state.tokenIndex[deterministicToken.toUpperCase()] = verifiedOrder.orderId;
          await kvSetJson(`cpns_tx:${verifiedOrder.orderId}`, cpnsRecord);
        }
      } else {
        const sku = SIPADU_SKU_META[updatedQris.sku] ? updatedQris.sku : 'TIER_4K';
        const dur = SIPADU_SKU_META[sku].durationMs;
        const subscriptionExpiresAt = dur ? new Date(nowMs + dur).toISOString() : undefined;
        const receiptToken = issueReceiptTokenStandalone({
          merchantOrderId: verifiedOrder.orderId,
          sku,
          documentId: updatedQris.documentId,
          unlockedDocumentIds: updatedQris.unlockedDocumentIds,
          schoolKey: updatedQris.schoolKey,
          amount: updatedQris.total_bayar,
          reference: deterministicToken,
          paidAt: paidIso,
          subscriptionExpiresAt,
        });
        updatedQris.receipt_token = receiptToken;

        const existingSipadu = state.sipaduAdminTokens[deterministicToken.toUpperCase()];
        const sipaduRec = {
          token: deterministicToken,
          sku,
          targetEmail:
            updatedQris.buyer_contact ||
            updatedQris.buyer_whatsapp ||
            existingSipadu?.targetEmail ||
            'qris-buyer',
          targetName:
            updatedQris.buyer_name || existingSipadu?.targetName || 'Pembeli SIPADU',
          schoolName: updatedQris.schoolKey || updatedQris.paket,
          merchantOrderId: verifiedOrder.orderId,
          status: existingSipadu?.status === 'USED' ? 'USED' : 'ACTIVE',
          createdAt: existingSipadu?.createdAt || paidIso,
          usedAt: existingSipadu?.usedAt || null,
          receiptToken,
        };
        state.sipaduAdminTokens[deterministicToken.toUpperCase()] = sipaduRec;
        await kvSetJson(`sipadu_tok:${deterministicToken.toUpperCase()}`, sipaduRec);
      }

      delete state.revokedOrders[verifiedOrder.orderId];
      state.approvedOrders[verifiedOrder.orderId] = {
        orderId: verifiedOrder.orderId,
        approvedAt: paidIso,
        token: deterministicToken,
      };
      state.qrisTransactions[verifiedOrder.orderId] = updatedQris;
      writeSharedDbState(state, dbPath);
      await kvDeleteKey(`revoked_tx:${verifiedOrder.orderId}`);
      await kvSetJson(
        `approved_tx:${verifiedOrder.orderId}`,
        { orderId: verifiedOrder.orderId, approvedAt: paidIso, token: deterministicToken },
        365 * 24 * 60 * 60
      );
      await kvSetJson(`qris_tx:${verifiedOrder.orderId}`, updatedQris);
    } catch {
      // Pure stateless mode succeeds even when disk/KV storage is unavailable
    }

    sendHtml(
      res,
      200,
      renderApproveSuccessHtml({
        token: deterministicToken,
        paket: verifiedOrder.pkg,
        totalBayar: verifiedOrder.amount,
        idTransaksi: verifiedOrder.orderId,
        buyerName: verifiedOrder.buyerName,
        buyerWhatsapp: verifiedOrder.buyerWhatsapp,
        buyerContact: verifiedOrder.buyer,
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
