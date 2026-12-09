import crypto from 'node:crypto';
import { URLSearchParams } from 'node:url';
import {
  CPNS_PACKAGES_META,
  deriveDeterministicCpnsUserId,
  kvSetJson,
  mintInstantGiftToken,
  readSharedDbState,
  resolveSharedDbPath,
  signAdminMasterBypassToken,
  SIPADU_SKU_META,
  verifyAdminMasterBypassToken,
  verifyAdminMasterPin,
  writeSharedDbState,
} from './_qrisShared.js';

const MAX_BODY_BYTES = 64 * 1024;
const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_FAILS = 15;
const failedPinAttempts = new Map();

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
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

async function readBodyPayload(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      return trimmed ? JSON.parse(trimmed) : {};
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body;
    }
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const err = new Error('Payload melebihi batas maksimal.');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getClientKey(req) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.socket?.remoteAddress || 'local');
}

function checkRateLimit(clientKey) {
  const now = Date.now();
  const entry = failedPinAttempts.get(clientKey);
  if (!entry) return true;
  if (now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedPinAttempts.delete(clientKey);
    return true;
  }
  return entry.count < LOGIN_MAX_FAILS;
}

function recordFailedAttempt(clientKey) {
  const now = Date.now();
  const entry = failedPinAttempts.get(clientKey);
  if (!entry || now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedPinAttempts.set(clientKey, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
}

export function clearAdminBypassRateLimitForTests() {
  failedPinAttempts.clear();
}

export default async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      const authHeader = String(req.headers?.['x-admin-bypass'] || req.headers?.authorization || '').trim();
      const verified = verifyAdminMasterBypassToken(authHeader);
      const pinConfigured = Boolean(String(process.env.ADMIN_MASTER_PIN || '').trim());
      const includeCatalog = getQueryParam(req, 'catalog') === '1';

      sendJson(res, 200, {
        ok: true,
        data: {
          authenticated: Boolean(verified),
          bypassPayment: Boolean(verified?.bypassPayment),
          expiresAt: verified ? new Date(verified.exp).toISOString() : null,
          pinConfigured,
          ...(includeCatalog && verified
            ? {
                cpnsPackages: Object.values(CPNS_PACKAGES_META),
                sipaduPackages: Object.entries(SIPADU_SKU_META).map(([sku, meta]) => ({
                  sku,
                  label: meta.label,
                  amount: meta.amount,
                  durationMs: meta.durationMs,
                })),
              }
            : {}),
        },
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        error: `Metode ${method} tidak diizinkan.`,
      });
      return;
    }

    const body = await readBodyPayload(req);
    const action = String(body?.action || (body?.pin !== undefined ? 'login' : '')).trim().toLowerCase();

    if (action === 'login') {
      const clientKey = getClientKey(req);
      if (!checkRateLimit(clientKey)) {
        sendJson(res, 429, {
          ok: false,
          error: 'Terlalu banyak percobaan PIN salah. Tunggu sebentar lalu coba lagi.',
        });
        return;
      }

      const check = verifyAdminMasterPin(body?.pin, process.env);
      if (!check.configured) {
        sendJson(res, 503, {
          ok: false,
          error: 'ADMIN_MASTER_PIN belum diatur di Environment Variables server.',
        });
        return;
      }
      if (!check.ok) {
        recordFailedAttempt(clientKey);
        sendJson(res, 401, {
          ok: false,
          error: 'PIN Rahasia Salah',
        });
        return;
      }

      failedPinAttempts.delete(clientKey);
      const issued = signAdminMasterBypassToken(process.env);
      sendJson(res, 200, {
        ok: true,
        data: {
          authenticated: true,
          bypassPayment: true,
          bypassToken: issued.token,
          expiresAt: issued.expiresAt,
          cpnsPackages: Object.values(CPNS_PACKAGES_META),
          sipaduPackages: Object.entries(SIPADU_SKU_META).map(([sku, meta]) => ({
            sku,
            label: meta.label,
            amount: meta.amount,
            durationMs: meta.durationMs,
          })),
        },
      });
      return;
    }

    // All privileged actions below require a verified Master Admin Bypass Bearer token
    const authHeader = String(req.headers?.['x-admin-bypass'] || req.headers?.authorization || '').trim();
    const verifiedSession = verifyAdminMasterBypassToken(authHeader);
    if (!verifiedSession) {
      sendJson(res, 401, {
        ok: false,
        error: 'Akses ditolak: sesi Ruang Admin tidak valid atau telah berakhir.',
      });
      return;
    }

    if (action === 'generate-token') {
      const sku = String(body?.sku || '').trim().toUpperCase();
      if (!(sku in CPNS_PACKAGES_META) && !(sku in SIPADU_SKU_META)) {
        sendJson(res, 400, {
          ok: false,
          error: 'Pilih jenis paket SIPADU atau Try Out CPNS yang valid.',
        });
        return;
      }

      const minted = mintInstantGiftToken(
        {
          sku,
          targetEmail: body?.targetEmail,
          schoolKey: body?.schoolKey,
        },
        process.env
      );

      // Persist best-effort record in shared DB & KV for visibility/quota accounting
      try {
        const dbPath = resolveSharedDbPath();
        const state = readSharedDbState(dbPath);
        if (minted.tokenType === 'SIPADU') {
          const rec = {
            token: minted.token,
            sku: minted.sku,
            targetEmail: String(body?.targetEmail || 'vip-gift@sipadu.my.id').trim(),
            targetName: String(body?.targetName || 'Tamu VIP / Kerabat Admin').trim(),
            schoolName: String(body?.schoolName || 'Satuan Pendidikan (Gift Admin)').trim(),
            merchantOrderId: minted.merchantOrderId,
            status: 'ACTIVE',
            createdAt: minted.createdAt,
            usedAt: null,
            receiptToken: minted.receiptToken,
          };
          state.sipaduAdminTokens[minted.token] = rec;
          writeSharedDbState(state, dbPath);
          await kvSetJson(`sipadu_tok:${minted.token}`, rec);
        } else {
          const targetEmail = String(body?.targetEmail || '').trim().toLowerCase();
          const boundUserId = targetEmail ? deriveDeterministicCpnsUserId(targetEmail) : '*';
          const cpnsRec = {
            merchantOrderId: minted.merchantOrderId,
            userId: boundUserId,
            packageSku: minted.sku,
            packageName: minted.packageName,
            amount: 0,
            quotaTotal: minted.quotaTotal || 1,
            quotaRemaining: minted.quotaTotal || 1,
            status: 'PAID',
            token: minted.token,
            paymentMethod: 'ADMIN',
            paymentUrl: null,
            qrString: null,
            reference: `MASTER-BYPASS-${Date.now()}`,
            createdAt: minted.createdAt,
            paidAt: minted.createdAt,
          };
          state.transactions[minted.merchantOrderId] = cpnsRec;
          state.tokenIndex[minted.token] = minted.merchantOrderId;
          writeSharedDbState(state, dbPath);
        }
      } catch {
        // Stateless token remains valid even if local FS is ephemeral
      }

      sendJson(res, 200, {
        ok: true,
        data: minted,
      });
      return;
    }

    if (action === 'verify') {
      sendJson(res, 200, {
        ok: true,
        data: {
          authenticated: true,
          bypassPayment: true,
          expiresAt: new Date(verifiedSession.exp).toISOString(),
        },
      });
      return;
    }

    sendJson(res, 400, {
      ok: false,
      error: 'Aksi tidak dikenali pada endpoint admin-bypass.',
    });
  } catch (err) {
    const status = err?.statusCode === 413 ? 413 : err instanceof SyntaxError ? 400 : 500;
    const message =
      status === 413
        ? 'Ukuran permintaan melebihi batas.'
        : status === 400
          ? 'Format JSON permintaan tidak valid.'
          : 'Terjadi kesalahan server saat memproses sesi Admin.';
    sendJson(res, status, { ok: false, error: message });
  }
}

export { crypto };
