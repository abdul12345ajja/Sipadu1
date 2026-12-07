export type SkdCategory = 'TWK' | 'TIU' | 'TKP';

export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type FiguralShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'star'
  | 'cross'
  | 'arrow'
  | 'dot'
  | 'line';

export interface FiguralGlyph {
  shape: FiguralShapeKind;
  fill?: 'solid' | 'outline' | 'striped';
  rotation?: number;
  scale?: number;
  cx?: number;
  cy?: number;
  color?: string;
}

export interface FiguralPanel {
  label?: string;
  glyphs: FiguralGlyph[];
  borderDashed?: boolean;
  isTargetSlot?: boolean;
}

export interface FiguralSpec {
  mode: 'sequence' | 'analogy' | 'matrix3x3' | 'odd_one_out';
  caption: string;
  panels: FiguralPanel[];
  optionPanels?: Record<OptionLetter, FiguralGlyph[]>;
}

export interface CpnsOption {
  key: OptionLetter;
  text: string;
  /** For TWK/TIU: 5 for correct, 0 for incorrect. For TKP: 1–5 per BKN rubric. */
  score: number;
}

export interface CpnsQuestion {
  id: string;
  category: SkdCategory;
  topic: string;
  question: string;
  figural?: FiguralSpec;
  options: CpnsOption[];
  bestOption: OptionLetter;
  explanation: string;
}

export interface SkdPassingMeta {
  label: string;
  passingGrade: number;
  maxScore: number;
  itemCountFull: number;
}

export const SKD_PASSING_GRADES: Record<SkdCategory, SkdPassingMeta> = {
  TWK: {
    label: 'Tes Wawasan Kebangsaan (TWK)',
    passingGrade: 65,
    maxScore: 150,
    itemCountFull: 30,
  },
  TIU: {
    label: 'Tes Intelegensia Umum (TIU)',
    passingGrade: 80,
    maxScore: 175,
    itemCountFull: 35,
  },
  TKP: {
    label: 'Tes Karakteristik Pribadi (TKP)',
    passingGrade: 166,
    maxScore: 225,
    itemCountFull: 45,
  },
};

export const CPNS_TOTAL_MAX_SCORE = 550;
export const CPNS_EXAM_DURATION_SECONDS = 100 * 60; // 100 minutes = 01:40:00
