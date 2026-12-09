import { URLSearchParams } from 'node:url';

function getQueryParam(req, key) {
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal;
  if (Array.isArray(qVal) && qVal[0]) return qVal[0];
  const url = req.url || '';
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return '';
  return new URLSearchParams(url.slice(qIndex + 1)).get(key) || '';
}

function normalizeWaDigits(raw) {
  let digits = String(raw || '').trim().replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  return digits;
}

export default function handler(req, res) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
    return;
  }

  const rawNumber =
    process.env.ADMIN_WA_NUMBER ||
    process.env.WA_ADMIN_NUMBER ||
    process.env.WHATSAPP_ADMIN_NUMBER ||
    '';
  const digits = normalizeWaDigits(rawNumber);

  if (!/^[1-9]\d{8,14}$/.test(digits)) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        ok: false,
        error: 'Nomor WhatsApp Admin belum diatur pada konfigurasi server (ADMIN_WA_NUMBER).',
        errorType: 'WA_NOT_CONFIGURED',
      })
    );
    return;
  }

  const cleanText = String(getQueryParam(req, 'text') || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t+/g, ' ')
    .trim()
    .slice(0, 1500);

  const targetUrl = cleanText
    ? `https://wa.me/${digits}?text=${encodeURIComponent(cleanText)}`
    : `https://wa.me/${digits}`;

  res.statusCode = 302;
  res.setHeader('Location', targetUrl);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}
