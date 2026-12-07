export type {
  CpnsOption,
  CpnsQuestion,
  FiguralGlyph,
  FiguralPanel,
  FiguralShapeKind,
  FiguralSpec,
  OptionLetter,
  SkdCategory,
  SkdPassingMeta,
} from './cpns/types.ts';
export {
  CPNS_EXAM_DURATION_SECONDS,
  CPNS_TOTAL_MAX_SCORE,
  SKD_PASSING_GRADES,
} from './cpns/types.ts';
import { TIU_QUESTIONS } from './cpns/tiuQuestions.ts';
import { TKP_QUESTIONS } from './cpns/tkpQuestions.ts';
import { TWK_QUESTIONS } from './cpns/twkQuestions.ts';
import type { CpnsQuestion } from './cpns/types.ts';

export { TIU_QUESTIONS, TKP_QUESTIONS, TWK_QUESTIONS };

/**
 * Full 110-question CAT SKD CPNS 2026 modular question bank:
 * - 30 TWK (1–30)
 * - 35 TIU (31–65)
 * - 45 TKP (66–110)
 */
export const CPNS_QUESTIONS: CpnsQuestion[] = [
  ...TWK_QUESTIONS,
  ...TIU_QUESTIONS,
  ...TKP_QUESTIONS,
];
