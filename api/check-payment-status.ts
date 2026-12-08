import type { IncomingMessage, ServerResponse } from 'node:http';
import { URLSearchParams } from 'node:url';
import { checkReceiptPaymentStatus, isValidPaymentSku } from '../server/paymentPricing.ts';
import { checkBriTransactionStatusAsync } from '../server/qrisBriService.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { toClientFriendlyError } from '../src/utils/geminiHelpers.ts';

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const MAX_BODY_BYTES = 256 * 1024;

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readBodyPayload(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      return trimmed ? (JSON.parse(trimmed) as Record<string, unknown>) : {};
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body as Record<string, unknown>;
    }
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new FriendlyApiError('Payload melebihi batas.', 413, false, 'VALIDATION_400');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function getQueryParam(req: VercelRequest, key: string): string {
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal;
  if (Array.isArray(qVal) && qVal[0]) return qVal[0];
  const url = req.url || '';
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return '';
  return new URLSearchParams(url.slice(qIndex + 1)).get(key) || '';
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    sendJson(res, 405, {
      ok: false,
      error: `Metode ${method} tidak diizinkan.`,
      errorType: 'VALIDATION_400',
    });
    return;
  }

  try {
    const body = method === 'POST' ? await readBodyPayload(req) : {};
    const merchantOrderId =
      (typeof body.merchantOrderId === 'string' ? body.merchantOrderId : '') ||
      getQueryParam(req, 'merchantOrderId');
    const documentId =
      (typeof body.documentId === 'string' ? body.documentId : '') ||
      getQueryParam(req, 'documentId');
    const rawSku =
      (typeof body.sku === 'string' ? body.sku : '') || getQueryParam(req, 'sku');
    const receiptToken =
      (typeof body.receiptToken === 'string' ? body.receiptToken : '') ||
      getQueryParam(req, 'receiptToken');

    if (merchantOrderId.startsWith('BRI-')) {
      try {
        const bri = await checkBriTransactionStatusAsync(merchantOrderId);
        sendJson(res, 200, {
          ok: true,
          data: {
            merchantOrderId: bri.id_transaksi,
            sku: bri.sku,
            documentId: bri.documentId,
            unlockedDocumentIds: bri.unlockedDocumentIds,
            schoolKey: bri.schoolKey,
            amount: bri.total_bayar,
            status: bri.status === 'LUNAS' ? 'PAID' : bri.status,
            statusCode: bri.status === 'LUNAS' ? '00' : bri.status === 'EXPIRED' ? '02' : '01',
            paidAt: bri.paid_at ?? undefined,
            subscriptionExpiresAt: bri.subscriptionExpiresAt,
            reference: bri.id_transaksi,
            receiptToken: bri.receipt_token ?? undefined,
            statusMessage:
              bri.status === 'LUNAS'
                ? 'Pembayaran QRIS BRImerchant terverifikasi LUNAS.'
                : 'Menunggu pembayaran QRIS BRImerchant.',
          },
        });
        return;
      } catch (err) {
        if (!receiptToken) {
          throw err;
        }
      }
    }

    const data = checkReceiptPaymentStatus({
      merchantOrderId,
      documentId,
      sku: isValidPaymentSku(rawSku) ? rawSku : undefined,
      receiptToken,
    });
    sendJson(res, 200, { ok: true, data });
  } catch (err) {
    const friendly = toClientFriendlyError(err);
    const status = friendly.status >= 400 ? friendly.status : 500;
    sendJson(res, status, {
      ok: false,
      error: friendly.message,
      errorType: friendly.errorType,
      technicalDetail: friendly.technicalDetail,
    });
  }
}
