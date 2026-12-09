import { URLSearchParams } from 'node:url';
import {
  kvDeleteKey,
  kvGetJson,
  kvSetJson,
  readSharedDbState,
  resolveSharedDbPath,
  verifyRevokeLink,
  writeSharedDbState,
} from '../_qrisShared.js';

function escapeHtml(raw) {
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

function sendHtml(res, statusCode, html) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(html);
}

export function renderRevokeSuccessHtml({ orderId, revokedAt }) {
  const safeId = escapeHtml(orderId);
  const safeTime = escapeHtml(
    new Date(revokedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
  );
  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Token Dibatalkan — SIPADU</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #fef2f2;
        color: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px 14px;
      }
      .card {
        width: 100%;
        max-width: 520px;
        background: #ffffff;
        border: 2.5px solid #dc2626;
        border-radius: 20px;
        padding: 24px 20px;
        box-shadow: 0 20px 44px -16px rgba(220, 38, 38, 0.25);
        text-align: center;
      }
      .banner {
        background: #dc2626;
        color: #ffffff;
        border-radius: 16px;
        padding: 20px 16px;
        margin-bottom: 18px;
      }
      .headline {
        margin: 0;
        font-size: 20px;
        line-height: 1.4;
        font-weight: 800;
        word-break: break-word;
      }
      .details {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 14px 16px;
        font-size: 14px;
        line-height: 1.6;
        text-align: left;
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
      .note {
        margin: 14px 0 0;
        font-size: 13px;
        color: #64748b;
        line-height: 1.5;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="banner">
        <h1 class="headline">🚫 TOKEN DIBATALKAN!</h1>
      </div>
      <div class="details">
        <div class="row"><span class="lbl">Status</span><span class="val" style="color:#dc2626;">DIBATALKAN (REVOKED)</span></div>
        <div class="row"><span class="lbl">Order ID</span><span class="val" style="font-family:monospace;">${safeId}</span></div>
        <div class="row"><span class="lbl">Waktu Pembatalan</span><span class="val">${safeTime}</span></div>
      </div>
      <p class="note">
        Pesanan dan token untuk transaksi ini telah dinonaktifkan karena dana tidak masuk ke BRImerchant. Pembeli tidak dapat mengaktifkan maupun memakai token tersebut.
      </p>
    </main>
  </body>
</html>`;
}

export function renderRevokeErrorHtml(title, message) {
  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Pembatalan Gagal — SIPADU</title>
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
      h1 { color: #b91c1c; font-size: 20px; margin: 0 0 10px; }
      p { color: #334155; font-size: 15px; line-height: 1.55; margin: 0; }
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

export default async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    sendHtml(
      res,
      405,
      renderRevokeErrorHtml('Metode Tidak Diizinkan', 'Gunakan tautan GET dari WhatsApp.')
    );
    return;
  }

  const orderId = String(getQueryParam(req, 'id') || '').trim();
  const sig = String(getQueryParam(req, 's') || '').trim();

  if (!orderId || !sig) {
    sendHtml(
      res,
      400,
      renderRevokeErrorHtml(
        'Tautan Pembatalan Tidak Lengkap',
        'Parameter id dan s wajib disertakan untuk membatalkan pesanan.'
      )
    );
    return;
  }

  if (!verifyRevokeLink(orderId, sig)) {
    sendHtml(
      res,
      403,
      renderRevokeErrorHtml(
        'Tanda Tangan Pembatalan Ditolak',
        'Tanda tangan HMAC (s) tidak cocok dengan Order ID tersebut.'
      )
    );
    return;
  }

  const revokedAt = new Date().toISOString();

  try {
    const dbPath = resolveSharedDbPath();
    const state = readSharedDbState(dbPath);
    state.revokedOrders[orderId] = { orderId, revokedAt };
    delete state.approvedOrders[orderId];

    const existingQris = state.qrisTransactions[orderId];
    if (existingQris) {
      state.qrisTransactions[orderId] = {
        ...existingQris,
        status: 'DIBATALKAN',
        issued_token: null,
        receipt_token: null,
      };
    }

    const existingCpns = state.transactions[orderId];
    if (existingCpns) {
      state.transactions[orderId] = {
        ...existingCpns,
        status: 'FAILED',
        quotaRemaining: 0,
        token: null,
      };
    }

    for (const [tokKey, tokRec] of Object.entries(state.sipaduAdminTokens)) {
      if (tokRec && tokRec.merchantOrderId === orderId) {
        state.sipaduAdminTokens[tokKey] = {
          ...tokRec,
          status: 'REVOKED',
          receiptToken: null,
        };
      }
    }

    writeSharedDbState(state, dbPath);

    const REVOKED_TTL_SECONDS = 365 * 24 * 60 * 60;
    await kvSetJson(`revoked_tx:${orderId}`, { orderId, revokedAt }, REVOKED_TTL_SECONDS);
    await kvDeleteKey(`approved_tx:${orderId}`);

    const kvQris = await kvGetJson(`qris_tx:${orderId}`);
    if (kvQris) {
      await kvSetJson(
        `qris_tx:${orderId}`,
        {
          ...kvQris,
          status: 'DIBATALKAN',
          issued_token: null,
          receipt_token: null,
        },
        REVOKED_TTL_SECONDS
      );
    }
  } catch {
    // Non-blocking storage sync
  }

  sendHtml(res, 200, renderRevokeSuccessHtml({ orderId, revokedAt }));
}
