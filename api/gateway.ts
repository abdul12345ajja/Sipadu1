import type { IncomingMessage, ServerResponse } from 'node:http';
import { URLSearchParams } from 'node:url';
import { defaultCpnsDb } from '../server/cpnsDatabase.ts';
import {
  adminGenerateToken,
  adminListRecords,
  checkCpnsOrderStatus,
  CPNS_PACKAGES,
  createCpnsOrder,
  finishCpnsExamSession,
  getAdminAuthStatus,
  loginAdminTokenConsole,
  recordCpnsViolation,
  redeemSipaduAdminToken,
  registerOrLoginCpnsUser,
  saveCpnsExamAnswer,
  selectManualCpnsPayment,
  setupInitialAdminPassword,
  startCpnsExamSession,
  validateCpnsTokenForUser,
  verifyAdminBearer,
  verifyCpnsBearerSession,
} from '../server/cpnsService.ts';
import {
  approveQrisBriTransactionByAdmin,
  checkBriTransactionStatusAsync,
  confirmBuyerTransfer,
  createBriTransaction,
  getEffectiveStaticQrisConfig,
  saveAdminStaticQrisConfig,
  syncQrisTransactionToKv,
  updateBriTransactionContact,
} from '../server/qrisBriService.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { toClientFriendlyError } from '../src/utils/geminiHelpers.ts';
import { kvGetJson, verifyStatelessActiveToken } from './_qrisShared.js';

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

function getQueryParam(req: VercelRequest, key: string): string {
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal;
  if (Array.isArray(qVal) && qVal[0]) return qVal[0];
  const url = req.url || '';
  const qIndex = url.indexOf('?');
  if (qIndex === -1) return '';
  return new URLSearchParams(url.slice(qIndex + 1)).get(key) || '';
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

function resolveRoute(req: VercelRequest): string {
  const hinted = getQueryParam(req, '__route');
  if (hinted) {
    return hinted.replace(/^\/+|\/+$/g, '');
  }
  const url = req.url || '';
  const pathOnly = url.split('?')[0] || '';
  return pathOnly.replace(/^\/api\/+/, '').replace(/\/+$/, '');
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const route = resolveRoute(req);

  try {
    const body = method === 'POST' || method === 'PUT' || method === 'PATCH'
      ? await readBodyPayload(req)
      : {};
    const authHeader = String(req.headers.authorization ?? '').trim();

    if (route === 'create-transaction' && method === 'POST') {
      const cpnsUser = authHeader ? verifyCpnsBearerSession(authHeader) : null;
      const tx = createBriTransaction(body, cpnsUser);
      await syncQrisTransactionToKv(tx);
      sendJson(res, 200, {
        ok: true,
        data: {
          ...tx,
          issued_token: tx.status === 'LUNAS' ? tx.issued_token : null,
        },
      });
      return;
    }

    if (route === 'update-transaction-contact' && method === 'POST') {
      const result = updateBriTransactionContact(body);
      const idTransaksi = String(body.id_transaksi ?? '').trim();
      const updatedTx = idTransaksi ? defaultCpnsDb.getQrisTransaction(idTransaksi) : null;
      if (updatedTx) {
        await syncQrisTransactionToKv(updatedTx);
      }
      sendJson(res, 200, { ok: true, data: result });
      return;
    }

    if (route === 'confirm-transfer' && method === 'POST') {
      const cpnsUser = authHeader ? verifyCpnsBearerSession(authHeader) : null;
      const tx = confirmBuyerTransfer(body, cpnsUser);
      await syncQrisTransactionToKv(tx);
      const { approve_token: _hiddenApproveToken, ...safeTx } = tx;
      sendJson(res, 200, {
        ok: true,
        data: {
          ...safeTx,
          issued_token: tx.status === 'LUNAS' ? tx.issued_token : null,
        },
      });
      return;
    }

    if (route === 'check-status' && method === 'GET') {
      const id = getQueryParam(req, 'id') || getQueryParam(req, 'merchantOrderId');
      const data = await checkBriTransactionStatusAsync(id);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'token-check' && method === 'GET') {
      const rawToken = getQueryParam(req, 'token').trim().toUpperCase();
      if (!rawToken) {
        sendJson(res, 200, {
          ok: true,
          data: { found: false, message: 'Masukkan kode token untuk memeriksa status.' },
        });
        return;
      }

      const cpnsTx = defaultCpnsDb.getTransactionByToken(rawToken);
      if (cpnsTx) {
        sendJson(res, 200, {
          ok: true,
          data: {
            found: true,
            tokenType: 'CPNS2026',
            token: cpnsTx.token,
            merchantOrderId: cpnsTx.merchantOrderId,
            status: cpnsTx.status,
            packageName: cpnsTx.packageName,
            amount: cpnsTx.amount,
            quotaRemaining: cpnsTx.quotaRemaining,
            quotaTotal: cpnsTx.quotaTotal,
            paidAt: cpnsTx.paidAt,
          },
        });
        return;
      }

      const sipaduTok = defaultCpnsDb.getSipaduAdminToken(rawToken);
      if (sipaduTok) {
        sendJson(res, 200, {
          ok: true,
          data: {
            found: true,
            tokenType: 'SIPADU',
            token: sipaduTok.token,
            merchantOrderId: sipaduTok.merchantOrderId,
            status: sipaduTok.status,
            sku: sipaduTok.sku,
            schoolName: sipaduTok.schoolName,
            createdAt: sipaduTok.createdAt,
            usedAt: sipaduTok.usedAt,
          },
        });
        return;
      }

      const kvSipadu = (await kvGetJson(`sipadu_tok:${rawToken}`)) as {
        token: string;
        sku: string;
        schoolName: string;
        merchantOrderId: string;
        status: string;
        createdAt: string;
        usedAt: string | null;
      } | null;
      if (kvSipadu) {
        sendJson(res, 200, {
          ok: true,
          data: {
            found: true,
            tokenType: 'SIPADU',
            token: kvSipadu.token,
            merchantOrderId: kvSipadu.merchantOrderId,
            status: kvSipadu.status,
            sku: kvSipadu.sku,
            schoolName: kvSipadu.schoolName,
            createdAt: kvSipadu.createdAt,
            usedAt: kvSipadu.usedAt,
          },
        });
        return;
      }

      const stateless = verifyStatelessActiveToken(rawToken);
      if (stateless) {
        if (stateless.tokenType === 'CPNS2026') {
          sendJson(res, 200, {
            ok: true,
            data: {
              found: true,
              tokenType: 'CPNS2026',
              token: stateless.token,
              merchantOrderId: stateless.idTransaksi,
              status: 'PAID',
              packageName: stateless.packageName,
              amount: stateless.amount,
              quotaRemaining: stateless.quotaTotal,
              quotaTotal: stateless.quotaTotal,
              paidAt: stateless.paidAt,
            },
          });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          data: {
            found: true,
            tokenType: 'SIPADU',
            token: stateless.token,
            merchantOrderId: stateless.idTransaksi,
            status: 'ACTIVE',
            sku: stateless.sku,
            schoolName: stateless.schoolKey || stateless.paketLabel,
            createdAt: stateless.paidAt,
            usedAt: null,
          },
        });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        data: {
          found: false,
          message: 'Kode token CPNS2026 / SIPADU tidak ditemukan pada sistem.',
        },
      });
      return;
    }

    if (route === 'sipadu/validate-admin-token' && method === 'POST') {
      const data = redeemSipaduAdminToken(body.token);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'qris-bri/public-status' && method === 'GET') {
      const cfg = getEffectiveStaticQrisConfig();
      sendJson(res, 200, {
        ok: true,
        data: { configured: cfg.configured, merchantLabel: cfg.merchantLabel },
      });
      return;
    }

    // ==================== CPNS ROUTES ====================
    if (route === 'cpns/packages' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: Object.values(CPNS_PACKAGES) });
      return;
    }

    if (route === 'cpns/auth' && method === 'POST') {
      sendJson(res, 200, { ok: true, data: registerOrLoginCpnsUser(body) });
      return;
    }

    if (route === 'cpns/me' && method === 'GET') {
      const user = verifyCpnsBearerSession(authHeader);
      const transactions = defaultCpnsDb
        .listTransactionsByUser(user.userId)
        .map((t) => ({
          ...t,
          token: t.status === 'PAID' ? t.token : null,
        }));
      const sessions = defaultCpnsDb.listExamSessionsByUser(user.userId);
      const totalQuotaRemaining = transactions
        .filter((t) => t.status === 'PAID')
        .reduce((sum, t) => sum + t.quotaRemaining, 0);
      sendJson(res, 200, { ok: true, data: { user, transactions, sessions, totalQuotaRemaining } });
      return;
    }

    if (route === 'cpns/orders' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, { ok: true, data: createCpnsOrder(user, body.packageSku) });
      return;
    }

    const cpnsManualMatch = route.match(/^cpns\/orders\/([^/]+)\/manual$/);
    if (cpnsManualMatch && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, {
        ok: true,
        data: selectManualCpnsPayment(user, decodeURIComponent(cpnsManualMatch[1])),
      });
      return;
    }

    const cpnsStatusMatch = route.match(/^cpns\/orders\/([^/]+)\/status$/);
    if (cpnsStatusMatch && method === 'GET') {
      const user = verifyCpnsBearerSession(authHeader);
      const data = await checkCpnsOrderStatus(user, decodeURIComponent(cpnsStatusMatch[1]));
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'cpns/validate-token' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, { ok: true, data: validateCpnsTokenForUser(user, body.token) });
      return;
    }

    if (route === 'cpns/exam/start' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, {
        ok: true,
        data: startCpnsExamSession(user, { token: body.token, paktaAccepted: body.paktaAccepted }),
      });
      return;
    }

    if (route === 'cpns/exam/answer' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, {
        ok: true,
        data: saveCpnsExamAnswer(
          user,
          String(body.sessionId ?? ''),
          String(body.questionId ?? ''),
          body.displayKey
        ),
      });
      return;
    }

    if (route === 'cpns/exam/violation' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, {
        ok: true,
        data: recordCpnsViolation(
          user,
          String(body.sessionId ?? ''),
          body.answers as Record<string, unknown> | undefined
        ),
      });
      return;
    }

    if (route === 'cpns/exam/finish' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      sendJson(res, 200, {
        ok: true,
        data: finishCpnsExamSession(
          user,
          String(body.sessionId ?? ''),
          body.answers as Record<string, unknown> | undefined
        ),
      });
      return;
    }

    // ==================== ADMIN TOKEN CONSOLE ====================
    if (route === 'admin-token/status' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: getAdminAuthStatus() });
      return;
    }

    if (route === 'admin-token/setup' && method === 'POST') {
      sendJson(res, 200, { ok: true, data: setupInitialAdminPassword(body.password) });
      return;
    }

    if (route === 'admin-token/login' && method === 'POST') {
      sendJson(res, 200, { ok: true, data: loginAdminTokenConsole(body.password) });
      return;
    }

    if (route === 'admin-token/records' && method === 'GET') {
      verifyAdminBearer(authHeader);
      sendJson(res, 200, { ok: true, data: adminListRecords() });
      return;
    }

    if (route === 'admin-token/generate' && method === 'POST') {
      verifyAdminBearer(authHeader);
      sendJson(res, 200, { ok: true, data: adminGenerateToken(body) });
      return;
    }

    if (route === 'admin-token/qris-config' && method === 'GET') {
      verifyAdminBearer(authHeader);
      const cfg = getEffectiveStaticQrisConfig();
      sendJson(res, 200, {
        ok: true,
        data: {
          configured: cfg.configured,
          source: cfg.source,
          merchantLabel: cfg.merchantLabel,
          updatedAt: cfg.updatedAt,
          crcValid: cfg.crcValid,
          previewTail: cfg.rawStaticQris
            ? `${cfg.rawStaticQris.slice(0, 18)}...${cfg.rawStaticQris.slice(-8)}`
            : '',
        },
      });
      return;
    }

    if (route === 'admin-token/qris-config' && method === 'POST') {
      verifyAdminBearer(authHeader);
      sendJson(res, 200, { ok: true, data: saveAdminStaticQrisConfig(body) });
      return;
    }

    if (route === 'admin-token/approve-qris' && method === 'POST') {
      verifyAdminBearer(authHeader);
      const approved = approveQrisBriTransactionByAdmin(body.id_transaksi ?? body.merchantOrderId);
      await syncQrisTransactionToKv(approved.transaction);
      sendJson(res, 200, { ok: true, data: approved });
      return;
    }

    sendJson(res, 404, {
      ok: false,
      error: `Endpoint API tidak ditemukan: ${method} /api/${route}`,
      errorType: 'NOT_FOUND_404',
    });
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
