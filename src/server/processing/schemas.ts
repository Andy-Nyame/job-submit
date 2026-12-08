import { z } from "zod";

export const topicOutlineSchema = z.object({
  documentKind: z.enum(["EXAMINATION", "LECTURE_NOTES", "TEXTBOOK", "MARKING_SCHEME", "REVISION_MATERIAL", "MIXED", "OTHER"]),
  ambiguities: z.array(z.string().max(500)).max(20),
  topics: z.array(z.object({
    title: z.string().min(2).max(200),
    learningObjectives: z.array(z.string().max(300)).min(1).max(12),
    sourcePages: z.array(z.number().int().positive()).min(1).max(50),
    relatedQuestionNumbers: z.array(z.string().max(80)).max(30),
    rationale: z.string().max(700),
  })).min(1).max(30),
});

const workedExample = z.object({
  problem: z.string().max(1200),
  steps: z.array(z.string().max(1200)).min(1).max(20),
  answer: z.string().max(1200),
});

export const lessonSchema = z.object({
  title: z.string().min(2).max(240),
  overview: z.string().min(20).max(4000),
  learningObjectives: z.array(z.string().max(300)).min(1).max(12),
  sections: z.array(z.object({
    heading: z.string().min(2).max(240),
    grounding: z.enum(["DIRECT_SOURCE", "AI_EXPLANATION", "SUPPLEMENTARY_KNOWLEDGE", "UNVERIFIED"]),
    paragraphs: z.array(z.string().min(10).max(4000)).min(1).max(12),
    definitions: z.array(z.object({ term: z.string().max(160), meaning: z.string().max(1500) })).max(20),
    formulas: z.array(z.object({ expression: z.string().max(500), explanation: z.string().max(1500) })).max(15),
    workedExamples: z.array(workedExample).max(10),
    comparisons: z.array(z.object({ heading: z.string().max(200), rows: z.array(z.array(z.string().max(500)).min(2).max(6)).max(20) })).max(6),
    commonMistakes: z.array(z.string().max(600)).max(15),
    examTechniques: z.array(z.string().max(600)).max(15),
    keyPoints: z.array(z.string().max(600)).min(1).max(20),
    sourcePageNumbers: z.array(z.number().int().positive()).max(50),
    uncertainty: z.string().max(1000).nullable(),
  })).min(1).max(12),
  revisionChecklist: z.array(z.string().max(500)).min(1).max(25),
});

export type TopicOutline = z.infer<typeof topicOutlineSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
