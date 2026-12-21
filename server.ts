import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { FriendlyApiError } from './src/utils/apiClient.ts';
import { toClientFriendlyError } from './src/utils/geminiHelpers.ts';
import { convertStaticQrisToDynamic } from './src/utils/qrisDynamic.ts';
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
} from './server/geminiBackend.ts';
import { checkReceiptPaymentStatus, isValidPaymentSku } from './server/paymentPricing.ts';
import { lookupSchoolByNpsn } from './server/npsnLookup.ts';
import { loginAccount, registerAccount, verifyBearerSession } from './server/authService.ts';
import { defaultCpnsDb } from './server/cpnsDatabase.ts';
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
} from './server/cpnsService.ts';
import {
  approveQrisBriTransactionByAdmin,
  checkBriTransactionStatusAsync,
  confirmBuyerTransfer,
  createBriTransaction,
  getEffectiveStaticQrisConfig,
  resolveWaRedirectUrl,
  saveAdminStaticQrisConfig,
  syncQrisTransactionToKv,
  updateBriTransactionContact,
} from './server/qrisBriService.ts';
import adminBypassHandler from './server/handlers/admin-bypass.js';
import approveHandler from './server/handlers/approve.js';
import revokeHandler from './server/handlers/revoke.js';
import {
  kvDeleteKey,
  kvSetJson,
  verifyAdminMasterBypassToken,
  verifyStatelessOrderLink,
} from './server/_qrisShared.js';
import {
  finishSkbExamSession,
  getSkbServerStatus,
  issueSkdGraduationTokenForUser,
  listSkbKisiKisiCatalog,
  recordSkbViolationSession,
  saveAndAdvanceSkbQuestion,
  startSkbExamSession,
  verifySkbEntryTokenAsync,
} from './server/skbService.ts';
import {
  createStoreCheckoutOrder,
  getStoreCatalogPayload,
  resolveAndCheckStoreInvoice,
  submitContactSupportTicket,
} from './server/storeService.ts';
import {
  createDuitkuInvoiceForCheckout,
  processDuitkuCallback,
  resolveDuitkuConfig,
} from './server/duitkuService.ts';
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
} from './server/tkaService.ts';
import {
  deleteSuratAgendaEntry,
  getNextSuratAgendaNumber,
  loadSiapbosWorkspace,
  saveFullSiapbosWorkspace,
  saveSiapbosTransactionWithCrossSync,
  upsertSuratAgendaEntry,
} from './server/siapbosService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

function sendApiError(res: Response, err: unknown) {
  const friendly = toClientFriendlyError(err);
  const status = friendly.status >= 400 ? friendly.status : friendly.status === 0 ? 502 : 500;
  res.status(status).json({
    ok: false,
    error: friendly.message,
    errorType: friendly.errorType,
    technicalDetail: friendly.technicalDetail,
    retryable: friendly.isRetryable,
  });
}

function handleJsonRoute<T>(
  handler: (req: Request) => Promise<T>
): (req: Request, res: Response) => Promise<void> {
  return async (req: Request, res: Response) => {
    try {
      const data = await handler(req);
      res.status(200).json({ ok: true, data });
    } catch (err) {
      sendApiError(res, err);
    }
  };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '12mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err) {
      const expressErr = err as { type?: string; message?: string };
      if (expressErr.type === 'entity.too.large') {
        res.status(413).json({
          ok: false,
          error: 'Ukuran payload melebihi batas maksimal server (12 MB).',
          errorType: 'VALIDATION_400',
          technicalDetail: expressErr.message || 'Payload too large',
          retryable: false,
        });
        return;
      }
      if (expressErr.type === 'entity.parse.failed') {
        res.status(400).json({
          ok: false,
          error: 'Format JSON permintaan tidak valid.',
          errorType: 'VALIDATION_400',
          technicalDetail: expressErr.message || 'Malformed JSON body',
          retryable: false,
        });
        return;
      }
    }
    if (req.path.startsWith('/api/')) {
      sendApiError(res, err);
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, status: 'healthy' });
  });

  app.get(
    '/api/school-npsn',
    handleJsonRoute((req) => lookupSchoolByNpsn(String(req.query?.npsn ?? '')))
  );

  app.post(
    '/api/auth/register',
    handleJsonRoute(async (req) => registerAccount(req.body ?? {}))
  );

  app.post(
    '/api/auth/login',
    handleJsonRoute(async (req) => loginAccount(req.body ?? {}))
  );

  app.get(
    '/api/auth/me',
    handleJsonRoute(async (req) => ({
      user: verifyBearerSession(String(req.headers.authorization ?? '')),
    }))
  );

  app.post(
    '/api/gemini/stage1',
    handleJsonRoute((req) => runStage1Server(req.body?.input))
  );

  app.post(
    '/api/gemini/unit-modul',
    handleJsonRoute((req) => runUnitModulAjarServer(req.body))
  );

  app.post(
    '/api/gemini/unit-materi-lkpd',
    handleJsonRoute((req) => runUnitMateriLkpdCoreServer(req.body))
  );

  app.post(
    '/api/gemini/unit-evaluasi',
    handleJsonRoute((req) => runUnitEvaluasiMandiriServer(req.body))
  );

  app.post(
    '/api/gemini/stage3-meta',
    handleJsonRoute((req) => runStage3MetaServer(req.body))
  );

  app.post(
    '/api/gemini/stage3-pg',
    handleJsonRoute((req) => runStage3BankSoalPgServer(req.body))
  );

  app.post(
    '/api/gemini/stage3-isian-uraian',
    handleJsonRoute((req) => runStage3IsianUraianServer(req.body))
  );

  app.post(
    '/api/gemini/stage3-rapor',
    handleJsonRoute((req) => runStage3RaporDanRefleksiServer(req.body))
  );

  app.post(
    '/api/gemini/stage4-administrasi',
    handleJsonRoute((req) => runStage4AdministrasiPelengkapServer(req.body))
  );

  app.post(
    '/api/gemini/kokurikuler-stage1',
    handleJsonRoute((req) => runKokurikulerStage1Server(req.body?.input))
  );

  app.post(
    '/api/gemini/kokurikuler-stage2',
    handleJsonRoute((req) => runKokurikulerStage2Server(req.body?.input, req.body?.stage1))
  );

  app.post(
    '/api/gemini/ekstrakurikuler-stage1',
    handleJsonRoute((req) => runEkstrakurikulerStage1Server(req.body?.input))
  );

  app.post(
    '/api/gemini/ekstrakurikuler-stage2',
    handleJsonRoute((req) => runEkstrakurikulerStage2Server(req.body?.input, req.body?.stage1))
  );

  app.post(
    '/api/gemini/extract-cp',
    handleJsonRoute((req) => extractCpFromUploadedFileServer(req.body))
  );

  const handleCheckPaymentStatus = handleJsonRoute(async (req) => {
    const rawOrderId = String(req.body?.merchantOrderId ?? req.query?.merchantOrderId ?? '');
    const receiptToken =
      typeof req.body?.receiptToken === 'string'
        ? req.body.receiptToken
        : typeof req.query?.receiptToken === 'string'
          ? req.query.receiptToken
          : undefined;
    const rawDocId =
      typeof req.body?.documentId === 'string'
        ? req.body.documentId
        : typeof req.query?.documentId === 'string'
          ? req.query.documentId
          : undefined;
    const rawSku = req.body?.sku ?? req.query?.sku;
    const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();

    if (bypassHeader && verifyAdminMasterBypassToken(bypassHeader)) {
      return {
        merchantOrderId: rawOrderId || `VIP-${Date.now()}`,
        sku: isValidPaymentSku(rawSku) ? rawSku : 'SCHOOL_ALL_IN_ONE',
        documentId: rawDocId || 'VIP_ALL_DOCS',
        unlockedDocumentIds: rawDocId ? [rawDocId] : ['VIP_ALL_DOCS'],
        amount: 0,
        status: 'PAID',
        statusCode: '00',
        paidAt: new Date().toISOString(),
        reference: 'ADMIN-MASTER-BYPASS',
        receiptToken,
        statusMessage: 'Mode VIP Ruang Admin aktif.',
      };
    }

    if (rawOrderId.startsWith('BRI-')) {
      try {
        const bri = await checkBriTransactionStatusAsync(rawOrderId, defaultCpnsDb, process.env, {
          p: req.body?.p ?? req.query?.p,
          s: req.body?.s ?? req.query?.s,
        });
        return {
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
        };
      } catch (err) {
        if (!receiptToken) {
          throw err;
        }
      }
    }

    return checkReceiptPaymentStatus({
      merchantOrderId: rawOrderId,
      documentId: rawDocId,
      sku: isValidPaymentSku(rawSku) ? rawSku : undefined,
      receiptToken,
    });
  });

  app.get('/api/check-payment-status', handleCheckPaymentStatus);
  app.post('/api/check-payment-status', handleCheckPaymentStatus);

  // ======================== CPNS CAT 2026 STRICT-GUARDED ROUTES ========================
  app.get('/api/cpns/packages', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: Object.values(CPNS_PACKAGES) });
  });

  app.post(
    '/api/cpns/auth',
    handleJsonRoute(async (req) => registerOrLoginCpnsUser(req.body ?? {}))
  );

  app.get(
    '/api/cpns/me',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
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
      return { user, transactions, sessions, totalQuotaRemaining };
    })
  );

  app.post(
    '/api/cpns/orders',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return createCpnsOrder(user, req.body?.packageSku);
    })
  );

  app.post(
    '/api/cpns/orders/:merchantOrderId/manual',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return selectManualCpnsPayment(user, String(req.params.merchantOrderId || ''));
    })
  );

  app.get(
    '/api/cpns/orders/:merchantOrderId/status',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return checkCpnsOrderStatus(user, String(req.params.merchantOrderId || ''));
    })
  );

  app.post(
    '/api/cpns/validate-token',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();
      if (
        bypassHeader &&
        verifyAdminMasterBypassToken(bypassHeader) &&
        (req.body?.vipBypass === true || !String(req.body?.token ?? '').trim())
      ) {
        return validateCpnsVipBypass(
          user,
          req.body?.packageSku ?? req.body?.sku,
          defaultCpnsDb,
          process.env
        );
      }
      const oid = String(req.body?.orderId ?? req.body?.id_transaksi ?? req.body?.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (req.body?.p && req.body?.s) {
        const sc = verifyStatelessOrderLink(req.body.p, req.body.s);
        if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
      }
      return validateCpnsTokenForUser(
        user,
        req.body?.token,
        defaultCpnsDb,
        process.env,
        req.body ?? {}
      );
    })
  );

  app.post(
    '/api/cpns/exam/start',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      const bypassHeader = String(req.headers['x-admin-bypass'] ?? '').trim();
      if (
        bypassHeader &&
        verifyAdminMasterBypassToken(bypassHeader) &&
        (req.body?.vipBypass === true || !String(req.body?.token ?? '').trim())
      ) {
        return startCpnsExamSessionVip(
          user,
          {
            packageSku: req.body?.packageSku ?? req.body?.sku,
            paktaAccepted: req.body?.paktaAccepted,
          },
          defaultCpnsDb,
          process.env
        );
      }
      const oid = String(req.body?.orderId ?? req.body?.id_transaksi ?? req.body?.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (req.body?.p && req.body?.s) {
        const sc = verifyStatelessOrderLink(req.body.p, req.body.s);
        if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
      }
      return startCpnsExamSession(user, {
        ...(req.body ?? {}),
        token: req.body?.token,
        paktaAccepted: req.body?.paktaAccepted,
      });
    })
  );

  app.post(
    '/api/cpns/exam/answer',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return saveCpnsExamAnswer(
        user,
        String(req.body?.sessionId ?? ''),
        String(req.body?.questionId ?? ''),
        req.body?.displayKey
      );
    })
  );

  app.post(
    '/api/cpns/exam/violation',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return recordCpnsViolation(
        user,
        String(req.body?.sessionId ?? ''),
        req.body?.answers as Record<string, unknown> | undefined,
        defaultCpnsDb,
        process.env,
        {
          type: req.body?.violationType,
          detail: req.body?.violationDetail,
          timestamp: req.body?.timestamp,
        }
      );
    })
  );

  app.post(
    '/api/cpns/exam/finish',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return finishCpnsExamSession(
        user,
        String(req.body?.sessionId ?? ''),
        req.body?.answers as Record<string, unknown> | undefined
      );
    })
  );

  // ======================== ADMIN TOKEN GENERATOR (/admin-token) ========================
  app.get(
    '/api/admin-token/status',
    handleJsonRoute(async () => getAdminAuthStatus())
  );

  app.post(
    '/api/admin-token/setup',
    handleJsonRoute(async (req) => setupInitialAdminPassword(req.body?.password))
  );

  app.post(
    '/api/admin-token/login',
    handleJsonRoute(async (req) => loginAdminTokenConsole(req.body?.password))
  );

  app.get(
    '/api/admin-token/records',
    handleJsonRoute(async (req) => {
      verifyAdminBearer(String(req.headers.authorization ?? ''));
      return adminListRecords();
    })
  );

  app.post(
    '/api/admin-token/generate',
    handleJsonRoute(async (req) => {
      verifyAdminBearer(String(req.headers.authorization ?? ''));
      return adminGenerateToken(req.body ?? {});
    })
  );

  app.post(
    '/api/sipadu/validate-admin-token',
    handleJsonRoute(async (req) => {
      const oid = String(req.body?.orderId ?? req.body?.id_transaksi ?? req.body?.merchantOrderId ?? '').trim();
      if (oid) await hydrateOrderStateFromKv(oid);
      if (req.body?.p && req.body?.s) {
        const sc = verifyStatelessOrderLink(req.body.p, req.body.s);
        if (sc?.orderId) await hydrateOrderStateFromKv(sc.orderId);
      }
      if (Array.isArray(req.body?.candidates)) {
        for (const c of req.body.candidates) {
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
      return redeemSipaduAdminToken(req.body?.token, defaultCpnsDb, process.env, req.body ?? {});
    })
  );

  const handleTokenCheck = handleJsonRoute(async (req) =>
    verifyHybridTokenAsync({
      token: req.body?.token ?? req.query?.token,
      p: req.body?.p ?? req.query?.p,
      s: req.body?.s ?? req.query?.s,
      createdAt: req.body?.createdAt ?? req.query?.createdAt,
      orderId: req.body?.orderId ?? req.query?.orderId,
      id_transaksi: req.body?.id_transaksi ?? req.query?.id_transaksi,
      merchantOrderId: req.body?.merchantOrderId ?? req.query?.merchantOrderId,
      pkg: req.body?.pkg ?? req.query?.pkg,
      paket: req.body?.paket ?? req.query?.paket,
      paketLabel: req.body?.paketLabel ?? req.query?.paketLabel,
      sku: req.body?.sku ?? req.query?.sku,
      packageSku: req.body?.packageSku ?? req.query?.packageSku,
      documentId: req.body?.documentId ?? req.query?.documentId,
      unlockedDocumentIds: req.body?.unlockedDocumentIds,
      schoolKey: req.body?.schoolKey ?? req.query?.schoolKey,
      amount: req.body?.amount ?? req.query?.amount,
      candidates: req.body?.candidates,
    })
  );

  app.get('/api/token-check', handleTokenCheck);
  app.post('/api/token-check', handleTokenCheck);
  app.get('/api/verify-token', handleTokenCheck);
  app.post('/api/verify-token', handleTokenCheck);

  // ======================== PRIVACY-FIRST WHATSAPP ADMIN REDIRECT ========================
  app.get('/api/wa', (req: Request, res: Response) => {
    try {
      const targetUrl = resolveWaRedirectUrl(req.query?.text);
      res.redirect(302, targetUrl);
    } catch (err) {
      sendApiError(res, err);
    }
  });

  // ======================== DYNAMIC QRIS BRI & MACRODROID WEBHOOK ========================
  app.get(
    '/api/qris-bri/public-status',
    handleJsonRoute(async () => {
      const cfg = getEffectiveStaticQrisConfig();
      return {
        configured: cfg.configured,
        merchantLabel: cfg.merchantLabel,
      };
    })
  );

  app.get(
    '/api/admin-token/qris-config',
    handleJsonRoute(async (req) => {
      verifyAdminBearer(String(req.headers.authorization ?? ''));
      const cfg = getEffectiveStaticQrisConfig();
      return {
        configured: cfg.configured,
        source: cfg.source,
        merchantLabel: cfg.merchantLabel,
        updatedAt: cfg.updatedAt,
        crcValid: cfg.crcValid,
        previewTail: cfg.rawStaticQris
          ? `${cfg.rawStaticQris.slice(0, 18)}...${cfg.rawStaticQris.slice(-8)}`
          : '',
      };
    })
  );

  app.post(
    '/api/admin-token/qris-config',
    handleJsonRoute(async (req) => {
      verifyAdminBearer(String(req.headers.authorization ?? ''));
      return saveAdminStaticQrisConfig(req.body ?? {});
    })
  );

  app.get('/api/qris', async (req: Request, res: Response) => {
    try {
      const rawAmount = String(req.query?.amount ?? '').replace(/[^\d]/g, '');
      const amount = Math.round(Number(rawAmount));
      if (!Number.isFinite(amount) || amount < 100 || amount > 100_000_000) {
        sendApiError(
          res,
          new FriendlyApiError('Nominal pembayaran (?amount=...) tidak valid.', 400, false, 'VALIDATION_400')
        );
        return;
      }

      const staticCfg = getEffectiveStaticQrisConfig();
      if (!staticCfg.configured || !staticCfg.rawStaticQris) {
        sendApiError(
          res,
          new FriendlyApiError(
            'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.',
            503,
            true,
            'QRIS_BRI_NOT_CONFIGURED'
          )
        );
        return;
      }

      const qrisString = convertStaticQrisToDynamic(staticCfg.rawStaticQris, amount);
      const qrImageUrl = await QRCode.toDataURL(qrisString, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#0B192C', light: '#ffffff' },
      });

      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({
        ok: true,
        amount,
        merchantLabel: staticCfg.merchantLabel,
        qrisString,
        qris_dinamis: qrisString,
        qrImageUrl,
        data: {
          amount,
          merchantLabel: staticCfg.merchantLabel,
          qrisString,
          qris_dinamis: qrisString,
          qrImageUrl,
        },
      });
    } catch (err) {
      sendApiError(res, err);
    }
  });

  app.post(
    '/api/create-transaction',
    handleJsonRoute(async (req) => {
      const authHeader = String(req.headers.authorization ?? '').trim();
      const cpnsUser = authHeader ? verifyCpnsBearerSession(authHeader) : null;
      const tx = createBriTransaction(req.body ?? {}, cpnsUser);
      await syncQrisTransactionToKv(tx);
      return {
        ...tx,
        issued_token: tx.status === 'LUNAS' ? tx.issued_token : null,
      };
    })
  );

  app.post(
    '/api/update-transaction-contact',
    handleJsonRoute(async (req) => {
      const result = updateBriTransactionContact(req.body ?? {});
      const idTransaksi = String(req.body?.id_transaksi ?? '').trim();
      const updatedTx = idTransaksi ? defaultCpnsDb.getQrisTransaction(idTransaksi) : null;
      if (updatedTx) {
        await syncQrisTransactionToKv(updatedTx);
      }
      return result;
    })
  );

  app.post(
    '/api/confirm-transfer',
    handleJsonRoute(async (req) => {
      const authHeader = String(req.headers.authorization ?? '').trim();
      const cpnsUser = authHeader ? verifyCpnsBearerSession(authHeader) : null;
      const tx = confirmBuyerTransfer(req.body ?? {}, cpnsUser);
      await syncQrisTransactionToKv(tx);
      const { approve_token: _hiddenApproveToken, ...safeTx } = tx;
      return {
        ...safeTx,
        issued_token:
          tx.status === 'LUNAS' || tx.status === 'MENUNGGU_AKTIVASI' ? tx.issued_token : null,
      };
    })
  );

  app.get('/api/approve', async (req: Request, res: Response) => {
    await approveHandler(req, res);
  });

  app.get('/api/revoke', async (req: Request, res: Response) => {
    await revokeHandler(req, res);
  });

  app.get('/api/admin-bypass', async (req: Request, res: Response) => {
    await adminBypassHandler(req, res);
  });

  app.post('/api/admin-bypass', async (req: Request, res: Response) => {
    await adminBypassHandler(req, res);
  });

  app.post(
    '/api/admin-token/approve-qris',
    handleJsonRoute(async (req) => {
      verifyAdminBearer(String(req.headers.authorization ?? ''));
      const approved = approveQrisBriTransactionByAdmin(
        req.body?.id_transaksi ?? req.body?.merchantOrderId
      );
      await kvDeleteKey(`revoked_tx:${approved.transaction.id_transaksi}`);
      await kvSetJson(`approved_tx:${approved.transaction.id_transaksi}`, {
        orderId: approved.transaction.id_transaksi,
        token: approved.token,
        approvedAt: approved.transaction.paid_at || new Date().toISOString(),
      });
      await syncQrisTransactionToKv(approved.transaction);
      return approved;
    })
  );

  app.get(
    '/api/check-status',
    handleJsonRoute(async (req) =>
      checkBriTransactionStatusAsync(
        req.query?.id ?? req.query?.merchantOrderId,
        defaultCpnsDb,
        process.env,
        { p: req.query?.p, s: req.query?.s }
      )
    )
  );

  // ======================== SKB ADAPTIVE CAT ROUTES ========================
  app.get('/api/skb/status', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: getSkbServerStatus(process.env) });
  });

  app.get('/api/generate-skb', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: getSkbServerStatus(process.env) });
  });

  app.post(
    '/api/generate-skb',
    handleJsonRoute(async (req) => {
      const action = String(req.body?.action ?? 'start').trim().toLowerCase();
      if (action === 'next') {
        return saveAndAdvanceSkbQuestion(
          {
            sessionId: req.body?.sessionId,
            snapshotToken: req.body?.snapshotToken,
            currentNomorSoal: req.body?.currentNomorSoal,
            selectedOption: req.body?.selectedOption,
            editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
          },
          { db: defaultCpnsDb, env: process.env }
        );
      }
      if (action === 'violation') {
        return recordSkbViolationSession(
          {
            sessionId: req.body?.sessionId,
            snapshotToken: req.body?.snapshotToken,
            violationType: req.body?.violationType,
            violationDetail: req.body?.violationDetail,
            timestamp: req.body?.timestamp,
            currentNomorSoal: req.body?.currentNomorSoal,
            selectedOption: req.body?.selectedOption,
            editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
          },
          { db: defaultCpnsDb, env: process.env }
        );
      }
      if (action === 'finish') {
        return finishSkbExamSession(
          {
            sessionId: req.body?.sessionId,
            snapshotToken: req.body?.snapshotToken,
            currentNomorSoal: req.body?.currentNomorSoal,
            selectedOption: req.body?.selectedOption,
            editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
            saveAdminPreview: req.body?.saveAdminPreview,
            terminatedByViolation: req.body?.terminatedByViolation,
            violationCount: req.body?.violationCount,
            violationLogs: req.body?.violationLogs,
            terminationReason: req.body?.terminationReason,
          },
          {
            db: defaultCpnsDb,
            env: process.env,
            adminBypassHeader: req.headers['x-admin-bypass'],
          }
        );
      }
      return startSkbExamSession(req.body ?? {}, {
        db: defaultCpnsDb,
        env: process.env,
        adminBypassHeader: req.headers['x-admin-bypass'],
      });
    })
  );

  app.get('/api/skb/kisi-kisi', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: listSkbKisiKisiCatalog() });
  });

  app.post(
    '/api/skb/issue-skd-token',
    handleJsonRoute(async (req) => {
      const user = verifyCpnsBearerSession(String(req.headers.authorization ?? ''));
      return issueSkdGraduationTokenForUser(user, req.body ?? {}, defaultCpnsDb, process.env);
    })
  );

  app.post(
    '/api/skb/verify-token',
    handleJsonRoute(async (req) =>
      verifySkbEntryTokenAsync(req.body?.token, process.env, {
        db: defaultCpnsDb,
        skbTokenProof: req.body?.skbTokenProof,
        jabatan: req.body?.jabatan,
        jenjang: req.body?.jenjang,
        bidangStudi: req.body?.bidangStudi,
        namaPeserta: req.body?.namaPeserta,
        targetSoal: req.body?.targetSoal,
      })
    )
  );

  app.post(
    '/api/skb/exam/start',
    handleJsonRoute(async (req) =>
      startSkbExamSession(req.body ?? {}, {
        db: defaultCpnsDb,
        env: process.env,
        adminBypassHeader: req.headers['x-admin-bypass'],
      })
    )
  );

  app.post(
    '/api/skb/exam/next',
    handleJsonRoute(async (req) =>
      saveAndAdvanceSkbQuestion(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          currentNomorSoal: req.body?.currentNomorSoal,
          selectedOption: req.body?.selectedOption,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
        },
        { db: defaultCpnsDb, env: process.env }
      )
    )
  );

  app.post(
    '/api/skb/exam/violation',
    handleJsonRoute(async (req) =>
      recordSkbViolationSession(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          violationType: req.body?.violationType,
          violationDetail: req.body?.violationDetail,
          timestamp: req.body?.timestamp,
          currentNomorSoal: req.body?.currentNomorSoal,
          selectedOption: req.body?.selectedOption,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
        },
        { db: defaultCpnsDb, env: process.env }
      )
    )
  );

  app.post(
    '/api/skb/exam/finish',
    handleJsonRoute(async (req) =>
      finishSkbExamSession(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          currentNomorSoal: req.body?.currentNomorSoal,
          selectedOption: req.body?.selectedOption,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
          saveAdminPreview: req.body?.saveAdminPreview,
          terminatedByViolation: req.body?.terminatedByViolation,
          violationCount: req.body?.violationCount,
          violationLogs: req.body?.violationLogs,
          terminationReason: req.body?.terminationReason,
        },
        {
          db: defaultCpnsDb,
          env: process.env,
          adminBypassHeader: req.headers['x-admin-bypass'],
        }
      )
    )
  );

  // ======================== STORE CATALOG, CHECKOUT, INVOICE & SUPPORT ========================
  app.get('/api/store/packages', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: getStoreCatalogPayload() });
  });

  app.post(
    '/api/store/checkout',
    handleJsonRoute(async (req) =>
      createStoreCheckoutOrder(req.body ?? {}, { db: defaultCpnsDb, env: process.env })
    )
  );

  app.get(
    '/api/store/invoice/:id',
    handleJsonRoute(async (req) => {
      const orderCode = decodeURIComponent(String(req.params.id || ''));
      const invoiceToken = req.query?.invoiceToken ?? req.query?.token;
      return resolveAndCheckStoreInvoice(orderCode, invoiceToken, {
        db: defaultCpnsDb,
        env: process.env,
      });
    })
  );

  const handleStoreCheckStatus = handleJsonRoute(async (req) => {
    const orderCode = req.body?.orderCode ?? req.body?.id ?? req.query?.orderCode ?? req.query?.id;
    const invoiceToken =
      req.body?.invoiceToken ?? req.body?.token ?? req.query?.invoiceToken ?? req.query?.token;
    return resolveAndCheckStoreInvoice(orderCode, invoiceToken, {
      db: defaultCpnsDb,
      env: process.env,
    });
  });

  app.post('/api/store/check-status', handleStoreCheckStatus);
  app.get('/api/store/check-status', handleStoreCheckStatus);

  app.post(
    '/api/store/contact',
    handleJsonRoute(async (req) => submitContactSupportTicket(req.body ?? {}, defaultCpnsDb))
  );

  // ======================== DUITKU PAYMENT GATEWAY (API V2) ========================
  app.get('/api/duitku/status', (_req: Request, res: Response) => {
    const cfg = resolveDuitkuConfig(process.env);
    res.status(200).json({
      ok: true,
      data: { configured: cfg.configured, envMode: cfg.envMode },
    });
  });

  app.post(
    '/api/duitku/create-invoice',
    handleJsonRoute(async (req) =>
      createDuitkuInvoiceForCheckout(req.body ?? {}, {
        db: defaultCpnsDb,
        env: process.env,
      })
    )
  );

  app.post(
    '/api/duitku-callback',
    handleJsonRoute(async (req) =>
      processDuitkuCallback(req.body ?? {}, {
        db: defaultCpnsDb,
        env: process.env,
      })
    )
  );

  // ======================== UJIAN TKA (TES KEMAMPUAN AKADEMIK) ADAPTIF ========================
  app.get('/api/tka/bank-summary', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, data: getTkaBankSummary() });
  });

  app.post(
    '/api/tka/exam/start',
    handleJsonRoute(async (req) =>
      startTkaExamSession(req.body ?? {}, {
        env: process.env,
      })
    )
  );

  app.post(
    '/api/tka/exam/answer',
    handleJsonRoute(async (req) =>
      submitTkaAnswerAndAdvance(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          currentNomorSoal: req.body?.currentNomorSoal,
          selectedOption: req.body?.selectedOption,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
          flagged: req.body?.flagged,
        },
        { env: process.env }
      )
    )
  );

  app.post(
    '/api/tka/exam/violation',
    handleJsonRoute(async (req) =>
      recordTkaViolation(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          violationType: req.body?.violationType,
          violationDetail: req.body?.violationDetail,
          timestamp: req.body?.timestamp,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
        },
        { env: process.env }
      )
    )
  );

  app.post(
    '/api/tka/exam/status',
    handleJsonRoute(async (req) =>
      getTkaParticipantLiveStatus(req.body?.sessionId, req.body?.snapshotToken, {
        env: process.env,
      })
    )
  );

  app.post(
    '/api/tka/exam/finish',
    handleJsonRoute(async (req) =>
      finishTkaExamSession(
        {
          sessionId: req.body?.sessionId,
          snapshotToken: req.body?.snapshotToken,
          editedAnswers: req.body?.editedAnswers as Record<string, unknown> | undefined,
          terminatedByViolation: req.body?.terminatedByViolation,
          violationCount: req.body?.violationCount,
          violationLogs: req.body?.violationLogs,
          terminationReason: req.body?.terminationReason,
        },
        { env: process.env }
      )
    )
  );

  // ======================== RUANG PENGUJI TKA (TERPISAH DARI PENGEMBANG) ========================
  app.post(
    '/api/tka/penguji/create-room',
    handleJsonRoute(async (req) => createTkaExaminerRoom(req.body ?? {}, { env: process.env }))
  );

  app.post(
    '/api/tka/penguji/login',
    handleJsonRoute(async (req) => loginTkaExaminerRoom(req.body ?? {}, { env: process.env }))
  );

  app.get(
    '/api/tka/penguji/dashboard',
    handleJsonRoute(async (req) =>
      getTkaExaminerRoomDashboard(String(req.headers.authorization ?? ''), {
        env: process.env,
      })
    )
  );

  app.get(
    '/api/tka/penguji/participant',
    handleJsonRoute(async (req) =>
      getTkaExaminerParticipantDetail(
        String(req.headers.authorization ?? ''),
        req.query?.sessionId,
        { env: process.env }
      )
    )
  );

  app.post(
    '/api/tka/penguji/terminate',
    handleJsonRoute(async (req) =>
      terminateTkaParticipantByExaminer(
        String(req.headers.authorization ?? ''),
        req.body ?? {},
        { env: process.env }
      )
    )
  );

  // ==================== OPERATOR SEKOLAH (SURAT MASUK/KELUAR) & SIAPBOS ====================
  app.get(
    '/api/siapbos/workspace',
    handleJsonRoute(async (req) => loadSiapbosWorkspace(req.query?.schoolKey, process.env))
  );

  app.post(
    '/api/siapbos/workspace',
    handleJsonRoute(async (req) => {
      const payload =
        req.body?.workspace && typeof req.body.workspace === 'object'
          ? req.body.workspace
          : (req.body ?? {});
      return saveFullSiapbosWorkspace(req.body?.schoolKey, payload, process.env);
    })
  );

  app.post(
    '/api/siapbos/transaction/save',
    handleJsonRoute(async (req) => {
      const txPayload =
        req.body?.transaction && typeof req.body.transaction === 'object'
          ? req.body.transaction
          : (req.body ?? {});
      return saveSiapbosTransactionWithCrossSync(req.body?.schoolKey, txPayload, process.env);
    })
  );

  app.get(
    '/api/operator/surat/list',
    handleJsonRoute(async (req) => {
      const yearParam = Number(req.query?.tahun) || new Date().getFullYear();
      const { workspace, storageMode } = await loadSiapbosWorkspace(req.query?.schoolKey, process.env);
      return {
        suratAgenda: workspace.suratAgenda,
        nextMasukAgenda: getNextSuratAgendaNumber(workspace.suratAgenda, 'MASUK', yearParam),
        nextKeluarAgenda: getNextSuratAgendaNumber(workspace.suratAgenda, 'KELUAR', yearParam),
        kodeSingkatSurat: workspace.profile.kodeSingkatSurat || 'SEK',
        storageMode,
      };
    })
  );

  app.post(
    '/api/operator/surat/save',
    handleJsonRoute(async (req) => {
      const entryPayload =
        req.body?.entry && typeof req.body.entry === 'object' ? req.body.entry : (req.body ?? {});
      return upsertSuratAgendaEntry(req.body?.schoolKey, entryPayload, process.env);
    })
  );

  app.post(
    '/api/operator/surat/delete',
    handleJsonRoute(async (req) =>
      deleteSuratAgendaEntry(req.body?.schoolKey, String(req.body?.id ?? ''), process.env)
    )
  );

  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      error: `Endpoint API tidak ditemukan: ${req.method} ${req.path}`,
      errorType: 'NOT_FOUND_404',
      technicalDetail: `Unknown route ${req.method} ${req.originalUrl}`,
      retryable: false,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.ENABLE_HMR === 'true' ? true : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Express server:', err);
  process.exit(1);
});
