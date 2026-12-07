import type {
  CpnsOption,
  CpnsQuestion,
  OptionLetter,
  SkdCategory,
} from '../data/cpns/types.ts';
import { SKD_PASSING_GRADES } from '../data/cpns/types.ts';

export const OPTION_LETTERS: readonly OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];

/**
 * Unbiased Fisher-Yates shuffle returning a new array without mutating input.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  randomFn: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Builds the 110-question CAT BKN session sequence:
 * - Positions 1–30: TWK (shuffled within TWK)
 * - Positions 31–65: TIU (shuffled within TIU)
 * - Positions 66–110: TKP (shuffled within TKP)
 * Also assigns a Fisher-Yates shuffled mapping of original option letters A–E per question.
 */
export function buildShuffledExamPlan(
  questions: readonly CpnsQuestion[],
  randomFn: () => number = Math.random
): {
  orderedQuestionIds: string[];
  optionOrders: Record<string, OptionLetter[]>;
} {
  const twk = fisherYatesShuffle(
    questions.filter((q) => q.category === 'TWK'),
    randomFn
  );
  const tiu = fisherYatesShuffle(
    questions.filter((q) => q.category === 'TIU'),
    randomFn
  );
  const tkp = fisherYatesShuffle(
    questions.filter((q) => q.category === 'TKP'),
    randomFn
  );

  const ordered = [...twk, ...tiu, ...tkp];
  const optionOrders: Record<string, OptionLetter[]> = {};
  for (const q of ordered) {
    optionOrders[q.id] = fisherYatesShuffle(OPTION_LETTERS, randomFn);
  }

  return {
    orderedQuestionIds: ordered.map((q) => q.id),
    optionOrders,
  };
}

export interface DisplayedOption {
  displayKey: OptionLetter;
  originalKey: OptionLetter;
  text: string;
  score: number;
}

/**
 * Maps a question's options into the shuffled display letters A–E while keeping
 * originalKey & score integrity intact.
 */
export function applyOptionOrder(
  question: CpnsQuestion,
  order: readonly OptionLetter[] | undefined
): DisplayedOption[] {
  const effectiveOrder =
    Array.isArray(order) && order.length === 5 ? order : OPTION_LETTERS;

  return effectiveOrder.map((origKey, idx) => {
    const opt: CpnsOption =
      question.options.find((o) => o.key === origKey) ?? question.options[idx];
    return {
      displayKey: OPTION_LETTERS[idx],
      originalKey: opt.key,
      text: opt.text,
      score: opt.score,
    };
  });
}

export interface CategoryScoreResult {
  category: SkdCategory;
  label: string;
  questionCount: number;
  answeredCount: number;
  rawScore: number;
  maxPossible: number;
  passingGrade: number;
  passed: boolean;
}

export interface SkdExamScoreSummary {
  categories: CategoryScoreResult[];
  totalScore: number;
  maxTotalScore: number;
  passedAll: boolean;
}

/**
 * Evaluates raw answers (keyed by question.id -> originalKey 'A'..'E') against
 * official BKN PermenPANRB No. 6 Tahun 2024 passing grades (TWK >= 65, TIU >= 80, TKP >= 166).
 */
export function evaluateSkdAnswers(
  questions: readonly CpnsQuestion[],
  answersByOriginalKey: Record<string, OptionLetter | undefined>
): SkdExamScoreSummary {
  const cats: SkdCategory[] = ['TWK', 'TIU', 'TKP'];

  const categories: CategoryScoreResult[] = cats.map((cat) => {
    const catQs = questions.filter((q) => q.category === cat);
    let rawScore = 0;
    let answeredCount = 0;

    for (const q of catQs) {
      const picked = answersByOriginalKey[q.id];
      if (picked) {
        answeredCount += 1;
        const opt = q.options.find((o) => o.key === picked);
        rawScore += opt?.score ?? 0;
      }
    }

    const meta = SKD_PASSING_GRADES[cat];
    const maxPossible = catQs.length * 5;
    const passed = rawScore >= meta.passingGrade;

    return {
      category: cat,
      label: meta.label,
      questionCount: catQs.length,
      answeredCount,
      rawScore,
      maxPossible,
      passingGrade: meta.passingGrade,
      passed,
    };
  });

  const totalScore = categories.reduce((sum, c) => sum + c.rawScore, 0);
  const maxTotalScore = categories.reduce((sum, c) => sum + c.maxPossible, 0);
  const passedAll = categories.every((c) => c.passed);

  return {
    categories,
    totalScore,
    maxTotalScore,
    passedAll,
  };
}
