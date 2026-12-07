import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHOR_NAME_B64,
  decodeAuthorIdentity,
  detectBrowserSummary,
  generateUsersCsv,
  isAuthorizedDomain,
  isDevToolsShortcut,
  isValidGaMeasurementId,
  isValidWebhookUrl,
  PRINT_DOCX_WATERMARK,
  validateGatekeeperInput,
} from './security';

test('Base64 copyright decodes to exact author identity', () => {
  const decoded = decodeAuthorIdentity(AUTHOR_NAME_B64);
  assert.equal(decoded, 'Abdul Patah Haris, S.Pd.I.');
  assert.ok(PRINT_DOCX_WATERMARK.includes('Abdul Patah Haris, S.Pd.I.'));
});

test('isAuthorizedDomain allows official dev/AI Studio/Cloud Run domains and blocks clones', () => {
  assert.equal(isAuthorizedDomain('localhost'), true);
  assert.equal(isAuthorizedDomain('127.0.0.1'), true);
  assert.equal(isAuthorizedDomain('aistudio.google.com'), true);
  assert.equal(isAuthorizedDomain('preview.aistudio.google.com'), true);
  assert.equal(isAuthorizedDomain('usercontent.goog'), true);
  assert.equal(isAuthorizedDomain('rersixpbuot7ovatudikaw.scf.usercontent.goog'), true);
  assert.equal(
    isAuthorizedDomain('ais-dev-rersixpbuot7ovatudikaw-959048603019.asia-northeast1.run.app'),
    true
  );
  assert.equal(isAuthorizedDomain('sipadu-app.vercel.app'), true);
  assert.equal(isAuthorizedDomain('sipadu-git-main-team.vercel.app'), true);
  assert.equal(isAuthorizedDomain('sipadu.my.id'), true);
  assert.equal(isAuthorizedDomain('www.sipadu.my.id'), true);
  assert.equal(isAuthorizedDomain('fake-sipadu.my.id'), false);
  assert.equal(isAuthorizedDomain('fake-aistudio.google.com'), false);
  assert.equal(isAuthorizedDomain('fake-usercontent.goog'), false);
  assert.equal(isAuthorizedDomain('unauthorized-clone-site.example'), false);
  assert.equal(isAuthorizedDomain(''), false);
});

test('isValidWebhookUrl accepts HTTPS Apps Script and blocks SSRF internal targets', () => {
  assert.equal(
    isValidWebhookUrl('https://script.google.com/macros/s/AKfycbx123/exec').valid,
    true
  );
  assert.equal(isValidWebhookUrl('').valid, true);
  assert.equal(isValidWebhookUrl('http://script.google.com/exec').valid, false);
  assert.equal(isValidWebhookUrl('https://127.0.0.1/hook').valid, false);
  assert.equal(isValidWebhookUrl('https://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(isValidWebhookUrl('https://192.168.1.50/hook').valid, false);
});

test('validateGatekeeperInput validates required user fields', () => {
  const invalid = validateGatekeeperInput({
    namaLengkap: 'Ab',
    asalSekolah: '',
    kontak: '123',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.namaLengkap);
  assert.ok(invalid.errors.asalSekolah);
  assert.ok(invalid.errors.kontak);

  const valid = validateGatekeeperInput({
    namaLengkap: 'Budi Santoso, S.Pd.',
    asalSekolah: 'SMPN 1 Nusantara',
    kontak: '081234567890',
  });
  assert.equal(valid.valid, true);
});

test('isDevToolsShortcut detects F12, Ctrl+Shift+I/J/C, and Ctrl+U', () => {
  assert.equal(
    isDevToolsShortcut({ key: 'F12', ctrlKey: false, shiftKey: false, metaKey: false, altKey: false }),
    true
  );
  assert.equal(
    isDevToolsShortcut({ key: 'I', ctrlKey: true, shiftKey: true, metaKey: false, altKey: false }),
    true
  );
  assert.equal(
    isDevToolsShortcut({ key: 'u', ctrlKey: true, shiftKey: false, metaKey: false, altKey: false }),
    true
  );
  assert.equal(
    isDevToolsShortcut({ key: 'c', ctrlKey: true, shiftKey: false, metaKey: false, altKey: false }),
    false
  );
});

test('generateUsersCsv escapes commas and neutralizes formula injection', () => {
  const csv = generateUsersCsv([
    {
      deviceId: 'dev-1',
      namaLengkap: '=SUM(A1)',
      asalSekolah: 'SMA 1, Jakarta',
      kontak: '08123456789',
      deviceInfo: 'Google Chrome · Windows',
      firstAccessAt: '2026-12-02T07:00:00Z',
      lastAccessAt: '2026-12-02T07:10:00Z',
      documentCount: 2,
      status: 'Aman',
    },
  ]);
  assert.ok(csv.includes("'=SUM(A1)"));
  assert.ok(csv.includes('"SMA 1, Jakarta"'));
  assert.equal(detectBrowserSummary('Mozilla/5.0 Chrome/120.0 Windows NT'), 'Google Chrome · Windows');
});

test('isValidGaMeasurementId validates G-XXXXXXXXXX format cleanly', () => {
  assert.deepEqual(isValidGaMeasurementId(''), { valid: true, normalized: '' });
  assert.deepEqual(isValidGaMeasurementId(' g-abc123xyz '), {
    valid: true,
    normalized: 'G-ABC123XYZ',
  });
  assert.equal(isValidGaMeasurementId('UA-12345-1').valid, false);
  assert.equal(isValidGaMeasurementId('<script>alert(1)</script>').valid, false);
});

