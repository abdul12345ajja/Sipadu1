import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Download,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  PackageCheck,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  ActiveSchoolPrintContext,
  LockedFieldsSnapshot,
  PaymentSku,
  UserRole,
  VerifiedPaymentReceipt,
} from '../types/schoolAdmin.ts';
import { APP_DOMAIN_URL, getWhatsAppSupportPath } from '../utils/schoolGovernance.ts';
import {
  buildLockedFieldsSnapshotForSku,
  formatRupiah,
  isSubscriptionSku,
  TIER_INFO,
} from '../utils/schoolPricing.ts';

type PaymentStep = 1 | 2 | 3 | 4;

interface CreatedOrderState {
  merchantOrderId: string;
  sku: PaymentSku;
  documentId: string;
  unlockedDocumentIds: string[];
  schoolKey?: string;
  lockedFieldsSnapshot?: LockedFieldsSnapshot;
  amount: number;
  reference: string;
  qrString: string;
  paymentUrl: string | null;
  status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'PAID' | 'FAILED' | 'EXPIRED';
  statusCode: string;
  expiresAt: string;
  hargaDasar: number;
  kodeUnik: number;
  merchantLabel?: string;
  approveToken?: string;
  paketLabel?: string;
}

interface QrisPaymentModalProps {
  open: boolean;
  initialSku: PaymentSku;
  ownerScope: UserRole;
  documentId: string;
  schoolKey: string;
  schoolName: string;
  activeContext: ActiveSchoolPrintContext;
  itemTitle: string;
  pendingActionLabel: string;
  customerName?: string;
  customerContact?: string;
  onClose: () => void;
  onPaymentSuccess: (receipt: VerifiedPaymentReceipt) => void;
}

const PAYMENT_STEPS: Array<{
  step: PaymentStep;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { step: 1, label: '1. Akun', icon: UserCheck },
  { step: 2, label: '2. Pilih Paket', icon: PackageCheck },
  { step: 3, label: '3. Pembayaran', icon: QrCode },
  { step: 4, label: '4. Validasi Token', icon: KeyRound },
];

export const QrisPaymentModal: React.FC<QrisPaymentModalProps> = ({
  open,
  initialSku,
  ownerScope,
  documentId,
  schoolKey,
  schoolName,
  activeContext,
  itemTitle,
  pendingActionLabel,
  customerName,
  customerContact,
  onClose,
  onPaymentSuccess,
}) => {
  const [step, setStep] = useState<PaymentStep>(3);
  const [activeSku, setActiveSku] = useState<PaymentSku>(initialSku);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [order, setOrder] = useState<CreatedOrderState | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [pollingActive, setPollingActive] = useState(false);
  const [paidConfirmed, setPaidConfirmed] = useState(false);
  const [verifiedReceipt, setVerifiedReceipt] = useState<VerifiedPaymentReceipt | null>(null);
  const [manualOrderInput, setManualOrderInput] = useState('');
  const [manualTokenStatus, setManualTokenStatus] = useState<string | null>(null);
  const [validatingToken, setValidatingToken] = useState(false);
  const [buyerName, setBuyerName] = useState<string>(
    () => customerName || activeContext.activeTeacher?.namaGuru || activeContext.namaKepalaSekolah || ''
  );
  const [buyerWhatsapp, setBuyerWhatsapp] = useState<string>(() => customerContact || '');
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);
  const [confirmTransferError, setConfirmTransferError] = useState<string | null>(null);

  const paidHandledRef = useRef(false);
  const lastSyncedContactRef = useRef('');
  const onSuccessRef = useRef(onPaymentSuccess);
  onSuccessRef.current = onPaymentSuccess;
  const buyerNameRef = useRef(buyerName);
  buyerNameRef.current = buyerName;
  const buyerWhatsappRef = useRef(buyerWhatsapp);
  buyerWhatsappRef.current = buyerWhatsapp;

  useEffect(() => {
    if (open) {
      setActiveSku(initialSku);
      setStep(3);
      setConfirmTransferError(null);
      setBuyerName((prev: string) => {
        if (prev.trim()) return prev;
        return (
          customerName ||
          activeContext.activeTeacher?.namaGuru ||
          activeContext.namaKepalaSekolah ||
          ''
        );
      });
      setBuyerWhatsapp((prev: string) => {
        if (prev.trim()) return prev;
        return customerContact || '';
      });
    }
  }, [open, initialSku, customerName, customerContact, activeContext]);

  const activeTierMeta = TIER_INFO[activeSku];

  const subscriptionChoices = useMemo<PaymentSku[]>(() => {
    if (ownerScope === 'principal') {
      return ['BUNDLE_KEPSEK', 'SCHOOL_ALL_IN_ONE'];
    }
    if (ownerScope === 'teacher') {
      return ['BUNDLE_MAPEL_TEACHER', 'TEACHER_YEARLY', 'SCHOOL_ALL_IN_ONE'];
    }
    return ['SCHOOL_ALL_IN_ONE', 'BUNDLE_KEPSEK', 'TEACHER_YEARLY'];
  }, [ownerScope]);

  const lockedSnapshotPreview = useMemo(
    () => buildLockedFieldsSnapshotForSku(activeSku, activeContext),
    [activeSku, activeContext]
  );

  const triggerCreateOrder = useCallback(
    async (skuToOrder: PaymentSku) => {
      const isSub = isSubscriptionSku(skuToOrder);
      const lockedFieldsSnapshot = buildLockedFieldsSnapshotForSku(skuToOrder, activeContext);
      const mapelSuffix =
        skuToOrder === 'BUNDLE_MAPEL_TEACHER'
          ? `-${encodeURIComponent(
              (activeContext.activeTeacher.mataPelajaran || 'MAPEL')
                .trim()
                .toLowerCase()
                .replace(/\s+/g, '_')
                .slice(0, 32)
            )}`
          : '';
      const targetDocId = isSub ? `SUB-${skuToOrder}-${schoolKey}${mapelSuffix}` : documentId;

      if (!targetDocId) {
        setErrorText('Identitas dokumen/sekolah belum tersedia.');
        return;
      }

      const unlockedIds = [targetDocId];
      const safeSchool = schoolName.trim() || 'Sekolah';
      const effectiveTitle = isSub ? `${TIER_INFO[skuToOrder].title} (${safeSchool})` : itemTitle;

      setLoadingOrder(true);
      setErrorText(null);
      setOrder(null);
      setQrDataUrl('');
      setPaidConfirmed(false);
      setVerifiedReceipt(null);
      paidHandledRef.current = false;
      lastSyncedContactRef.current = '';

      try {
        let briTxData: {
          id_transaksi: string;
          paket?: string;
          harga_dasar: number;
          kode_unik: number;
          total_bayar: number;
          qris_dinamis: string;
          merchantLabel?: string;
          approve_token?: string | null;
        } | null = null;

        try {
          const initialName = buyerNameRef.current.trim();
          const initialContact = buyerWhatsappRef.current.trim() || customerContact || '';
          const txRes = await fetch('/api/create-transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              moduleType: 'SIPADU',
              sku: skuToOrder,
              documentId: targetDocId,
              unlockedDocumentIds: unlockedIds,
              schoolKey,
              paketLabel: effectiveTitle,
              buyerName: initialName || undefined,
              buyerWhatsapp: initialContact || undefined,
              buyerContact: initialContact || undefined,
            }),
          });
          const txJson = (await txRes.json().catch(() => ({}))) as {
            ok?: boolean;
            data?: {
              id_transaksi: string;
              paket?: string;
              harga_dasar: number;
              kode_unik: number;
              total_bayar: number;
              qris_dinamis: string;
              status: 'PENDING' | 'LUNAS' | 'EXPIRED';
              merchantLabel?: string;
              approve_token?: string | null;
            };
          };
          if (txRes.ok && txJson.ok && txJson.data) {
            briTxData = txJson.data;
          }
        } catch {
          // Continue to /api/qris?amount=... fallback when /api/create-transaction is unavailable
        }

        const baseAmount = TIER_INFO[skuToOrder].amount;
        const targetAmount = briTxData?.total_bayar ?? baseAmount;
        const qrRes = await fetch(
          `/api/qris?amount=${encodeURIComponent(String(targetAmount))}`,
          { method: 'GET', cache: 'no-store' }
        );
        const qrJson = (await qrRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          amount?: number;
          merchantLabel?: string;
          qrisString?: string;
          qris_dinamis?: string;
          qrImageUrl?: string;
          data?: {
            amount?: number;
            merchantLabel?: string;
            qrisString?: string;
            qris_dinamis?: string;
            qrImageUrl?: string;
          };
        };

        const qrImageUrl = qrJson.qrImageUrl || qrJson.data?.qrImageUrl || '';
        const qrisString =
          qrJson.qrisString ||
          qrJson.qris_dinamis ||
          qrJson.data?.qrisString ||
          qrJson.data?.qris_dinamis ||
          briTxData?.qris_dinamis ||
          '';

        if (!qrRes.ok || !qrJson.ok || !qrImageUrl) {
          throw new Error(
            qrJson.error ||
              'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.'
          );
        }

        const resolvedOrderId =
          briTxData?.id_transaksi ||
          `QRIS-${skuToOrder}-${Date.now().toString(36).toUpperCase()}`;

        setOrder({
          merchantOrderId: resolvedOrderId,
          sku: skuToOrder,
          documentId: targetDocId,
          unlockedDocumentIds: unlockedIds,
          schoolKey,
          lockedFieldsSnapshot,
          amount: targetAmount,
          reference: resolvedOrderId,
          qrString: qrisString,
          paymentUrl: null,
          status: 'PENDING',
          statusCode: '01',
          expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          hargaDasar: briTxData?.harga_dasar ?? baseAmount,
          kodeUnik: briTxData?.kode_unik ?? 0,
          merchantLabel:
            briTxData?.merchantLabel || qrJson.merchantLabel || qrJson.data?.merchantLabel,
          approveToken: briTxData?.approve_token ?? undefined,
          paketLabel: briTxData?.paket || effectiveTitle,
        });
        setManualOrderInput(resolvedOrderId);
        setQrDataUrl(qrImageUrl);
      } catch (err) {
        setErrorText(
          err instanceof Error
            ? err.message
            : 'Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via WhatsApp.'
        );
      } finally {
        setLoadingOrder(false);
      }
    },
    [activeContext, documentId, itemTitle, schoolKey, schoolName, customerContact]
  );

  useEffect(() => {
    if (!open) {
      setOrder(null);
      setQrDataUrl('');
      setErrorText(null);
      setPollingActive(false);
      setPaidConfirmed(false);
      setVerifiedReceipt(null);
      setManualTokenStatus(null);
      paidHandledRef.current = false;
      return;
    }
    void triggerCreateOrder(activeSku);
  }, [open, activeSku, triggerCreateOrder]);

  const pollBriStatus = useCallback(async (targetOrder: CreatedOrderState) => {
    if (paidHandledRef.current) return;
    setPollingActive(true);
    try {
      const res = await fetch(
        `/api/check-status?id=${encodeURIComponent(targetOrder.merchantOrderId)}`,
        { method: 'GET', cache: 'no-store' }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          id_transaksi: string;
          sku: PaymentSku;
          documentId: string;
          unlockedDocumentIds: string[];
          schoolKey?: string;
          total_bayar: number;
          status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'LUNAS' | 'EXPIRED';
          paid_at?: string | null;
          subscriptionExpiresAt?: string;
          issued_token?: string | null;
          receipt_token?: string | null;
        };
      };
      if (!res.ok || !json.ok || !json.data) return;

      if (json.data.status === 'LUNAS' && json.data.receipt_token && !paidHandledRef.current) {
        paidHandledRef.current = true;
        const activeToken = json.data.issued_token || targetOrder.reference;
        setPaidConfirmed(true);
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                status: 'PAID',
                statusCode: '00',
                reference: activeToken || prev.reference,
              }
            : prev
        );
        const receipt: VerifiedPaymentReceipt = {
          merchantOrderId: json.data.id_transaksi,
          sku: targetOrder.sku,
          documentId: json.data.documentId || targetOrder.documentId,
          unlockedDocumentIds:
            json.data.unlockedDocumentIds?.length > 0
              ? json.data.unlockedDocumentIds
              : targetOrder.unlockedDocumentIds,
          schoolKey: json.data.schoolKey ?? targetOrder.schoolKey,
          lockedFieldsSnapshot: targetOrder.lockedFieldsSnapshot,
          amount: json.data.total_bayar || targetOrder.amount,
          paidAt: json.data.paid_at || new Date().toISOString(),
          subscriptionExpiresAt: json.data.subscriptionExpiresAt,
          reference: activeToken || json.data.id_transaksi,
          receiptToken: json.data.receipt_token,
        };
        setVerifiedReceipt(receipt);
      } else if (json.data.status === 'MENUNGGU_KONFIRMASI') {
        setOrder((prev) =>
          prev && prev.status === 'PENDING' ? { ...prev, status: 'MENUNGGU_KONFIRMASI' } : prev
        );
      } else if (json.data.status === 'EXPIRED') {
        setOrder((prev) => (prev ? { ...prev, status: 'EXPIRED', statusCode: '02' } : prev));
        setErrorText('Kode unik pembayaran kedaluwarsa (>30 menit). Silakan klik Coba Ulang.');
      }
    } catch {
      // Ignore transient network errors and wait for next automatic interval
    } finally {
      setPollingActive(false);
    }
  }, []);

  const handleConfirmBuyerTransfer = async () => {
    if (!order) return;
    setConfirmTransferError(null);
    const cleanName = buyerName.trim();
    const waDigits = buyerWhatsapp.replace(/[^\d]/g, '');
    if (cleanName.length < 2) {
      setConfirmTransferError('Masukkan Nama Lengkap Anda terlebih dahulu.');
      return;
    }
    if (waDigits.length < 8) {
      setConfirmTransferError('Masukkan Nomor WhatsApp aktif (contoh: 0812xxxxxxxx).');
      return;
    }

    setConfirmingTransfer(true);
    try {
      const res = await fetch('/api/confirm-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_transaksi: order.merchantOrderId,
          moduleType: 'SIPADU',
          sku: order.sku,
          documentId: order.documentId,
          unlockedDocumentIds: order.unlockedDocumentIds,
          schoolKey: order.schoolKey,
          paketLabel: activeTierMeta.title,
          total_bayar: order.amount,
          buyerName: cleanName,
          buyerWhatsapp: buyerWhatsapp.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          id_transaksi: string;
          status: 'PENDING' | 'MENUNGGU_KONFIRMASI' | 'LUNAS' | 'EXPIRED';
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setConfirmTransferError(json.error || 'Gagal mencatat konfirmasi transfer.');
        return;
      }
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              merchantOrderId: json.data!.id_transaksi,
              status:
                json.data!.status === 'LUNAS' ? 'PAID' : 'MENUNGGU_KONFIRMASI',
            }
          : prev
      );
      setManualOrderInput(json.data.id_transaksi);
    } catch (err) {
      setConfirmTransferError(
        err instanceof Error ? err.message : 'Gagal menghubungi server konfirmasi transfer.'
      );
    } finally {
      setConfirmingTransfer(false);
    }
  };

  const syncBuyerContactToServer = useCallback(
    async (
      targetOrder: CreatedOrderState | null,
      nameVal: string,
      contactVal: string,
      forceSync = false
    ) => {
      if (!targetOrder?.approveToken || !targetOrder.merchantOrderId.startsWith('BRI-')) return;
      const cleanName = nameVal.trim();
      const cleanContact = contactVal.trim();
      if (!cleanName && !cleanContact) return;
      const syncKey = `${targetOrder.merchantOrderId}|${cleanName}|${cleanContact}`;
      if (!forceSync && lastSyncedContactRef.current === syncKey) return;
      lastSyncedContactRef.current = syncKey;

      try {
        const res = await fetch('/api/update-transaction-contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            id_transaksi: targetOrder.merchantOrderId,
            approve_token: targetOrder.approveToken,
            buyerName: cleanName,
            buyerWhatsapp: cleanContact,
            buyerContact: cleanContact,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          data?: { updated?: boolean; approve_token?: string };
        };
        if (res.ok && json.ok && json.data?.approve_token) {
          const nextKey = json.data.approve_token;
          setOrder((prev) =>
            prev && prev.merchantOrderId === targetOrder.merchantOrderId && prev.approveToken !== nextKey
              ? { ...prev, approveToken: nextKey }
              : prev
          );
        }
      } catch {
        // Non-blocking sync failure
      }
    },
    []
  );

  useEffect(() => {
    if (!open || !order?.approveToken) return;
    const timer = window.setTimeout(() => {
      void syncBuyerContactToServer(order, buyerName, buyerWhatsapp);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    open,
    order?.merchantOrderId,
    order?.approveToken,
    buyerName,
    buyerWhatsapp,
    order,
    syncBuyerContactToServer,
  ]);

  const buildWaConfirmHref = useCallback(
    (targetOrder: CreatedOrderState) => {
      const paketName = targetOrder.paketLabel || activeTierMeta.title;
      const kontakPembeli =
        buyerWhatsapp.trim() || customerContact || buyerName.trim() || '-';
      const lines = [
        'Halo Admin SIPADU, saya sudah transfer QRIS:',
        `- Paket: ${paketName}`,
        `- Nominal: ${formatRupiah(targetOrder.amount)}`,
        `- Email/WA: ${kontakPembeli}`,
      ];
      if (targetOrder.approveToken) {
        lines.push('');
        lines.push('Klik link berikut untuk mengaktifkan token secara otomatis:');
        lines.push(
          `${APP_DOMAIN_URL}/api/approve?id=${encodeURIComponent(targetOrder.merchantOrderId)}&key=${encodeURIComponent(targetOrder.approveToken)}`
        );
      } else {
        lines.push('');
        lines.push(`ID Transaksi: ${targetOrder.merchantOrderId}`);
      }
      return getWhatsAppSupportPath(lines.join('\n'));
    },
    [activeTierMeta.title, buyerName, buyerWhatsapp, customerContact]
  );

  useEffect(() => {
    if (
      !open ||
      !order ||
      (order.status !== 'PENDING' && order.status !== 'MENUNGGU_KONFIRMASI') ||
      paidConfirmed ||
      !order.merchantOrderId.startsWith('BRI-')
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      void pollBriStatus(order);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [open, order, paidConfirmed, pollBriStatus]);

  const handleManualTokenCheck = async () => {
    const orderIdToCheck = (manualOrderInput || order?.merchantOrderId || '').trim();
    if (!orderIdToCheck) {
      setManualTokenStatus('Masukkan Nomor Pesanan atau Kode Token SIPADU-XXXXXX terlebih dahulu.');
      return;
    }
    setValidatingToken(true);
    setManualTokenStatus(null);
    try {
      if (orderIdToCheck.toUpperCase().startsWith('SIPADU-')) {
        const res = await fetch('/api/sipadu/validate-admin-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: orderIdToCheck.toUpperCase() }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          data?: {
            valid: true;
            token: string;
            merchantOrderId: string;
            sku: PaymentSku;
            amount: number;
            receiptToken: string;
          };
        };
        if (!res.ok || !json.ok || !json.data) {
          setManualTokenStatus(json.error || 'Token SIPADU tidak valid atau sudah hangus.');
          return;
        }
        const sku = json.data.sku;
        const isSub = isSubscriptionSku(sku);
        const targetDocId = isSub ? `SUB-${sku}-${schoolKey}` : documentId;
        const days = TIER_INFO[sku]?.durationDays;
        const receipt: VerifiedPaymentReceipt = {
          merchantOrderId: json.data.merchantOrderId,
          sku,
          documentId: targetDocId,
          unlockedDocumentIds: [targetDocId],
          schoolKey,
          lockedFieldsSnapshot: buildLockedFieldsSnapshotForSku(sku, activeContext),
          amount: json.data.amount,
          paidAt: new Date().toISOString(),
          subscriptionExpiresAt: days
            ? new Date(Date.now() + days * 24 * 3600 * 1000).toISOString()
            : undefined,
          reference: json.data.token,
          receiptToken: json.data.receiptToken,
        };
        setVerifiedReceipt(receipt);
        setPaidConfirmed(true);
        setManualTokenStatus(
          `Token Admin ${json.data.token} terverifikasi dan telah dipakai. Mengaktifkan lisensi...`
        );
        if (!paidHandledRef.current) {
          paidHandledRef.current = true;
          window.setTimeout(() => {
            onSuccessRef.current(receipt);
          }, 400);
        }
        return;
      }

      const res = await fetch(
        `/api/check-payment-status?merchantOrderId=${encodeURIComponent(orderIdToCheck)}`,
        { method: 'GET', cache: 'no-store' }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          merchantOrderId: string;
          sku?: PaymentSku;
          documentId?: string;
          unlockedDocumentIds?: string[];
          schoolKey?: string;
          lockedFieldsSnapshot?: LockedFieldsSnapshot;
          amount: number;
          status: string;
          statusCode: string;
          paidAt?: string;
          subscriptionExpiresAt?: string;
          reference?: string;
          receiptToken?: string;
          statusMessage?: string;
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setManualTokenStatus(json.error || 'Nomor pesanan tidak ditemukan pada server.');
        return;
      }
      if (json.data.status === 'PAID' && json.data.statusCode === '00' && json.data.receiptToken) {
        const receipt: VerifiedPaymentReceipt = {
          merchantOrderId: json.data.merchantOrderId,
          sku: json.data.sku ?? activeSku,
          documentId: json.data.documentId || order?.documentId || documentId,
          unlockedDocumentIds:
            json.data.unlockedDocumentIds && json.data.unlockedDocumentIds.length > 0
              ? json.data.unlockedDocumentIds
              : order?.unlockedDocumentIds || [documentId],
          schoolKey: json.data.schoolKey ?? schoolKey,
          lockedFieldsSnapshot: json.data.lockedFieldsSnapshot ?? lockedSnapshotPreview,
          amount: json.data.amount,
          paidAt: json.data.paidAt || new Date().toISOString(),
          subscriptionExpiresAt: json.data.subscriptionExpiresAt,
          reference: json.data.reference || '',
          receiptToken: json.data.receiptToken,
        };
        setVerifiedReceipt(receipt);
        setPaidConfirmed(true);
        setManualTokenStatus('Token terverifikasi LUNAS (00). Mengaktifkan akses dokumen...');
        if (!paidHandledRef.current) {
          paidHandledRef.current = true;
          window.setTimeout(() => {
            onSuccessRef.current(receipt);
          }, 400);
        }
      } else {
        setManualTokenStatus(
          json.data.statusMessage ||
            `Status saat ini: ${json.data.status}. Selesaikan pembayaran QRIS pada Langkah 3.`
        );
      }
    } catch (err) {
      setManualTokenStatus(
        err instanceof Error ? err.message : 'Gagal menghubungi server validasi token.'
      );
    } finally {
      setValidatingToken(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qris-payment-title"
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-[#0B192C]/75 backdrop-blur-[2px] p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl max-h-[92vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden my-auto">
        {/* Sticky Top Header with "← Kembali" */}
        <div className="sticky top-0 z-10 px-5 py-3.5 bg-[#0B192C] text-white flex items-center justify-between gap-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali</span>
            </button>
            <div className="min-w-0">
              <h2 id="qris-payment-title" className="text-sm font-bold leading-snug truncate">
                Aktivasi Cetak &amp; Unduh Resmi (Mulai Rp 2.000)
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {activeTierMeta.title} · Aksi: <strong>{pendingActionLabel}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal aktivasi dokumen QRIS"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable 4-Step Transaction Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Tahapan transaksi SIPADU"
          className="px-4 sm:px-5 py-2.5 bg-[#F8FAFC] border-b border-slate-200 grid grid-cols-4 gap-1.5 shrink-0"
        >
          {PAYMENT_STEPS.map((item) => {
            const Icon = item.icon;
            const isCurrent = step === item.step;
            const isCompleted = step > item.step || (paidConfirmed && item.step === 4);
            return (
              <button
                key={item.step}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => setStep(item.step)}
                className={`px-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap truncate ${
                  isCurrent
                    ? 'bg-[#0B192C] text-white'
                    : isCompleted
                      ? 'bg-emerald-50 text-[#059669] border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0B192C] hover:border-slate-300'
                }`}
              >
                <Icon
                  className={`w-3 h-3 shrink-0 ${
                    isCurrent ? 'text-[#D4AF37]' : isCompleted ? 'text-[#059669]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Active Bill Summary Banner */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#9A740F]">
                {activeTierMeta.badgeLabel} · Pembayaran QRIS Otomatis
              </p>
              <p className="text-xs font-bold text-[#0B192C] mt-0.5 truncate">
                {isSubscriptionSku(activeSku)
                  ? `${activeTierMeta.title} · ${schoolName || 'Sekolah'}`
                  : itemTitle}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">{activeTierMeta.description}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono tabular-nums text-lg font-extrabold text-[#0B192C]">
                {formatRupiah(activeTierMeta.amount)}
              </span>
            </div>
          </div>

          {/* STEP 1: Akun & Identitas Lisensi */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
                <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#059669]" />
                  <span>Langkah 1: Verifikasi Identitas Akun &amp; Satuan Pendidikan</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700 pt-1">
                  <div>
                    <span className="text-slate-500 block">Nama Pengguna:</span>
                    <strong className="text-[#0B192C]">{customerName || 'Pendidik SIPADU'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Satuan Pendidikan:</span>
                    <strong className="text-[#0B192C]">
                      {schoolName || activeContext.schoolName || 'Belum diisi'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">NPSN Terhubung:</span>
                    <strong className="font-mono text-[#0B192C]">
                      {activeContext.npsn || '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Tahun Ajaran / Semester:</span>
                    <strong className="text-[#0B192C]">
                      {activeContext.tahunAjaran || '—'} · {activeContext.semester}
                    </strong>
                  </div>
                </div>
              </div>

              {lockedSnapshotPreview && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-slate-700 space-y-1">
                  <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                    <Lock className="w-3 h-3 text-[#9A740F] shrink-0" />
                    <span>Kunci Identitas Lisensi Anti-Transfer</span>
                  </p>
                  <p className="leading-relaxed">
                    {[
                      lockedSnapshotPreview.mataPelajaran
                        ? `Mapel: ${lockedSnapshotPreview.mataPelajaran}`
                        : null,
                      lockedSnapshotPreview.namaGuru
                        ? `Guru: ${lockedSnapshotPreview.namaGuru}`
                        : null,
                      lockedSnapshotPreview.namaKepalaSekolah
                        ? `Kepala: ${lockedSnapshotPreview.namaKepalaSekolah}`
                        : null,
                      lockedSnapshotPreview.schoolName
                        ? `Sekolah/Madrasah: ${lockedSnapshotPreview.schoolName}`
                        : null,
                      lockedSnapshotPreview.npsn ? `NPSN: ${lockedSnapshotPreview.npsn}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Dokumen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors"
                >
                  <span>Lanjut ke Pilih Paket</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Pilih Paket / Eceran */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-slate-600">
                  Pilih Eceran Satuan (Mulai Rp 2.000) atau Paket Hemat Resmi
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {!isSubscriptionSku(initialSku) && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSku(initialSku);
                        setStep(3);
                      }}
                      className={`w-full rounded-lg border px-3.5 py-2.5 flex items-center justify-between text-xs text-left transition-colors ${
                        activeSku === initialSku
                          ? 'border-[#059669] bg-emerald-50/70'
                          : 'border-slate-300 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-semibold text-[#0B192C]">
                        Dokumen Satuan Eceran ({TIER_INFO[initialSku].badgeLabel})
                      </span>
                      <span className="font-mono font-bold text-[#059669]">
                        {formatRupiah(TIER_INFO[initialSku].amount)}
                      </span>
                    </button>
                  )}

                  {subscriptionChoices.map((subSku) => {
                    const meta = TIER_INFO[subSku];
                    const selected = activeSku === subSku;
                    return (
                      <button
                        key={subSku}
                        type="button"
                        onClick={() => {
                          setActiveSku(subSku);
                          setStep(3);
                        }}
                        className={`w-full rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                          selected
                            ? 'border-[#0B192C] bg-[#0B192C]/[0.06]'
                            : 'border-amber-200 bg-amber-50/40 hover:bg-amber-50'
                        }`}
                      >
                        <div className="min-w-0 text-xs space-y-0.5">
                          <p className="font-bold text-[#0B192C] flex items-center gap-1.5">
                            {subSku === 'SCHOOL_ALL_IN_ONE' ? (
                              <Crown className="w-3.5 h-3.5 text-[#9A740F] shrink-0" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-[#9A740F] shrink-0" />
                            )}
                            <span className="truncate">{meta.title}</span>
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2">
                            {meta.description}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-extrabold text-[#0B192C] whitespace-nowrap shrink-0">
                          {meta.shortPrice}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Langkah Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                >
                  <span>Lanjut ke Pembayaran QRIS</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Pembayaran Tunggal QRIS Dinamis BRImerchant */}
          {step === 3 && (
            <div className="space-y-4">
              {errorText && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-2.5">
                  <p className="font-medium leading-relaxed">
                    Sedang memuat QRIS pembayaran, silakan klik Coba Ulang atau hubungi Admin via
                    WhatsApp.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void triggerCreateOrder(activeSku)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Coba Ulang</span>
                    </button>
                    <a
                      href={getWhatsAppSupportPath(
                        `Halo Admin SIPADU, mohon bantuan pembayaran QRIS untuk paket ${activeTierMeta.title} (${itemTitle}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>Hubungi Admin via WhatsApp</span>
                    </a>
                  </div>
                </div>
              )}

              {loadingOrder && (
                <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#059669]" />
                  <p className="text-xs font-medium text-slate-600">
                    Menyiapkan QRIS Dinamis BRImerchant {formatRupiah(activeTierMeta.amount)}...
                  </p>
                </div>
              )}

              {!loadingOrder && order && (
                <>
                  {paidConfirmed && verifiedReceipt ? (
                    <div className="py-6 px-4 flex flex-col items-center justify-center gap-4 text-center bg-emerald-50 border-2 border-emerald-300 rounded-xl">
                      <CheckCircle2 className="w-12 h-12 text-[#059669]" />
                      <div className="space-y-1">
                        <span className="inline-block px-3 py-1 rounded-md bg-emerald-600 text-white font-mono text-[11px] font-extrabold tracking-wider">
                          STATUS: LUNAS (PAID)
                        </span>
                        <p className="text-base font-extrabold text-emerald-950 pt-1">
                          Pembayaran Berhasil! ({formatRupiah(order.amount)})
                        </p>
                        <p className="text-xs text-emerald-900">
                          Persetujuan Admin terverifikasi otomatis. Akses dokumen Anda kini sudah aktif.
                        </p>
                      </div>
                      {order.reference && order.reference.startsWith('SIPADU-') && (
                        <div className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-center">
                          <p className="text-[10px] font-semibold text-slate-500 uppercase">
                            Kode Token Aktif Anda
                          </p>
                          <p className="font-mono text-xs font-extrabold text-[#0B192C] break-all mt-0.5">
                            {order.reference}
                          </p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onSuccessRef.current(verifiedReceipt)}
                        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-xl shadow-sm transition-colors"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download Dokumen ({pendingActionLabel})</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center space-y-3">
                      <div className="w-full rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col items-center">
                        <div className="flex items-center justify-between w-full mb-2 text-[11px] font-semibold text-[#0B192C]">
                          <span className="uppercase tracking-wider">
                            {order.merchantLabel || 'QRIS DINAMIS BRIMERCHANT'}
                          </span>
                          <span className="font-mono text-[#059669]">NOMINAL TERKUNCI</span>
                        </div>

                        {qrDataUrl && (
                          <div className="p-2.5 bg-white rounded-lg border border-emerald-300 shadow-xs">
                            <img
                              src={qrDataUrl}
                              alt={`Kode QRIS Dinamis Pembayaran ${formatRupiah(order.amount)} SIPADU`}
                              className="w-44 h-44 object-contain"
                            />
                          </div>
                        )}

                        <div className="w-full mt-3 rounded-lg bg-white border border-emerald-200 px-3 py-2 text-xs space-y-1 font-mono">
                          <div className="flex justify-between text-slate-600">
                            <span>Harga Paket:</span>
                            <span>{formatRupiah(order.hargaDasar)}</span>
                          </div>
                          {order.kodeUnik > 0 && (
                            <div className="flex justify-between text-slate-600">
                              <span>Kode Unik 3 Digit:</span>
                              <span>+{order.kodeUnik}</span>
                            </div>
                          )}
                          <div className="flex justify-between font-extrabold text-[#059669] pt-1 border-t border-slate-100">
                            <span>BAYAR TEPAT:</span>
                            <span>{formatRupiah(order.amount)}</span>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-700 text-center mt-2.5 space-y-1.5 leading-relaxed">
                          <p className="font-semibold text-[#0B192C]">
                            Nominal {formatRupiah(order.amount)} sudah terisi otomatis saat Anda
                            scan QRIS ini — cukup scan dan konfirmasi PIN tanpa perlu mengetik
                            angka.
                          </p>
                          <p>
                            Pindai dengan <strong>BRImerchant, BRImo, BCA, Mandiri, DANA, GoPay, OVO, atau ShopeePay</strong>{' '}
                            dan bayar TEPAT <strong>{formatRupiah(order.amount)}</strong> lalu klik{' '}
                            <strong>Saya Sudah Transfer</strong>.
                          </p>
                        </div>
                        <p className="font-mono text-[10px] text-slate-500 mt-1.5 break-all text-center">
                          ID Transaksi: {order.merchantOrderId}
                        </p>
                      </div>

                      {order.status === 'MENUNGGU_KONFIRMASI' ? (
                        <div className="w-full rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0B192C]">
                              <Loader2
                                className={`w-3.5 h-3.5 text-[#059669] shrink-0 ${
                                  pollingActive ? 'animate-spin' : ''
                                }`}
                              />
                              <span>Status: MENUNGGU KONFIRMASI ADMIN</span>
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#059669]">
                              {formatRupiah(order.amount)}
                            </span>
                          </div>
                          <p className="text-[11px] text-emerald-950 leading-relaxed">
                            Klik tombol di bawah untuk mengirim pesan konfirmasi ke WhatsApp Admin.
                            Admin cukup 1-klik tautan di WhatsApp agar halaman ini otomatis terbuka.
                          </p>
                          <a
                            href={buildWaConfirmHref(order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => void syncBuyerContactToServer(order, buyerName, buyerWhatsapp, true)}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                          >
                            <MessageCircle className="w-4 h-4 shrink-0" />
                            <span>Konfirmasi ke WhatsApp Admin</span>
                          </a>
                          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-emerald-900">
                            <span>Memeriksa status LUNAS otomatis setiap 5 detik...</span>
                            <button
                              type="button"
                              disabled={pollingActive}
                              onClick={() => void pollBriStatus(order)}
                              className="inline-flex items-center gap-1 font-bold text-[#0B192C] hover:underline shrink-0"
                            >
                              <RefreshCw className={`w-3 h-3 ${pollingActive ? 'animate-spin' : ''}`} />
                              <span>Cek Status</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Nama Pembeli
                              </label>
                              <input
                                type="text"
                                value={buyerName}
                                onChange={(e) => setBuyerName(e.target.value)}
                                placeholder="Nama lengkap Anda"
                                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B192C]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Email / No. WhatsApp Pembeli
                              </label>
                              <input
                                type="text"
                                value={buyerWhatsapp}
                                onChange={(e) => setBuyerWhatsapp(e.target.value)}
                                placeholder="08xxxxxxxxxx atau email@sekolah.sch.id"
                                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B192C]"
                              />
                            </div>
                          </div>

                          {confirmTransferError && (
                            <p className="text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                              {confirmTransferError}
                            </p>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <a
                              href={buildWaConfirmHref(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => void syncBuyerContactToServer(order, buyerName, buyerWhatsapp, true)}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Konfirmasi ke WhatsApp Admin</span>
                            </a>

                            <button
                              type="button"
                              disabled={confirmingTransfer}
                              onClick={() => void handleConfirmBuyerTransfer()}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#162D4D] rounded-lg transition-colors disabled:opacity-60"
                            >
                              {confirmingTransfer ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                              )}
                              <span>
                                {confirmingTransfer ? 'Mencatat...' : 'Saya Sudah Transfer'}
                              </span>
                            </button>
                          </div>
                          {order.merchantOrderId.startsWith('BRI-') && (
                            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
                              <span className="inline-flex items-center gap-1.5">
                                <Loader2
                                  className={`w-3 h-3 text-[#059669] shrink-0 ${
                                    pollingActive ? 'animate-spin' : ''
                                  }`}
                                />
                                <span>Otomatis cek status LUNAS setiap 5 detik</span>
                              </span>
                              <button
                                type="button"
                                disabled={pollingActive}
                                onClick={() => void pollBriStatus(order)}
                                className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:underline shrink-0"
                              >
                                <RefreshCw className={`w-3 h-3 ${pollingActive ? 'animate-spin' : ''}`} />
                                <span>Cek Sekarang</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Langkah Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B192C] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#9A740F]" />
                  <span>Cek Validasi Token</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Validasi Token */}
          {step === 4 && (
            <div className="space-y-4">
              {verifiedReceipt ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3 text-xs text-emerald-950">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                    <span>Status: LUNAS · Token Tervalidasi &amp; Lisensi Aktif</span>
                  </div>
                  <p>
                    Order <strong>{verifiedReceipt.merchantOrderId}</strong> telah tervalidasi lunas (
                    {formatRupiah(verifiedReceipt.amount)}).
                  </p>
                  <p className="font-mono text-[10px] break-all bg-white/80 p-2 rounded border border-emerald-200">
                    Token: {verifiedReceipt.reference || verifiedReceipt.receiptToken}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSuccessRef.current(verifiedReceipt)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Download Dokumen ({pendingActionLabel})</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3 text-xs">
                  <p className="font-bold text-[#0B192C]">
                    Langkah 4: Validasi Token / Konfirmasi Pembayaran Server
                  </p>
                  <p className="text-slate-600">
                    Jika Anda sudah menyelesaikan pembayaran QRIS atau menerima token sekali pakai
                    dari Admin (<strong className="font-mono">SIPADU-XXXXXX</strong>), masukkan
                    di bawah ini untuk mengaktifkan akses dokumen.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualOrderInput}
                      onChange={(e) => setManualOrderInput(e.target.value)}
                      placeholder="Nomor Pesanan atau Token SIPADU-XXXXXX"
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs bg-white focus:outline-none focus:border-[#0B192C]"
                    />
                    <button
                      type="button"
                      disabled={validatingToken}
                      onClick={() => void handleManualTokenCheck()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {validatingToken ? 'Memeriksa...' : 'Validasi Token'}
                    </button>
                  </div>
                  {manualTokenStatus && (
                    <p className="text-[11px] font-medium text-[#0B192C] bg-white border border-slate-200 rounded-lg px-3 py-2">
                      {manualTokenStatus}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Langkah Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-[#0B192C] hover:underline"
                >
                  Ubah Pilihan Paket →
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span>Verifikasi Server Real-Time · Tanpa Bypass Manual</span>
            </span>
            <div className="flex items-center gap-2">
              <a
                href={getWhatsAppSupportPath(
                  `Halo Admin SIPADU, saya butuh bantuan pembayaran pesanan ${order?.merchantOrderId || itemTitle}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#059669] hover:bg-emerald-50 rounded-md transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Hubungi WhatsApp Admin</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
