import type { IncomingMessage, ServerResponse } from 'node:http';
import { loginAccount, registerAccount, verifyBearerSession } from '../server/authService.ts';
import { defaultCpnsDb } from '../server/cpnsDatabase.ts';
import {
  adminGenerateToken,
  adminListRecords,
  checkCpnsOrderStatus,
  CPNS_PACKAGES,
  createCpnsOrder,
  finishCpnsExamSession,
  getAdminAuthStatus,
  hydrateOrderStateFromKv,
  loginAdminTokenConsole,
  recordCpnsViolation,
  redeemSipaduAdminToken,
  registerOrLoginCpnsUser,
  saveCpnsExamAnswer,
  selectManualCpnsPayment,
  setupInitialAdminPassword,
  startCpnsExamSession,
  startCpnsExamSessionVip,
  validateCpnsTokenForUser,
  validateCpnsVipBypass,
  verifyAdminBearer,
  verifyCpnsBearerSession,
  verifyHybridTokenAsync,
} from '../server/cpnsService.ts';
import {
  createDuitkuInvoiceForCheckout,
  processDuitkuCallback,
  resolveDuitkuConfig,
} from '../server/duitkuService.ts';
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
} from '../server/geminiBackend.ts';
import adminBypassHandler from '../server/handlers/admin-bypass.js';
import approveHandler from '../server/handlers/approve.js';
import qrisHandler from '../server/handlers/qris.js';
import revokeHandler from '../server/handlers/revoke.js';
import waHandler from '../server/handlers/wa.js';
import { lookupSchoolByNpsn } from '../server/npsnLookup.ts';
import { checkReceiptPaymentStatus, isValidPaymentSku } from '../server/paymentPricing.ts';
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
import {
  kvDeleteKey,
  kvSetJson,
  verifyAdminMasterBypassToken,
  verifyStatelessOrderLink,
} from '../server/_qrisShared.js';
import {
  finishSkbExamSession,
  getSkbServerStatus,
  issueSkdGraduationTokenForUser,
  listSkbKisiKisiCatalog,
  recordSkbViolationSession,
  saveAndAdvanceSkbQuestion,
  startSkbExamSession,
  verifySkbEntryTokenAsync,
} from '../server/skbService.ts';
import {
  createStoreCheckoutOrder,
  getStoreCatalogPayload,
  resolveAndCheckStoreInvoice,
  submitContactSupportTicket,
} from '../server/storeService.ts';
import {
  createTkaExaminerRoom,
  finishTkaExamSession,
  getTkaBankSummary,
  getTkaExaminerParticipantDetail,
  getTkaExaminerRoomDashboard,
  getTkaParticipantLiveStatus,
  loginTkaExaminerRoom,
  recordTkaViolation,
  startTkaExamSession,
  submitTkaAnswerAndAdvance,
  terminateTkaParticipantByExaminer,
} from '../server/tkaService.ts';
import {
  deleteSuratAgendaEntry,
  getNextSuratAgendaNumber,
  loadSiapbosWorkspace,
  saveFullSiapbosWorkspace,
  saveSiapbosTransactionWithCrossSync,
  upsertSuratAgendaEntry,
} from '../server/siapbosService.ts';
import { FriendlyApiError } from '../src/utils/apiClient.ts';
import { toClientFriendlyError } from '../src/utils/geminiHelpers.ts';

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

const MAX_BODY_BYTES = 12 * 1024 * 1024;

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
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase();

  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      if (!trimmed) return {};
      if (contentType.includes('application/x-www-form-urlencoded')) {
        return Object.fromEntries(new URLSearchParams(trimmed).entries());
      }
      return JSON.parse(trimmed) as Record<string, unknown>;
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

  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    (!raw.startsWith('{') && !raw.startsWith('[') && raw.includes('='))
  ) {
    return Object.fromEntries(new URLSearchParams(raw).entries());
  }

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

function normalizeRouteString(raw: string): string {
  const clean = raw.replace(/^\/+|\/+$/g, '').replace(/^api\/+/, '');
  if (!clean || clean === 'index') return '';
  return clean;
}

function resolveRoute(req: VercelRequest): string {
  const hinted = normalizeRouteString(getQueryParam(req, '__route'));
  if (hinted) return hinted;

  const endpointParam = normalizeRouteString(getQueryParam(req, 'endpoint'));
  if (endpointParam) return endpointParam;

  const url = req.url || '';
  const pathOnly = url.split('?')[0] || '';
  return normalizeRouteString(pathOnly);
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const initialRoute = resolveRoute(req);

  try {
    // Delegate legacy/stream-sensitive handlers directly before consuming body
    if (initialRoute === 'wa') {
      waHandler(req, res);
      return;
    }
    if (initialRoute === 'qris') {
      await qrisHandler(req, res);
      return;
    }
    if (initialRoute === 'approve') {
      await approveHandler(req, res);
      return;
    }
    if (initialRoute === 'revoke') {
      await revokeHandler(req, res);
      return;
    }
    if (initialRoute === 'admin-bypass') {
      await adminBypassHandler(req, res);
      return;
    }

    const body =
      method === 'POST' || method === 'PUT' || method === 'PATCH'
        ? await readBodyPayload(req)
        : {};
    const route =
      initialRoute ||
      (typeof body.endpoint === 'string' ? normalizeRouteString(body.endpoint) : '');
    const authHeader = String(req.headers.authorization ?? '').trim();

    // ==================== HEALTH & SCHOOL LOOKUP ====================
    if (route === 'health' && method === 'GET') {
      sendJson(res, 200, { ok: true, status: 'healthy' });
      return;
    }

    if (route === 'school-npsn') {
      if (method !== 'GET') {
        sendJson(res, 405, {
          ok: false,
          error: `Metode ${method} tidak diizinkan.`,
          errorType: 'VALIDATION_400',
        });
        return;
      }
      const rawNpsn = getQueryParam(req, 'npsn');
      const data = await lookupSchoolByNpsn(rawNpsn);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    // ==================== USER AUTH ====================
    if (route === 'auth/register') {
      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      sendJson(res, 200, { ok: true, data: registerAccount(body) });
      return;
    }

    if (route === 'auth/login') {
      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      sendJson(res, 200, { ok: true, data: loginAccount(body) });
      return;
    }

    if (route === 'auth/me') {
      if (method !== 'GET') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      const user = verifyBearerSession(authHeader);
      sendJson(res, 200, { ok: true, data: { user } });
      return;
    }

    // ==================== GEMINI GENERATOR ROUTES (/api/gemini/:action) ====================
    if (route.startsWith('gemini/')) {
      if (method !== 'POST') {
        sendJson(res, 405, {
          ok: false,
          error: `Metode ${method} tidak diizinkan. Gunakan POST.`,
          errorType: 'VALIDATION_400',
          retryable: false,
        });
        return;
      }

      const action = route.slice('gemini/'.length).trim();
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
      return;
    }

    // ==================== QRIS & PAYMENT ROUTES ====================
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
          issued_token:
            tx.status === 'LUNAS' || tx.status === 'MENUNGGU_AKTIVASI' ? tx.issued_token : null,
        },
      });
      return;
    }

    if (route === 'check-status' && method === 'GET') {
      const id = getQueryParam(req, 'id') || getQueryParam(req, 'merchantOrderId');
      const p = getQueryParam(req, 'p');
      const s = getQueryParam(req, 's');
      const data = await checkBriTransactionStatusAsync(id, defaultCpnsDb, process.env, { p, s });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'check-payment-status' && (method === 'GET' || method === 'POST')) {
      const rawOrderId = String(
        body.merchantOrderId ?? getQueryParam(req, 'merchantOrderId') ?? getQueryParam(req, 'id') ?? ''
      ).trim();
      const rawReceiptToken =
        typeof body.receiptToken === 'string'
          ? body.receiptToken
          : getQueryParam(req, 'receiptToken') || undefined;
      const rawDocId =
        typeof body.documentId === 'string'
          ? body.documentId
          : getQueryParam(req, 'documentId') || undefined;
      const rawSku = body.sku ?? getQueryParam(req, 'sku');
      const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();

      if (bypassHeader && verifyAdminMasterBypassToken(bypassHeader)) {
        const resolvedSku = isValidPaymentSku(rawSku) ? rawSku : 'SCHOOL_ALL_IN_ONE';
        sendJson(res, 200, {
          ok: true,
          data: {
            merchantOrderId: rawOrderId || `VIP-${Date.now()}`,
            sku: resolvedSku,
            documentId: rawDocId || 'VIP_ALL_DOCS',
            unlockedDocumentIds: rawDocId ? [rawDocId] : ['VIP_ALL_DOCS'],
            amount: 0,
            status: 'PAID',
            statusCode: '00',
            paidAt: new Date().toISOString(),
            reference: 'ADMIN-MASTER-BYPASS',
            receiptToken: rawReceiptToken,
            statusMessage: 'Mode VIP Ruang Admin aktif.',
          },
        });
        return;
      }

      if (rawOrderId.startsWith('BRI-')) {
        try {
          const bri = await checkBriTransactionStatusAsync(rawOrderId, defaultCpnsDb, process.env, {
            p: body.p ?? getQueryParam(req, 'p'),
            s: body.s ?? getQueryParam(req, 's'),
          });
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
          if (!rawReceiptToken) {
            throw err;
          }
        }
      }

      const data = checkReceiptPaymentStatus({
        merchantOrderId: rawOrderId,
        documentId: rawDocId,
        sku: isValidPaymentSku(rawSku) ? rawSku : undefined,
        receiptToken: rawReceiptToken,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if ((route === 'verify-token' || route === 'token-check') && (method === 'GET' || method === 'POST')) {
      const data = await verifyHybridTokenAsync({
        token: body.token ?? getQueryParam(req, 'token'),
        p: body.p ?? getQueryParam(req, 'p'),
        s: body.s ?? getQueryParam(req, 's'),
        createdAt: body.createdAt ?? getQueryParam(req, 'createdAt'),
        orderId: body.orderId ?? getQueryParam(req, 'orderId'),
        id_transaksi: body.id_transaksi ?? getQueryParam(req, 'id_transaksi'),
        merchantOrderId: body.merchantOrderId ?? getQueryParam(req, 'merchantOrderId'),
        pkg: body.pkg ?? getQueryParam(req, 'pkg'),
        paket: body.paket ?? getQueryParam(req, 'paket'),
        paketLabel: body.paketLabel ?? getQueryParam(req, 'paketLabel'),
        sku: body.sku ?? getQueryParam(req, 'sku'),
        packageSku: body.packageSku ?? getQueryParam(req, 'packageSku'),
        documentId: body.documentId ?? getQueryParam(req, 'documentId'),
        unlockedDocumentIds: body.unlockedDocumentIds,
        schoolKey: body.schoolKey ?? getQueryParam(req, 'schoolKey'),
        amount: body.amount ?? getQueryParam(req, 'amount'),
        candidates: body.candidates,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'sipadu/validate-admin-token' && method === 'POST') {
      const oid = String(body.orderId ?? body.id_transaksi ?? body.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (body.p && body.s) {
        const signed = verifyStatelessOrderLink(body.p, body.s);
        if (signed?.orderId) await hydrateOrderStateFromKv(signed.orderId);
      }
      if (Array.isArray(body.candidates)) {
        for (const c of body.candidates) {
          if (c && typeof c === 'object') {
            const co = c as Record<string, unknown>;
            const coid = String(co.orderId ?? co.id_transaksi ?? co.merchantOrderId ?? '').trim();
            if (coid) await hydrateOrderStateFromKv(coid);
            if (co.p && co.s) {
              const sc = verifyStatelessOrderLink(co.p, co.s);
              if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
            }
          }
        }
      }
      const data = redeemSipaduAdminToken(body.token, defaultCpnsDb, process.env, body);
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
      const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();
      if (
        bypassHeader &&
        verifyAdminMasterBypassToken(bypassHeader) &&
        (body.vipBypass === true || !String(body.token ?? '').trim())
      ) {
        sendJson(res, 200, {
          ok: true,
          data: validateCpnsVipBypass(user, body.packageSku ?? body.sku, defaultCpnsDb, process.env),
        });
        return;
      }
      const oid = String(body.orderId ?? body.id_transaksi ?? body.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (body.p && body.s) {
        const sc = verifyStatelessOrderLink(body.p, body.s);
        if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
      }
      sendJson(res, 200, {
        ok: true,
        data: validateCpnsTokenForUser(user, body.token, defaultCpnsDb, process.env, body),
      });
      return;
    }

    if (route === 'cpns/exam/start' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();
      if (
        bypassHeader &&
        verifyAdminMasterBypassToken(bypassHeader) &&
        (body.vipBypass === true || !String(body.token ?? '').trim())
      ) {
        sendJson(res, 200, {
          ok: true,
          data: startCpnsExamSessionVip(
            user,
            { packageSku: body.packageSku ?? body.sku, paktaAccepted: body.paktaAccepted },
            defaultCpnsDb,
            process.env
          ),
        });
        return;
      }
      const oid = String(body.orderId ?? body.id_transaksi ?? body.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (body.p && body.s) {
        const sc = verifyStatelessOrderLink(body.p, body.s);
        if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
      }
      sendJson(res, 200, {
        ok: true,
        data: startCpnsExamSession(user, {
          ...body,
          token: body.token,
          paktaAccepted: body.paktaAccepted,
        }),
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
      const data = recordCpnsViolation(
        user,
        String(body.sessionId ?? ''),
        body.answers as Record<string, unknown> | undefined,
        defaultCpnsDb,
        process.env,
        {
          type: body.violationType,
          detail: body.violationDetail,
          timestamp: body.timestamp,
        }
      );
      if (data.skbToken) {
        const rec = defaultCpnsDb.getSkbAccessToken(data.skbToken);
        if (rec) {
          await kvSetJson(`skb_tok:${rec.skbToken}`, rec);
        }
      }
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'cpns/exam/finish' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      const data = finishCpnsExamSession(
        user,
        String(body.sessionId ?? ''),
        body.answers as Record<string, unknown> | undefined
      );
      if (data.skbToken) {
        const rec = defaultCpnsDb.getSkbAccessToken(data.skbToken);
        if (rec) {
          await kvSetJson(`skb_tok:${rec.skbToken}`, rec);
        }
      }
      sendJson(res, 200, { ok: true, data });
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
      await kvDeleteKey(`revoked_tx:${approved.transaction.id_transaksi}`);
      await kvSetJson(`approved_tx:${approved.transaction.id_transaksi}`, {
        orderId: approved.transaction.id_transaksi,
        token: approved.token,
        approvedAt: approved.transaction.paid_at || new Date().toISOString(),
      });
      await syncQrisTransactionToKv(approved.transaction);
      sendJson(res, 200, { ok: true, data: approved });
      return;
    }

    // ==================== SKB ADAPTIVE CAT ROUTES ====================
    if (route === 'skb/status' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: getSkbServerStatus(process.env) });
      return;
    }

    if (route === 'generate-skb') {
      if (method === 'GET') {
        sendJson(res, 200, { ok: true, data: getSkbServerStatus(process.env) });
        return;
      }
      if (method === 'POST') {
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
        if (action === 'violation') {
          const data = recordSkbViolationSession(
            {
              sessionId: body.sessionId,
              snapshotToken: body.snapshotToken,
              violationType: body.violationType,
              violationDetail: body.violationDetail,
              timestamp: body.timestamp,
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
              terminatedByViolation: body.terminatedByViolation,
              violationCount: body.violationCount,
              violationLogs: body.violationLogs,
              terminationReason: body.terminationReason,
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
        const started = await startSkbExamSession(body, {
          db: defaultCpnsDb,
          env: process.env,
          adminBypassHeader: req.headers['x-admin-bypass'],
        });
        sendJson(res, 200, { ok: true, data: started });
        return;
      }
      sendJson(res, 405, {
        ok: false,
        error: `Metode ${method} tidak diizinkan. Gunakan GET atau POST.`,
        errorType: 'VALIDATION_400',
      });
      return;
    }

    if (route === 'skb/kisi-kisi' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: listSkbKisiKisiCatalog() });
      return;
    }

    if (route === 'skb/issue-skd-token' && method === 'POST') {
      const user = verifyCpnsBearerSession(authHeader);
      const issued = await issueSkdGraduationTokenForUser(user, body, defaultCpnsDb, process.env);
      sendJson(res, 200, { ok: true, data: issued });
      return;
    }

    if (route === 'skb/verify-token' && method === 'POST') {
      const verified = await verifySkbEntryTokenAsync(body.token, process.env, {
        db: defaultCpnsDb,
        skbTokenProof: body.skbTokenProof,
        jabatan: body.jabatan,
        jenjang: body.jenjang,
        bidangStudi: body.bidangStudi,
        namaPeserta: body.namaPeserta,
        targetSoal: body.targetSoal,
      });
      sendJson(res, 200, { ok: true, data: verified });
      return;
    }

    if (route === 'skb/exam/start' && method === 'POST') {
      const started = await startSkbExamSession(body, {
        db: defaultCpnsDb,
        env: process.env,
        adminBypassHeader: req.headers['x-admin-bypass'],
      });
      sendJson(res, 200, { ok: true, data: started });
      return;
    }

    if (route === 'skb/exam/next' && method === 'POST') {
      const next = await saveAndAdvanceSkbQuestion(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
        },
        { db: defaultCpnsDb, env: process.env }
      );
      sendJson(res, 200, { ok: true, data: next });
      return;
    }

    if (route === 'skb/exam/violation' && method === 'POST') {
      const data = recordSkbViolationSession(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          violationType: body.violationType,
          violationDetail: body.violationDetail,
          timestamp: body.timestamp,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
        },
        { db: defaultCpnsDb, env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'skb/exam/finish' && method === 'POST') {
      const finished = finishSkbExamSession(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
          saveAdminPreview: body.saveAdminPreview,
          terminatedByViolation: body.terminatedByViolation,
          violationCount: body.violationCount,
          violationLogs: body.violationLogs,
          terminationReason: body.terminationReason,
        },
        {
          db: defaultCpnsDb,
          env: process.env,
          adminBypassHeader: req.headers['x-admin-bypass'],
        }
      );
      sendJson(res, 200, { ok: true, data: finished });
      return;
    }

    // ==================== STORE CATALOG, CHECKOUT, INVOICE & SUPPORT ====================
    if (route === 'store/packages' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: getStoreCatalogPayload() });
      return;
    }

    if (route === 'store/checkout' && method === 'POST') {
      const data = await createStoreCheckoutOrder(body, { db: defaultCpnsDb, env: process.env });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    const storeInvoiceMatch = route.match(/^store\/invoice\/([^/]+)$/);
    if (storeInvoiceMatch && method === 'GET') {
      const orderCode = decodeURIComponent(storeInvoiceMatch[1]);
      const invoiceToken = getQueryParam(req, 'invoiceToken') || getQueryParam(req, 'token');
      const data = await resolveAndCheckStoreInvoice(orderCode, invoiceToken, {
        db: defaultCpnsDb,
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'store/check-status' && (method === 'POST' || method === 'GET')) {
      const orderCode =
        method === 'GET'
          ? getQueryParam(req, 'orderCode') || getQueryParam(req, 'id')
          : body.orderCode ?? body.id;
      const invoiceToken =
        method === 'GET'
          ? getQueryParam(req, 'invoiceToken') || getQueryParam(req, 'token')
          : body.invoiceToken ?? body.token;
      const data = await resolveAndCheckStoreInvoice(orderCode, invoiceToken, {
        db: defaultCpnsDb,
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'store/contact' && method === 'POST') {
      const data = submitContactSupportTicket(body, defaultCpnsDb);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    // ==================== DUITKU PAYMENT GATEWAY (API V2) ====================
    if (route === 'duitku/status' && method === 'GET') {
      const cfg = resolveDuitkuConfig(process.env);
      sendJson(res, 200, {
        ok: true,
        data: { configured: cfg.configured, envMode: cfg.envMode },
      });
      return;
    }

    if (route === 'duitku/create-invoice' && method === 'POST') {
      const data = await createDuitkuInvoiceForCheckout(body, {
        db: defaultCpnsDb,
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'duitku-callback') {
      if (method !== 'POST') {
        sendJson(res, 405, {
          ok: false,
          error: `Metode ${method} tidak diizinkan untuk callback Duitku. Gunakan POST.`,
          errorType: 'VALIDATION_400',
        });
        return;
      }
      const data = await processDuitkuCallback(body, {
        db: defaultCpnsDb,
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    // ==================== UJIAN TKA (TES KEMAMPUAN AKADEMIK) ADAPTIF ====================
    if (route === 'tka/bank-summary' && method === 'GET') {
      sendJson(res, 200, { ok: true, data: getTkaBankSummary() });
      return;
    }

    if (route === 'tka/exam/start' && method === 'POST') {
      const data = await startTkaExamSession(body, {
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/exam/answer' && method === 'POST') {
      const data = await submitTkaAnswerAndAdvance(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          currentNomorSoal: body.currentNomorSoal,
          selectedOption: body.selectedOption,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
          flagged: body.flagged,
        },
        { env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/exam/violation' && method === 'POST') {
      const data = await recordTkaViolation(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          violationType: body.violationType,
          violationDetail: body.violationDetail,
          timestamp: body.timestamp,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
        },
        { env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/exam/status' && method === 'POST') {
      const data = await getTkaParticipantLiveStatus(
        body.sessionId,
        body.snapshotToken,
        { env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/exam/finish' && method === 'POST') {
      const data = await finishTkaExamSession(
        {
          sessionId: body.sessionId,
          snapshotToken: body.snapshotToken,
          editedAnswers: body.editedAnswers as Record<string, unknown> | undefined,
          terminatedByViolation: body.terminatedByViolation,
          violationCount: body.violationCount,
          violationLogs: body.violationLogs,
          terminationReason: body.terminationReason,
        },
        { env: process.env }
      );
      sendJson(res, 200, { ok: true, data });
      return;
    }

    // ==================== RUANG PENGUJI TKA (TERPISAH DARI PENGEMBANG) ====================
    if (route === 'tka/penguji/create-room' && method === 'POST') {
      const data = await createTkaExaminerRoom(body, { env: process.env });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/penguji/login' && method === 'POST') {
      const data = await loginTkaExaminerRoom(body, { env: process.env });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/penguji/dashboard' && method === 'GET') {
      const data = await getTkaExaminerRoomDashboard(authHeader, { env: process.env });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/penguji/participant' && method === 'GET') {
      const sessionId = getQueryParam(req, 'sessionId');
      const data = await getTkaExaminerParticipantDetail(authHeader, sessionId, {
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'tka/penguji/terminate' && method === 'POST') {
      const data = await terminateTkaParticipantByExaminer(authHeader, body, {
        env: process.env,
      });
      sendJson(res, 200, { ok: true, data });
      return;
    }

    // ==================== OPERATOR SEKOLAH (SURAT MASUK/KELUAR) & SIAPBOS ====================
    if (route === 'siapbos/workspace' && method === 'GET') {
      const schoolKey = getQueryParam(req, 'schoolKey');
      const data = await loadSiapbosWorkspace(schoolKey, process.env);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'siapbos/workspace' && method === 'POST') {
      const payload =
        body.workspace && typeof body.workspace === 'object'
          ? (body.workspace as Record<string, unknown>)
          : body;
      const data = await saveFullSiapbosWorkspace(body.schoolKey, payload, process.env);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'siapbos/transaction/save' && method === 'POST') {
      const txPayload =
        body.transaction && typeof body.transaction === 'object'
          ? (body.transaction as Record<string, unknown>)
          : body;
      const data = await saveSiapbosTransactionWithCrossSync(body.schoolKey, txPayload, process.env);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'operator/surat/list' && method === 'GET') {
      const schoolKey = getQueryParam(req, 'schoolKey');
      const yearParam = Number(getQueryParam(req, 'tahun')) || new Date().getFullYear();
      const { workspace, storageMode } = await loadSiapbosWorkspace(schoolKey, process.env);
      sendJson(res, 200, {
        ok: true,
        data: {
          suratAgenda: workspace.suratAgenda,
          nextMasukAgenda: getNextSuratAgendaNumber(workspace.suratAgenda, 'MASUK', yearParam),
          nextKeluarAgenda: getNextSuratAgendaNumber(workspace.suratAgenda, 'KELUAR', yearParam),
          kodeSingkatSurat: workspace.profile.kodeSingkatSurat || 'SEK',
          storageMode,
        },
      });
      return;
    }

    if (route === 'operator/surat/save' && method === 'POST') {
      const entryPayload =
        body.entry && typeof body.entry === 'object'
          ? (body.entry as Record<string, unknown>)
          : body;
      const data = await upsertSuratAgendaEntry(body.schoolKey, entryPayload, process.env);
      sendJson(res, 200, { ok: true, data });
      return;
    }

    if (route === 'operator/surat/delete' && method === 'POST') {
      const data = await deleteSuratAgendaEntry(
        body.schoolKey,
        String(body.id ?? ''),
        process.env
      );
      sendJson(res, 200, { ok: true, data });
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
