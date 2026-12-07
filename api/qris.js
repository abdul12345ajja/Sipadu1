import fs from 'node:fs';
import path from 'node:path';
import { URLSearchParams } from 'node:url';
import QRCode from 'qrcode';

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

function normalizeStaticQrisInput(raw) {
  let cleaned = String(raw || '').trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned.replace(/[\r\n\t]+/g, '').trim();
}

function computeCrc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= (payload.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function extractEmvTag(qris, targetTag) {
  let idx = 0;
  while (idx + 4 <= qris.length) {
    const tag = qris.slice(idx, idx + 2);
    const lenStr = qris.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(lenStr)) break;
    const len = Number(lenStr);
    const valStart = idx + 4;
    const valEnd = valStart + len;
    if (valEnd > qris.length) break;
    if (tag === targetTag) {
      return qris.slice(valStart, valEnd);
    }
    if (tag === '63') break;
    idx = valEnd;
  }
  return null;
}

function stripExistingTag54(bodyBeforeCountry) {
  let idx = 0;
  let result = '';
  let parsedCleanly = true;

  while (idx + 4 <= bodyBeforeCountry.length) {
    const tag = bodyBeforeCountry.slice(idx, idx + 2);
    const lenStr = bodyBeforeCountry.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(lenStr)) {
      parsedCleanly = false;
      break;
    }
    const len = Number(lenStr);
    const endIdx = idx + 4 + len;
    if (endIdx > bodyBeforeCountry.length) {
      parsedCleanly = false;
      break;
    }
    if (tag !== '54') {
      result += bodyBeforeCountry.slice(idx, endIdx);
    }
    idx = endIdx;
  }

  return parsedCleanly && idx === bodyBeforeCountry.length ? result : bodyBeforeCountry;
}

function convertStaticQrisToDynamic(rawStaticQris, amount) {
  const trimmed = normalizeStaticQrisInput(rawStaticQris);
  if (!trimmed || !trimmed.startsWith('000201') || !trimmed.includes('5802ID') || trimmed.length < 40) {
    throw new Error('Format QRIS Statis BRImerchant tidak valid.');
  }

  const parsedAmount = Math.round(Number(amount));
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 100_000_000) {
    throw new Error('Nominal QRIS tidak valid.');
  }

  const crcIndex = trimmed.lastIndexOf('6304');
  const withoutCrc =
    crcIndex !== -1 && crcIndex === trimmed.length - 8
      ? trimmed.slice(0, crcIndex)
      : trimmed.slice(0, -4);

  let dynamicBase = withoutCrc;
  if (dynamicBase.includes('010211')) {
    dynamicBase = dynamicBase.replace('010211', '010212');
  } else if (!dynamicBase.includes('010212')) {
    throw new Error('Header Point of Initiation (010211/010212) tidak ditemukan.');
  }

  const countryIndex = dynamicBase.indexOf('5802ID');
  if (countryIndex === -1) {
    throw new Error('Kode negara 5802ID tidak ditemukan pada string QRIS.');
  }

  const amountStr = String(parsedAmount);
  const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

  const beforeCountry = stripExistingTag54(dynamicBase.slice(0, countryIndex));
  const afterCountry = dynamicBase.slice(countryIndex);
  const payloadForCrc = `${beforeCountry}${tag54}${afterCountry}6304`;
  const crc16 = computeCrc16Ccitt(payloadForCrc);

  return `${payloadForCrc}${crc16}`;
}

function readDbFallbackStaticQris() {
  try {
    const dbPath = path.resolve(process.cwd(), '.data', 'cpns-platform.json');
    if (!fs.existsSync(dbPath)) return null;
    const raw = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    const candidate = normalizeStaticQrisInput(raw?.qrisConfig?.rawStaticQris || '');
    if (candidate && candidate.startsWith('000201') && candidate.includes('5802ID')) {
      return {
        rawStaticQris: candidate,
        merchantLabel: String(raw?.qrisConfig?.merchantLabel || '').trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    sendJson(res, 405, {
      ok: false,
      error: `Metode ${method} tidak diizinkan.`,
      errorType: 'VALIDATION_400',
    });
    return;
  }

  const rawAmount =
    getQueryParam(req, 'amount') ||
    (req.body && typeof req.body === 'object' ? String(req.body.amount ?? '') : '');
  const amount = Math.round(Number(String(rawAmount).replace(/[^\d]/g, '')));

  if (!Number.isFinite(amount) || amount < 100 || amount > 100_000_000) {
    sendJson(res, 400, {
      ok: false,
      error: 'Nominal pembayaran (?amount=...) tidak valid.',
      errorType: 'VALIDATION_400',
    });
    return;
  }

  const envRaw = normalizeStaticQrisInput(
    process.env.QRIS_STATIS_BRI || process.env.QRIS_STATIC_BRI || ''
  );
  const dbFallback = !envRaw ? readDbFallbackStaticQris() : null;
  const staticQris = envRaw || dbFallback?.rawStaticQris || '';

  if (
    !staticQris ||
    !staticQris.startsWith('000201') ||
    !staticQris.includes('5802ID') ||
    staticQris.length < 40
  ) {
    sendJson(res, 503, {
      ok: false,
      error:
        'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.',
      errorType: 'QRIS_BRI_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const qrisString = convertStaticQrisToDynamic(staticQris, amount);
    const merchantLabel =
      dbFallback?.merchantLabel ||
      extractEmvTag(staticQris, '59') ||
      'QRIS DINAMIS BRIMERCHANT';
    const qrImageUrl = await QRCode.toDataURL(qrisString, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B192C', light: '#ffffff' },
    });

    sendJson(res, 200, {
      ok: true,
      amount,
      merchantLabel,
      qrisString,
      qris_dinamis: qrisString,
      qrImageUrl,
      data: {
        amount,
        merchantLabel,
        qrisString,
        qris_dinamis: qrisString,
        qrImageUrl,
      },
    });
  } catch {
    sendJson(res, 503, {
      ok: false,
      error:
        'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.',
      errorType: 'QRIS_BRI_NOT_CONFIGURED',
    });
  }
}
