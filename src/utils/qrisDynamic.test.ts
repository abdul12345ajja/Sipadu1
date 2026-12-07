import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCrc16Ccitt,
  convertStaticQrisToDynamic,
  parseRupiahFromBriNotification,
  validateStaticQrisString,
  verifyQrisCrc16,
} from './qrisDynamic.ts';

function buildValidStaticQris(): string {
  const payloadNoCrc =
    '00020101021126290011ID.CO.BRI.WWW0108936000025204829953033605802ID5912SIPADU STORE6015SERDANG BEDAGAI6304';
  return `${payloadNoCrc}${computeCrc16Ccitt(payloadNoCrc)}`;
}

test('computeCrc16Ccitt sesuai standar CRC16-CCITT-FALSE (poly 0x1021, init 0xFFFF)', () => {
  // Vektor uji resmi standar CRC-16/CCITT-FALSE untuk "123456789" adalah 0x29B1
  assert.equal(computeCrc16Ccitt('123456789'), '29B1');

  const sampleStatic = buildValidStaticQris();
  assert.equal(verifyQrisCrc16(sampleStatic), true);
  assert.equal(verifyQrisCrc16(`${sampleStatic.slice(0, -1)}0`), false);
});

test('convertStaticQrisToDynamic mengubah 010211->010212, menyisipkan Tag 54 sebelum 5802ID, dan menghitung CRC16 baru', () => {
  const rawStatic = buildValidStaticQris();
  const validation = validateStaticQrisString(rawStatic);
  assert.equal(validation.valid, true);
  assert.equal(validation.merchantName, 'SIPADU STORE');

  const dynamic4017 = convertStaticQrisToDynamic(rawStatic, 4017);
  assert.ok(dynamic4017.startsWith('000201010212'));
  assert.ok(!dynamic4017.includes('010211'));
  assert.ok(dynamic4017.includes('540440175802ID'));
  assert.equal(verifyQrisCrc16(dynamic4017), true);
  assert.notEqual(dynamic4017.slice(-4), rawStatic.slice(-4));

  const dynamic15247 = convertStaticQrisToDynamic(rawStatic, 15247);
  assert.ok(dynamic15247.includes('5405152475802ID'));
  assert.equal(verifyQrisCrc16(dynamic15247), true);
});

test('convertStaticQrisToDynamic mengganti Tag 54 lama jika string sumber sudah memiliki nominal', () => {
  const staticWithOldAmount = convertStaticQrisToDynamic(buildValidStaticQris(), 9999);
  const updatedDynamic = convertStaticQrisToDynamic(staticWithOldAmount, 4123);
  assert.ok(updatedDynamic.includes('540441235802ID'));
  assert.ok(!updatedDynamic.includes('54049999'));
  assert.equal(verifyQrisCrc16(updatedDynamic), true);
});

test('convertStaticQrisToDynamic membersihkan spasi, kutipan, dan baris baru berlebih pada QRIS_STATIS_BRI', () => {
  const cleanStatic = buildValidStaticQris();
  const dirtyEnvInput = `  "${cleanStatic.slice(0, 32)}\n${cleanStatic.slice(32, 64)}\r\n\t${cleanStatic.slice(64)}"  \n`;
  const validation = validateStaticQrisString(dirtyEnvInput);
  assert.equal(validation.valid, true);
  assert.equal(validation.merchantName, 'SIPADU STORE');

  const dynamic = convertStaticQrisToDynamic(dirtyEnvInput, 4055);
  assert.ok(dynamic.includes('540440555802ID'));
  assert.equal(verifyQrisCrc16(dynamic), true);
});

test('parseRupiahFromBriNotification membaca variasi format nominal notifikasi BRImerchant', () => {
  assert.equal(parseRupiahFromBriNotification('QRIS Masuk Rp 4.017 dari DANA'), 4017);
  assert.equal(parseRupiahFromBriNotification('Pembayaran diterima Rp4.017,00 berhasil'), 4017);
  assert.equal(parseRupiahFromBriNotification('BRImerchant: Transaksi QRIS Rp 15.247 sukses'), 15247);
  assert.equal(parseRupiahFromBriNotification('Nominal IDR 100,321.00 telah masuk'), 100321);
  assert.equal(parseRupiahFromBriNotification('Notifikasi tanpa angka rupiah'), null);
});
