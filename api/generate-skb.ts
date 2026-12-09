import type { IncomingMessage, ServerResponse } from 'node:http';
import { defaultCpnsDb } from '../server/cpnsDatabase.ts';
import {
  finishSkbExamSession,
  getSkbServerStatus,
  saveAndAdvanceSkbQuestion,
  startSkbExamSession,
} from '../server/skbService.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { toClientFriendlyError } from '../src/utils/geminiHelpers.ts';

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const MAX_BODY_BYTES = 2 * 1024 * 1024;

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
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

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        data: getSkbServerStatus(process.env),
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        error: `Metode ${method} tidak diizinkan. Gunakan GET atau POST.`,
        errorType: 'VALIDATION_400',
      });
      return;
    }

    const body = await readJsonBody(req);
    const action = String(body.action ?? 'start').trim().toLowerCase();

    if (action === 'next') {
      const data = await saveAndAdvanceSkbQuestion(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
        },
        { db: defaultCpnsDb, env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (action === 'finish') {
      const data = finishSkbExamSession(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
          saveAdminPreview: body.saveAdminPreview,
        },
        {
          db: defaultCpnsDb,
          env: process.env,
          adminBypassHeader: req.headers['x-admin-bypass'],
        }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    const data = await startSkbExamSession(body, {
      db: defaultCpnsDb,
      env: process.env,
      adminBypassHeader: req.headers['x-admin-bypass'],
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
