export const QUESTION_TYPES = [
  "SINGLE_ANSWER_MULTIPLE_CHOICE",
  "MULTIPLE_ANSWER_SELECTION",
  "TRUE_FALSE",
  "FILL_IN_THE_BLANKS",
  "SHORT_WRITTEN_ANSWER",
  "LONG_WRITTEN_ANSWER",
  "ESSAY",
  "MATHEMATICAL_CALCULATION",
  "CASE_STUDY",
  "DIAGRAM_BASED",
] as const;

export const ATTEMPT_STATES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "SUBMITTED",
  "MARKING_PENDING",
  "PARTIALLY_MARKED",
  "COMPLETED",
  "ABANDONED",
] as const;

export interface QuestionContract {
  availableMarks: number | null;
  children: QuestionContract[];
  numberLabel: string;
  prompt: string;
  sharedMaterial: { diagrams?: string[]; passage?: string; tables?: string[] } | null;
  type: (typeof QUESTION_TYPES)[number];
}

export function isNestedQuestionLabel(value: string) {
  return /^\d+(?:\([a-zivx]+\))*\.?$/iu.test(value.trim());
}
