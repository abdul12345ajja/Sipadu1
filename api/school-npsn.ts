import type { IncomingMessage, ServerResponse } from 'node:http';
import { lookupSchoolByNpsn } from '../server/npsnLookup.ts';
import { toClientFriendlyError } from '../src/utils/geminiHelpers.ts';

type VercelRequest = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
};

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    sendJson(res, 405, {
      ok: false,
      error: `Metode ${method} tidak diizinkan.`,
      errorType: 'VALIDATION_400',
    });
    return;
  }

  try {
    const urlObj = new URL(req.url || '/api/school-npsn', 'http://localhost');
    const rawNpsn =
      (typeof req.query?.npsn === 'string' ? req.query.npsn : undefined) ??
      urlObj.searchParams.get('npsn') ??
      '';
    const data = await lookupSchoolByNpsn(rawNpsn);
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
