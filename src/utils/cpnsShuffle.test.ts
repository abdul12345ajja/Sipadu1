import assert from 'node:assert/strict';
import test from 'node:test';
import { CPNS_QUESTIONS } from '../data/cpnsQuestions.ts';
import { SKD_PASSING_GRADES, type OptionLetter } from '../data/cpns/types.ts';
import {
  applyOptionOrder,
  buildShuffledExamPlan,
  evaluateSkdAnswers,
  fisherYatesShuffle,
} from './cpnsShuffle.ts';

test('Bank soal SKD memiliki 110 soal (30 TWK, 35 TIU, 45 TKP) yang valid', () => {
  assert.equal(CPNS_QUESTIONS.length, 110);
  const twk = CPNS_QUESTIONS.filter((q) => q.category === 'TWK');
  const tiu = CPNS_QUESTIONS.filter((q) => q.category === 'TIU');
  const tkp = CPNS_QUESTIONS.filter((q) => q.category === 'TKP');
  assert.equal(twk.length, 30);
  assert.equal(tiu.length, 35);
  assert.equal(tkp.length, 45);

  const ids = new Set(CPNS_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, 110);

  for (const q of CPNS_QUESTIONS) {
    assert.equal(q.options.length, 5, `Soal ${q.id} harus memiliki 5 opsi`);
    const bestOpt = q.options.find((o) => o.key === q.bestOption);
    assert.ok(bestOpt, `Soal ${q.id} harus memiliki bestOption valid`);
    assert.equal(bestOpt.score, 5, `bestOption pada soal ${q.id} harus bernilai 5`);

    if (q.category === 'TKP') {
      const scores = q.options.map((o) => o.score).sort((a, b) => a - b);
      assert.deepEqual(scores, [1, 2, 3, 4, 5], `TKP ${q.id} harus memuat bobot 1-5`);
    }
  }
});

test('buildShuffledExamPlan menjaga urutan subtes 1-30 TWK, 31-65 TIU, 66-110 TKP dan mengacak opsi tanpa merusak bobot skor', () => {
  const plan = buildShuffledExamPlan(CPNS_QUESTIONS);
  assert.equal(plan.orderedQuestionIds.length, 110);

  const byId = new Map(CPNS_QUESTIONS.map((q) => [q.id, q]));
  const twkSlice = plan.orderedQuestionIds.slice(0, 30);
  const tiuSlice = plan.orderedQuestionIds.slice(30, 65);
  const tkpSlice = plan.orderedQuestionIds.slice(65, 110);

  assert.ok(twkSlice.every((id) => byId.get(id)?.category === 'TWK'));
  assert.ok(tiuSlice.every((id) => byId.get(id)?.category === 'TIU'));
  assert.ok(tkpSlice.every((id) => byId.get(id)?.category === 'TKP'));

  for (const q of CPNS_QUESTIONS) {
    const order = plan.optionOrders[q.id];
    assert.equal(order.length, 5);
    assert.equal(new Set(order).size, 5);
    const mapped = applyOptionOrder(q, order);
    const totalScoreBefore = q.options.reduce((s, o) => s + o.score, 0);
    const totalScoreAfter = mapped.reduce((s, o) => s + o.score, 0);
    assert.equal(totalScoreAfter, totalScoreBefore);
  }

  const base = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const shuffled = fisherYatesShuffle(base);
  assert.equal(shuffled.length, base.length);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), base);
});

test('evaluateSkdAnswers menghitung skor dan kelulusan ambang batas PermenPANRB No. 6/2024 secara presisi', () => {
  const perfectAnswers: Record<string, OptionLetter> = {};
  for (const q of CPNS_QUESTIONS) {
    perfectAnswers[q.id] = q.bestOption;
  }
  const perfectSummary = evaluateSkdAnswers(CPNS_QUESTIONS, perfectAnswers);
  assert.equal(perfectSummary.totalScore, 550);
  assert.equal(perfectSummary.maxTotalScore, 550);
  assert.equal(perfectSummary.passedAll, true);

  // Boundary failure: TWK=60 (<65), TIU=80 (>=80), TKP=166 (>=166) -> tidak lulus keseluruhan
  const boundaryAnswers: Record<string, OptionLetter> = {};
  const twkQs = CPNS_QUESTIONS.filter((q) => q.category === 'TWK');
  const tiuQs = CPNS_QUESTIONS.filter((q) => q.category === 'TIU');
  const tkpQs = CPNS_QUESTIONS.filter((q) => q.category === 'TKP');

  // 12 correct TWK * 5 = 60 (< 65)
  twkQs.slice(0, 12).forEach((q) => {
    boundaryAnswers[q.id] = q.bestOption;
  });
  // 16 correct TIU * 5 = 80 (= passing grade)
  tiuQs.slice(0, 16).forEach((q) => {
    boundaryAnswers[q.id] = q.bestOption;
  });
  // TKP: 26 * 5 (130) + 9 * 4 (36) = 166 (= passing grade)
  tkpQs.slice(0, 26).forEach((q) => {
    boundaryAnswers[q.id] = q.bestOption;
  });
  tkpQs.slice(26, 35).forEach((q) => {
    const score4 = q.options.find((o) => o.score === 4)!;
    boundaryAnswers[q.id] = score4.key;
  });

  const boundarySummary = evaluateSkdAnswers(CPNS_QUESTIONS, boundaryAnswers);
  const twkRes = boundarySummary.categories.find((c) => c.category === 'TWK')!;
  const tiuRes = boundarySummary.categories.find((c) => c.category === 'TIU')!;
  const tkpRes = boundarySummary.categories.find((c) => c.category === 'TKP')!;

  assert.equal(twkRes.rawScore, 60);
  assert.equal(twkRes.passingGrade, SKD_PASSING_GRADES.TWK.passingGrade);
  assert.equal(twkRes.passed, false);

  assert.equal(tiuRes.rawScore, 80);
  assert.equal(tiuRes.passed, true);

  assert.equal(tkpRes.rawScore, 166);
  assert.equal(tkpRes.passed, true);

  assert.equal(boundarySummary.passedAll, false);
});
