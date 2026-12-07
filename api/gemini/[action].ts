import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  extractCpFromUploadedFileServer,
  runEkstrakurikulerStage1Server,
  runEkstrakurikulerStage2Server,
  runKokurikulerStage1Server,
  runKokurikulerStage2Server,
  runStage1Server,
  runStage3BankSoalPgServer,
  runStage3IsianUraianServer,
  runStage3MetaServer,
  runStage3RaporDanRefleksiServer,
  runStage4AdministrasiPelengkapServer,
  runUnitEvaluasiMandiriServer,
  runUnitMateriLkpdCoreServer,
  runUnitModulAjarServer,
} from '../../server/geminiBackend.ts';
import { FriendlyApiError } from '../../src/utils/apiClient.ts';
import { toClientFriendlyError } from '../../src/utils/geminiHelpers.ts';

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const MAX_BODY_BYTES = 12 * 1024 * 1024;

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      const parsed = JSON.parse(req.body || '{}');
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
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
      throw new FriendlyApiError(
        'Ukuran payload melebihi batas maksimal server (12 MB).',
        413,
        false,
        'VALIDATION_400'
      );
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new FriendlyApiError('Payload permintaan harus berupa objek JSON.', 400, false, 'VALIDATION_400');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof FriendlyApiError) throw err;
    throw new FriendlyApiError('Format JSON permintaan tidak valid.', 400, false, 'VALIDATION_400');
  }
}

function resolveActionName(req: VercelRequest): string {
  const fromQuery = req.query?.action;
  if (typeof fromQuery === 'string' && fromQuery.trim()) {
    return fromQuery.trim();
  }
  if (Array.isArray(fromQuery) && fromQuery[0]) {
    return fromQuery[0].trim();
  }
  const urlPath = (req.url || '').split('?')[0];
  const match = urlPath.match(/\/api\/gemini\/([^/]+)$/);
  return match?.[1]?.trim() || '';
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'POST') {
    sendJson(res, 405, {
      ok: false,
      error: `Metode ${req.method} tidak diizinkan. Gunakan POST.`,
      errorType: 'VALIDATION_400',
      retryable: false,
    });
    return;
  }

  const action = resolveActionName(req);

  try {
    const body = await readJsonBody(req);
    let data: unknown;

    switch (action) {
      case 'stage1':
        data = await runStage1Server(body.input as Parameters<typeof runStage1Server>[0]);
        break;
      case 'unit-modul':
        data = await runUnitModulAjarServer(body as Parameters<typeof runUnitModulAjarServer>[0]);
        break;
      case 'unit-materi-lkpd':
        data = await runUnitMateriLkpdCoreServer(
          body as Parameters<typeof runUnitMateriLkpdCoreServer>[0]
        );
        break;
      case 'unit-evaluasi':
        data = await runUnitEvaluasiMandiriServer(
          body as Parameters<typeof runUnitEvaluasiMandiriServer>[0]
        );
        break;
      case 'stage3-meta':
        data = await runStage3MetaServer(body as Parameters<typeof runStage3MetaServer>[0]);
        break;
      case 'stage3-pg':
        data = await runStage3BankSoalPgServer(
          body as Parameters<typeof runStage3BankSoalPgServer>[0]
        );
        break;
      case 'stage3-isian-uraian':
        data = await runStage3IsianUraianServer(
          body as Parameters<typeof runStage3IsianUraianServer>[0]
        );
        break;
      case 'stage3-rapor':
        data = await runStage3RaporDanRefleksiServer(
          body as Parameters<typeof runStage3RaporDanRefleksiServer>[0]
        );
        break;
      case 'stage4-administrasi':
        data = await runStage4AdministrasiPelengkapServer(
          body as Parameters<typeof runStage4AdministrasiPelengkapServer>[0]
        );
        break;
      case 'kokurikuler-stage1':
        data = await runKokurikulerStage1Server(
          body.input as Parameters<typeof runKokurikulerStage1Server>[0]
        );
        break;
      case 'kokurikuler-stage2':
        data = await runKokurikulerStage2Server(
          body.input as Parameters<typeof runKokurikulerStage2Server>[0],
          body.stage1 as Parameters<typeof runKokurikulerStage2Server>[1]
        );
        break;
      case 'ekstrakurikuler-stage1':
        data = await runEkstrakurikulerStage1Server(
          body.input as Parameters<typeof runEkstrakurikulerStage1Server>[0]
        );
        break;
      case 'ekstrakurikuler-stage2':
        data = await runEkstrakurikulerStage2Server(
          body.input as Parameters<typeof runEkstrakurikulerStage2Server>[0],
          body.stage1 as Parameters<typeof runEkstrakurikulerStage2Server>[1]
        );
        break;
      case 'extract-cp':
        data = await extractCpFromUploadedFileServer(
          body as Parameters<typeof extractCpFromUploadedFileServer>[0]
        );
        break;
      default:
        sendJson(res, 404, {
          ok: false,
          error: `Endpoint API tidak ditemukan: POST /api/gemini/${action}`,
          errorType: 'NOT_FOUND_404',
          retryable: false,
        });
        return;
    }

    sendJson(res, 200, { ok: true, data });
  } catch (err) {
    const friendly = toClientFriendlyError(err);
    const status = friendly.status >= 400 ? friendly.status : friendly.status === 0 ? 502 : 500;
    sendJson(res, status, {
      ok: false,
      error: friendly.message,
      errorType: friendly.errorType,
      technicalDetail: friendly.technicalDetail,
      retryable: friendly.isRetryable,
    });
  }
}
