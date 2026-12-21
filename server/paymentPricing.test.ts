import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkReceiptPaymentStatus,
  getPaymentTokenSecret,
  issueReceiptToken,
  SKU_PRICING,
  SUBSCRIPTION_DURATION_MS,
  verifyReceiptToken,
} from './paymentPricing.ts';

test('Daftar tarif resmi 7 Tier eceran & 4 Paket Lisensi SIPADU serta anti-replay lintas dokumen', () => {
  assert.equal(SKU_PRICING.TIER_2K.amount, 2000);
  assert.equal(SKU_PRICING.TIER_3K.amount, 3000);
  assert.equal(SKU_PRICING.TIER_4K.amount, 4000);
  assert.equal(SKU_PRICING.TIER_8K.amount, 8000);
  assert.equal(SKU_PRICING.TIER_15K.amount, 15000);
  assert.equal(SKU_PRICING.TIER_35K.amount, 35000);
  assert.equal(SKU_PRICING.TIER_100K.amount, 100000);
  assert.equal(SKU_PRICING.BUNDLE_MAPEL_TEACHER.amount, 60000);
  assert.equal(SKU_PRICING.TEACHER_YEARLY.amount, 150000);
  assert.equal(SKU_PRICING.BUNDLE_KEPSEK.amount, 170000);
  assert.equal(SKU_PRICING.SCHOOL_ALL_IN_ONE.amount, 2000000);

  const env = { AUTH_SESSION_SECRET: 'test-sipadu-hmac-key-2026' } as NodeJS.ProcessEnv;
  const secret = getPaymentTokenSecret(env);
  const orderId = 'BRI-1740000000-ABCD';
  const tokenDocA = issueReceiptToken(
    {
      merchantOrderId: orderId,
      sku: 'TIER_3K',
      documentId: 'DOC-PROTA-A',
      unlockedDocumentIds: ['DOC-PROTA-A'],
      amount: 3421,
      reference: orderId,
      paidAt: new Date().toISOString(),
    },
    secret
  );

  const validForDocA = verifyReceiptToken(tokenDocA, orderId, 'DOC-PROTA-A', env);
  assert.equal(validForDocA.valid, true);
  assert.equal(validForDocA.sku, 'TIER_3K');
  assert.equal(validForDocA.amount, 3421);

  const replayForDocB = verifyReceiptToken(tokenDocA, orderId, 'DOC-PROTA-B', env);
  assert.equal(replayForDocB.valid, false);
});

test('Paket Guru 1 Mapel & paket tahunan menyimpan lockedFieldsSnapshot dan masa berlaku 365 hari', () => {
  const env = { AUTH_SESSION_SECRET: 'test-sipadu-hmac-key-2026' } as NodeJS.ProcessEnv;
  const secret = getPaymentTokenSecret(env);
  const now = Date.now();
  const futureExp = new Date(now + SUBSCRIPTION_DURATION_MS).toISOString();

  const token = issueReceiptToken(
    {
      merchantOrderId: 'BRI-1740000100-XY12',
      sku: 'BUNDLE_KEPSEK',
      documentId: 'SUB-BUNDLE_KEPSEK-NPSN1234',
      unlockedDocumentIds: ['SUB-BUNDLE_KEPSEK-NPSN1234'],
      schoolKey: 'NPSN1234',
      lockedFieldsSnapshot: {
        schoolName: 'SD NEGERI NUSANTARA',
        npsn: '1020XXXX',
        namaKepalaSekolah: 'Nama Kepala Sekolah',
      },
      amount: 170512,
      reference: 'BRI-1740000100-XY12',
      paidAt: new Date(now).toISOString(),
      subscriptionExpiresAt: futureExp,
    },
    secret
  );

  const status = checkReceiptPaymentStatus(
    {
      merchantOrderId: 'BRI-1740000100-XY12',
      documentId: 'SUB-BUNDLE_KEPSEK-NPSN1234',
      receiptToken: token,
    },
    env
  );
  assert.equal(status.status, 'PAID');
  assert.equal(status.statusCode, '00');
  assert.equal(status.lockedFieldsSnapshot?.npsn, '1020XXXX');

  const expiredToken = issueReceiptToken(
    {
      merchantOrderId: 'BRI-1740000200-OLD1',
      sku: 'TEACHER_YEARLY',
      documentId: 'SUB-TEACHER_YEARLY-NPSN1234',
      unlockedDocumentIds: ['SUB-TEACHER_YEARLY-NPSN1234'],
      amount: 150250,
      reference: 'BRI-1740000200-OLD1',
      paidAt: new Date(now - SUBSCRIPTION_DURATION_MS - 10_000).toISOString(),
      subscriptionExpiresAt: new Date(now - 5_000).toISOString(),
    },
    secret
  );
  const expiredStatus = checkReceiptPaymentStatus(
    {
      merchantOrderId: 'BRI-1740000200-OLD1',
      documentId: 'SUB-TEACHER_YEARLY-NPSN1234',
      receiptToken: expiredToken,
    },
    env
  );
  assert.equal(expiredStatus.status, 'EXPIRED');
  assert.equal(expiredStatus.statusCode, '02');
});
