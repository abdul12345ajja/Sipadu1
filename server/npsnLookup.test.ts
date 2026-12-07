import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isValidNpsn,
  lookupSchoolByNpsn,
  mapBentukToJenjang,
  normalizeNpsnInput,
  parseReferensiKemendikbudHtml,
} from './npsnLookup.ts';

test('normalizeNpsnInput and isValidNpsn strictly enforce 8-digit numbers', () => {
  assert.equal(normalizeNpsnInput(' 2021-9845 '), '20219845');
  assert.equal(isValidNpsn('20219845'), true);
  assert.equal(isValidNpsn('1234567'), false);
  assert.equal(isValidNpsn('2021984A'), false);
});

test('mapBentukToJenjang maps SD/MI/SMP/MTs/SMA/MA/SMK/PAUD accurately', () => {
  assert.equal(mapBentukToJenjang('MTs', 'MTs Negeri 1 Bandung'), 'MTs');
  assert.equal(mapBentukToJenjang('MI', 'MIN 2 Malang'), 'MI');
  assert.equal(mapBentukToJenjang('MA', 'MAN 1 Jakarta'), 'MA');
  assert.equal(mapBentukToJenjang('SMK', 'SMKN 1 Surabaya'), 'SMK');
  assert.equal(mapBentukToJenjang('SMP', 'SMPN 5 Yogyakarta'), 'SMP');
  assert.equal(mapBentukToJenjang('SD', 'SDN 01 Menteng'), 'SD');
  assert.equal(mapBentukToJenjang('TK', 'TK Pertiwi'), 'PAUD');
});

test('parseReferensiKemendikbudHtml parses official Kemendikdasmen table safely', () => {
  const sampleHtml = `
    <table>
      <tr><td>Nama</td><td>:</td><td>SMP Negeri 2 Bandung</td></tr>
      <tr><td>NPSN</td><td>:</td><td>20219312</td></tr>
      <tr><td>Alamat</td><td>:</td><td>Jl. Sumatera No. 42</td></tr>
      <tr><td>Desa/Kelurahan</td><td>:</td><td>Merdeka</td></tr>
      <tr><td>Kecamatan</td><td>:</td><td>Kec. Sumur Bandung</td></tr>
      <tr><td>Kab.-Kota</td><td>:</td><td>Kota Bandung</td></tr>
      <tr><td>Propinsi</td><td>:</td><td>Jawa Barat</td></tr>
      <tr><td>Bentuk Pendidikan</td><td>:</td><td>SMP</td></tr>
      <tr><td>Status Sekolah</td><td>:</td><td>NEGERI</td></tr>
    </table>
  `;

  const parsed = parseReferensiKemendikbudHtml(sampleHtml, '20219312');
  assert.ok(parsed);
  assert.equal(parsed.found, true);
  assert.equal(parsed.namaSekolah, 'SMP Negeri 2 Bandung');
  assert.equal(parsed.jenjang, 'SMP');
  assert.equal(parsed.alamatSekolah, 'Jl. Sumatera No. 42');
  assert.equal(parsed.desaKelurahan, 'Merdeka');
  assert.equal(parsed.kecamatan, 'Kec. Sumur Bandung');
  assert.equal(parsed.kotaKabupaten, 'Kota Bandung');
  assert.equal(parsed.provinsi, 'Jawa Barat');
});

test('lookupSchoolByNpsn rejects invalid NPSN with HTTP 400 FriendlyApiError', async () => {
  await assert.rejects(
    () => lookupSchoolByNpsn('1234'),
    (err: unknown) =>
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      (err as { status: number }).status === 400
  );
});
