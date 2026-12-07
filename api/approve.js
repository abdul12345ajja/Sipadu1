import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { URLSearchParams } from 'node:url';

const CPNS_QUOTA_BY_SKU = {
  CPNS_REGULER: { name: 'Paket Reguler CPNS 2026', quota: 1, amount: 15000 },
  CPNS_HEMAT: { name: 'Paket Hemat CPNS 2026', quota: 2, amount: 25000 },
  CPNS_INTENSIF: { name: 'Paket Intensif CPNS 2026', quota: 3, amount: 35000 },
};

const SIPADU_PRICING_BY_SKU = {
  TIER_2K: { amount: 2000, durationMs: 0 },
  TIER_3K: { amount: 3000, durationMs: 0 },
  TIER_4K: { amount: 4000, durationMs: 0 },
  TIER_8K: { amount: 8000, durationMs: 0 },
  TIER_15K: { amount: 15000, durationMs: 0 },
  TIER_35K: { amount: 35000, durationMs: 0 },
  TIER_100K: { amount: 100000, durationMs: 0 },
  BUNDLE_MAPEL_TEACHER: { amount: 60000, durationMs: 0 },
  TEACHER_YEARLY: { amount: 150000, durationMs: 365 * 24 * 60 * 60 * 1000 },
  BUNDLE_KEPSEK: { amount: 170000, durationMs: 365 * 24 * 60 * 60 * 1000 },
  SCHOOL_ALL_IN_ONE: { amount: 2000000, durationMs: 365 * 24 * 60 * 60 * 1000 },
};

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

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

function safeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a ?? ''), 'utf8');
  const bufB = Buffer.from(String(b ?? ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
    `Kode Token Akses Anda: *${token}*`,
    `ID Transaksi: ${idTransaksi}`,
    '',
    'Silakan masukkan kode token di atas pada aplikasi SIPADU / halaman ujian (atau halaman Anda akan terbuka otomatis). Terima kasih!',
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
        max-width: 520px;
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
        font-size: 22px;
        line-height: 1.4;
        font-weight: 800;
      }
      .token-box {
        background: #0b192c;
        color: #ffffff;
        border-radius: 14px;
        padding: 16px;
        text-align: center;
        margin-bottom: 18px;
      }
      .token-label {
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #cbd5e1;
        margin-bottom: 6px;
      }
      .token-value {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 26px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #34d399;
        word-break: break-all;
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
        min-height: 56px;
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
        <div class="token-label">Kode Token Pembeli</div>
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
        Kirim Token ke WA Pembeli
      </a>

      <button type="button" class="btn-copy" id="copy-btn" data-token="${safeToken}">
        Salin Kode Token
      </button>

      <p class="note">
        Halaman pembeli juga otomatis terbuka dalam beberapa detik setelah persetujuan ini.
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

function generateAccessToken(prefix, state) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `${prefix}-${code}`;
    if (!state.tokenIndex?.[candidate] && !state.sipaduAdminTokens?.[candidate]) {
      return candidate;
    }
  }
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function issueReceiptTokenStandalone(params) {
  const secret = (
    process.env.PAYMENT_TOKEN_SECRET ||
    process.env.AUTH_SESSION_SECRET ||
    process.env.GEMINI_API_KEY ||
    EPHEMERAL_FALLBACK_SECRET
  ).trim();
  const encoded = Buffer.from(
    JSON.stringify({
      type: 'sipadu_qris_receipt_v5',
      merchantOrderId: params.merchantOrderId,
      sku: params.sku,
      documentId: params.documentId,
      unlockedDocumentIds: params.unlockedDocumentIds,
      schoolKey: params.schoolKey || '',
      lockedFieldsSnapshot: null,
      amount: params.amount,
      reference: params.reference,
      paidAt: params.paidAt,
      subscriptionExpiresAt: params.subscriptionExpiresAt || null,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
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

  const dbPath =
    process.env.SIPADU_DB_PATH || path.resolve(process.cwd(), '.data', 'cpns-platform.json');

  try {
    if (!fs.existsSync(dbPath)) {
      sendHtml(
        res,
        404,
        renderApproveErrorHtml(
          'Transaksi Tidak Ditemukan',
          `Transaksi ${idTransaksi} belum tercatat di penyimpanan server.`
        )
      );
      return;
    }

    const raw = fs.readFileSync(dbPath, 'utf8');
    const state = JSON.parse(raw);
    state.transactions = state.transactions || {};
    state.tokenIndex = state.tokenIndex || {};
    state.sipaduAdminTokens = state.sipaduAdminTokens || {};
    state.qrisTransactions = state.qrisTransactions || {};

    const target = state.qrisTransactions[idTransaksi];
    if (!target) {
      sendHtml(
        res,
        404,
        renderApproveErrorHtml(
          'Transaksi Tidak Ditemukan',
          `Transaksi ${idTransaksi} tidak ditemukan pada sistem.`
        )
      );
      return;
    }

    if (!target.approve_token || !safeEqualStrings(target.approve_token, approveKey)) {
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

    if (target.status === 'LUNAS' && target.issued_token) {
      sendHtml(
        res,
        200,
        renderApproveSuccessHtml({
          token: target.issued_token,
          paket: target.paket,
          totalBayar: target.total_bayar,
          idTransaksi: target.id_transaksi,
          buyerName: target.buyer_name,
          buyerWhatsapp: target.buyer_whatsapp,
          buyerContact: target.buyer_contact,
        })
      );
      return;
    }

    const nowMs = Date.now();
    const paidIso = new Date(nowMs).toISOString();
    target.status = 'LUNAS';
    target.paid_at = paidIso;

    let finalToken = target.issued_token;

    if (target.moduleType === 'CPNS' && target.userId && CPNS_QUOTA_BY_SKU[target.sku]) {
      const pkg = CPNS_QUOTA_BY_SKU[target.sku];
      const existingCpns = state.transactions[target.id_transaksi];
      finalToken =
        existingCpns?.token || target.issued_token || generateAccessToken('CPNS2026', state);

      state.transactions[target.id_transaksi] = existingCpns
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
            merchantOrderId: target.id_transaksi,
            userId: target.userId,
            packageSku: target.sku,
            packageName: pkg.name,
            amount: target.total_bayar,
            quotaTotal: pkg.quota,
            quotaRemaining: pkg.quota,
            status: 'PAID',
            token: finalToken,
            paymentMethod: 'QRIS_BRI',
            paymentUrl: null,
            qrString: target.qris_dinamis,
            reference: `WA-APPROVE-${nowMs}`,
            createdAt: target.created_at,
            paidAt: paidIso,
          };
      state.tokenIndex[finalToken.toUpperCase()] = target.id_transaksi;
      target.issued_token = finalToken;
    } else {
      const sku = SIPADU_PRICING_BY_SKU[target.sku] ? target.sku : 'TIER_4K';
      const dur = SIPADU_PRICING_BY_SKU[sku].durationMs;
      const subscriptionExpiresAt = dur ? new Date(nowMs + dur).toISOString() : undefined;
      const receiptToken = issueReceiptTokenStandalone({
        merchantOrderId: target.id_transaksi,
        sku,
        documentId: target.documentId,
        unlockedDocumentIds: target.unlockedDocumentIds,
        schoolKey: target.schoolKey,
        amount: target.total_bayar,
        reference: `WA-APPROVE-${nowMs}`,
        paidAt: paidIso,
        subscriptionExpiresAt,
      });
      finalToken = target.issued_token || generateAccessToken('SIPADU', state);
      const existingSipadu = state.sipaduAdminTokens[finalToken.toUpperCase()];
      state.sipaduAdminTokens[finalToken.toUpperCase()] = {
        token: finalToken,
        sku,
        targetEmail:
          target.buyer_contact || target.buyer_whatsapp || existingSipadu?.targetEmail || 'qris-buyer',
        targetName: target.buyer_name || existingSipadu?.targetName || 'Pembeli SIPADU',
        schoolName: target.schoolKey || target.paket,
        merchantOrderId: target.id_transaksi,
        status: existingSipadu?.status === 'USED' ? 'USED' : 'ACTIVE',
        createdAt: existingSipadu?.createdAt || paidIso,
        usedAt: existingSipadu?.usedAt || null,
        receiptToken,
      };
      target.receipt_token = receiptToken;
      target.issued_token = finalToken;
    }

    state.qrisTransactions[target.id_transaksi] = target;
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const tmpPath = `${dbPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, dbPath);

    sendHtml(
      res,
      200,
      renderApproveSuccessHtml({
        token: finalToken,
        paket: target.paket,
        totalBayar: target.total_bayar,
        idTransaksi: target.id_transaksi,
        buyerName: target.buyer_name,
        buyerWhatsapp: target.buyer_whatsapp,
        buyerContact: target.buyer_contact,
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
