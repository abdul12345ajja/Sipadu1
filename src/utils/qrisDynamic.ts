/**
 * EMVCo Dynamic QRIS Converter (BRImerchant / QRIS Standar Nasional)
 * & BRImerchant Notification Rupiah Parser.
 */

export function computeCrc16Ccitt(payload: string): string {
  const bytes = new TextEncoder().encode(payload);
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i] << 8;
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

export function verifyQrisCrc16(rawQris: string): boolean {
  const trimmed = rawQris.trim();
  if (trimmed.length < 20) return false;
  if (!/6304[0-9A-Fa-f]{4}$/.test(trimmed)) return false;
  const body = trimmed.slice(0, -4);
  const actual = trimmed.slice(-4).toUpperCase();
  return computeCrc16Ccitt(body) === actual;
}

interface TlvField {
  tag: string;
  value: string;
}

function parseEmvTlvRoot(payload: string): TlvField[] | null {
  const fields: TlvField[] = [];
  let cursor = 0;
  while (cursor < payload.length) {
    if (cursor + 4 > payload.length) return null;
    const tag = payload.slice(cursor, cursor + 2);
    const lenStr = payload.slice(cursor + 2, cursor + 4);
    if (!/^\d{2}$/.test(lenStr)) return null;
    const len = Number(lenStr);
    const startVal = cursor + 4;
    const endVal = startVal + len;
    if (endVal > payload.length) return null;
    fields.push({ tag, value: payload.slice(startVal, endVal) });
    cursor = endVal;
  }
  return fields.length > 0 ? fields : null;
}

export function normalizeStaticQrisInput(raw: string): string {
  let cleaned = String(raw ?? '').trim();
  // Strip matching outer quotes if pasted from .env / JSON
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  // Remove embedded CR/LF/tabs while keeping valid spaces inside merchant fields (Tag 59/60)
  return cleaned.replace(/[\r\n\t]+/g, '').trim();
}

export function validateStaticQrisString(rawStaticQris: string): {
  valid: boolean;
  reason?: string;
  merchantName?: string;
} {
  const trimmed = normalizeStaticQrisInput(rawStaticQris);
  if (!trimmed) {
    return { valid: false, reason: 'String QRIS Statis tidak boleh kosong.' };
  }
  if (!trimmed.startsWith('000201')) {
    return {
      valid: false,
      reason: 'Format QRIS tidak valid: string harus berawalan "000201".',
    };
  }
  if (!trimmed.includes('5802ID')) {
    return {
      valid: false,
      reason: 'Format QRIS Indonesia tidak valid: kode negara "5802ID" tidak ditemukan.',
    };
  }
  const fields = parseEmvTlvRoot(trimmed);
  const merchantField = fields?.find((f) => f.tag === '59');
  return {
    valid: true,
    merchantName: merchantField?.value?.trim() || undefined,
  };
}

/**
 * Converts a static EMVCo QRIS string (010211...) into a locked-amount dynamic QRIS string (010212...):
 * 1. Normalizes & trims CR/LF/tabs/whitespace from static QRIS string.
 * 2. Changes Point of Initiation Method from 010211 (Static) to 010212 (Dynamic).
 * 3. Strips old CRC16 checksum (and any old Tag 54).
 * 4. Inserts Tag 54 ("54" + 2-digit length + integer amount) immediately before "5802ID".
 * 5. Computes CRC16-CCITT (poly 0x1021, init 0xFFFF) over payload + "6304" and appends 4 uppercase hex chars.
 */
export function convertStaticQrisToDynamic(rawStaticQris: string, amount: number): string {
  const trimmed = normalizeStaticQrisInput(rawStaticQris);
  const check = validateStaticQrisString(trimmed);
  if (!check.valid) {
    throw new Error(check.reason || 'String QRIS Statis tidak valid.');
  }

  const intAmount = Math.round(Number(amount));
  if (!Number.isFinite(intAmount) || intAmount <= 0) {
    throw new Error('Nominal QRIS harus berupa bilangan bulat lebih dari 0.');
  }

  const amountStr = String(intAmount);
  const tag54 = `54${String(amountStr.length).padStart(2, '0')}${amountStr}`;

  const parsedFields = parseEmvTlvRoot(trimmed);
  if (parsedFields && parsedFields.some((f) => f.tag === '58' && f.value === 'ID')) {
    const rebuilt: string[] = [];
    let inserted54 = false;

    for (const f of parsedFields) {
      if (f.tag === '63' || f.tag === '54') {
        continue;
      }
      if (f.tag === '01') {
        rebuilt.push('010212');
        continue;
      }
      if (f.tag === '58' && !inserted54) {
        rebuilt.push(tag54);
        inserted54 = true;
      }
      rebuilt.push(`${f.tag}${String(f.value.length).padStart(2, '0')}${f.value}`);
    }

    if (!inserted54) {
      rebuilt.push(tag54);
    }

    const payloadWithoutCrc = `${rebuilt.join('')}6304`;
    return `${payloadWithoutCrc}${computeCrc16Ccitt(payloadWithoutCrc)}`;
  }

  // Fallback textual transformation if non-TLV test string
  let body = trimmed.replace('010211', '010212');
  body = body.replace(/54\d{2}\d+(?=5802ID)/, '');
  if (/6304[0-9A-Fa-f]{4}$/.test(body)) {
    body = body.slice(0, -4);
  } else {
    body = `${body}6304`;
  }
  const countryIdx = body.indexOf('5802ID');
  if (countryIdx === -1) {
    throw new Error('Tag 5802ID tidak ditemukan pada string QRIS.');
  }
  const withAmount = `${body.slice(0, countryIdx)}${tag54}${body.slice(countryIdx)}`;
  return `${withAmount}${computeCrc16Ccitt(withAmount)}`;
}

/**
 * Extracts integer Rupiah amount from BRImerchant / Android notification text.
 * Supports formats like:
 * - "Rp 4.017"
 * - "Rp4.017,00"
 * - "Pembayaran QRIS sebesar Rp 15.247 berhasil"
 * - "Nominal IDR 15,247.00"
 */
export function parseRupiahFromBriNotification(pesan: string): number | null {
  if (!pesan || typeof pesan !== 'string') return null;

  const explicitMatches = [...pesan.matchAll(/(?:rp\.?|idr)\s*([0-9][0-9.,]*)/gi)];
  const candidates = explicitMatches.map((m) => m[1]);

  if (candidates.length === 0) {
    const fallbackMatch = pesan.match(/\b([0-9]{1,3}(?:[.,][0-9]{3})+(?:[.,][0-9]{1,2})?)\b/);
    if (fallbackMatch) {
      candidates.push(fallbackMatch[1]);
    }
  }

  for (const rawNum of candidates) {
    // Remove decimal cents (,00 or .00) without stripping 3-digit thousand groups
    const withoutDecimals = rawNum.replace(/[.,]\d{1,2}$/, '');
    const digitsOnly = withoutDecimals.replace(/[.,]/g, '');
    if (!/^\d+$/.test(digitsOnly)) continue;
    const parsed = Number.parseInt(digitsOnly, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}
