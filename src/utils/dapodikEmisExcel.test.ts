import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { parseDapodikEmisWorkbook } from './dapodikEmisExcel.ts';

test('parseDapodikEmisWorkbook extracts Kepala Sekolah, Guru/PTK, and Siswa/PD and sanitizes formula prefixes', () => {
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ['Atribut', 'Nilai'],
      ['NPSN', '20299111'],
      ['Nama Sekolah / Madrasah', 'MTs Negeri 3 Garut'],
      ['Jenjang', 'MTs'],
      ['Alamat Lengkap', 'Jl. Merdeka No. 9'],
      ['Desa / Kelurahan', 'Tarogong'],
      ['Kecamatan', 'Kec. Tarogong Kidul'],
      ['Kabupaten / Kota', 'Kabupaten Garut'],
      ['Provinsi', 'Jawa Barat'],
      ['Nama Kepala Sekolah', '=H. Yusuf Mansur, M.Ag.'],
      ['NIP Kepala Sekolah', '19750101 200003 1 002'],
    ]),
    'Profil & Kepala Sekolah'
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ['No', 'Nama Lengkap + Gelar', 'NIP / NIK', 'Jenjang', 'Kelas / Rombel', 'Mata Pelajaran', 'Jabatan'],
      ['1', 'Dra. Hj. Maryam', '19800202 200501 2 001', 'MTs', 'Kelas 8-A', 'Akidah Akhlak', 'Wali Kelas 8-A'],
      ['2', '+Ahmad Dani, S.Pd.', '19900303 201801 1 003', 'MTs', 'Kelas 7-B', 'Matematika', 'Guru Mapel'],
    ]),
    'Data Guru (PTK)'
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ['No', 'NISN', 'Nama Siswa', 'Jenis Kelamin', 'Kelas / Rombel'],
      ['1', '0091122334', '=Alya Zahra', 'P', 'Kelas 8-A'],
      ['2', '0091122335', 'Budi Hermawan', 'L', 'Kelas 8-A'],
    ]),
    'Data Siswa (PD)'
  );

  const uint8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const result = parseDapodikEmisWorkbook(uint8, 'SMP');

  assert.equal(result.principalUpdate.npsn, '20299111');
  assert.equal(result.principalUpdate.namaSekolah, 'MTs Negeri 3 Garut');
  assert.equal(result.principalUpdate.jenjang, 'MTs');
  assert.equal(result.principalUpdate.namaKepalaSekolah, 'H. Yusuf Mansur, M.Ag.');
  assert.equal(result.principalUpdate.kotaTempatCetak, 'Kabupaten Garut');

  assert.equal(result.teachers.length, 2);
  assert.equal(result.teachers[0].mataPelajaran, 'Akidah Akhlak');
  assert.equal(result.teachers[0].fase, 'Fase D');
  assert.equal(result.teachers[1].namaGuru, 'Ahmad Dani, S.Pd.');

  assert.equal(result.students.length, 2);
  assert.equal(result.students[0].namaSiswa, 'Alya Zahra');
  assert.equal(result.students[0].jenisKelamin, 'P');
  assert.equal(result.students[0].kelasRombel, 'Kelas 8-A');
  assert.equal(result.warnings.length, 0);
});
