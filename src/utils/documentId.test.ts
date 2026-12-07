import assert from 'node:assert/strict';
import test from 'node:test';
import type { CompletePerangkatAjar } from '../types/perangkatAjar.ts';
import { SAMPLE_TEACHER_INPUT } from './curriculum.ts';
import { computeActiveDocumentId, generateUniqueDocInstanceId } from './documentId.ts';

function makeMockPackage(id: string, createdAt: string, overrides = {}): CompletePerangkatAjar {
  return {
    id,
    createdAt,
    input: { ...SAMPLE_TEACHER_INPUT, ...overrides },
    stage1: {} as CompletePerangkatAjar['stage1'],
    stage2: {} as CompletePerangkatAjar['stage2'],
    stage3: {} as CompletePerangkatAjar['stage3'],
  };
}

test('computeActiveDocumentId konsisten untuk dokumen sama dan berubah saat regenerate atau ganti mapel/fase/kelas', () => {
  const pkg1 = makeMockPackage('INTRA-100-AAA', '2026-01-01T00:00:00.000Z');
  const id1 = computeActiveDocumentId({
    activeMode: 'intrakurikuler',
    activePackage: pkg1,
    activeKokurikuler: null,
    activeEkstra: null,
  });
  assert.ok(id1 && id1.startsWith('DOC-INTRA-'));

  // Same package stays identical (e.g. switching tabs 1..13 or reloading exact history)
  const id1Reloaded = computeActiveDocumentId({
    activeMode: 'intrakurikuler',
    activePackage: makeMockPackage('INTRA-100-AAA', '2026-01-01T00:00:00.000Z'),
    activeKokurikuler: null,
    activeEkstra: null,
  });
  assert.equal(id1Reloaded, id1);

  // Changing mataPelajaran produces a different documentId (re-locks Print/Download)
  const idDifferentMapel = computeActiveDocumentId({
    activeMode: 'intrakurikuler',
    activePackage: makeMockPackage('INTRA-100-AAA', '2026-01-01T00:00:00.000Z', {
      mataPelajaran: 'Matematika',
    }),
    activeKokurikuler: null,
    activeEkstra: null,
  });
  assert.notEqual(idDifferentMapel, id1);

  // Changing fase or kelas produces a different documentId
  const idDifferentKelas = computeActiveDocumentId({
    activeMode: 'intrakurikuler',
    activePackage: makeMockPackage('INTRA-100-AAA', '2026-01-01T00:00:00.000Z', {
      kelas: 'Kelas V',
    }),
    activeKokurikuler: null,
    activeEkstra: null,
  });
  assert.notEqual(idDifferentKelas, id1);

  // Regenerating produces a brand new instance ID -> different documentId
  const uniqueA = generateUniqueDocInstanceId('INTRA');
  const uniqueB = generateUniqueDocInstanceId('INTRA');
  assert.notEqual(uniqueA, uniqueB);

  const idRegenerated = computeActiveDocumentId({
    activeMode: 'intrakurikuler',
    activePackage: makeMockPackage(uniqueB, '2026-01-01T00:01:00.000Z'),
    activeKokurikuler: null,
    activeEkstra: null,
  });
  assert.notEqual(idRegenerated, id1);
});
