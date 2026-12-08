export interface ExtractedPageInput {
  pageNumber: number;
  text: string;
}

export interface ExtractedQuestion {
  numberLabel: string;
  options: Array<{ label: string; content: string }>;
  pageNumber: number;
  prompt: string;
  sourceText: string;
  type: "SINGLE_ANSWER_MULTIPLE_CHOICE" | "SHORT_WRITTEN_ANSWER" | "LONG_WRITTEN_ANSWER" | "ESSAY" | "MATHEMATICAL_CALCULATION" | "DIAGRAM_BASED";
}

const QUESTION_START = /^\s*((?:\d+)(?:\s*\([a-zivx]+\))*|(?:\d+)[a-z]?)\s*[.)-]?\s+(.{8,})$/iu;
const OPTION_START = /^\s*([A-H])\s*[.)-]\s+(.+)$/u;
const STRUCTURAL_LINE = /^(instructions?|answer\s+(?:all|any|only)|section\s+[a-z]|time\s+allowed|total\s+marks|end\s+of\s+(?:paper|questions?))/iu;

function questionType(prompt: string, options: ExtractedQuestion["options"]): ExtractedQuestion["type"] {
  if (options.length >= 2) return "SINGLE_ANSWER_MULTIPLE_CHOICE";
  if (/diagram|draw|label|sketch|graph/iu.test(prompt)) return "DIAGRAM_BASED";
  if (/calculate|compute|solve|show your working|determine/iu.test(prompt)) return "MATHEMATICAL_CALCULATION";
  if (/essay|discuss in detail|critically evaluate/iu.test(prompt)) return "ESSAY";
  if (prompt.length > 280 || /explain|discuss|analyse|evaluate|compare/iu.test(prompt)) return "LONG_WRITTEN_ANSWER";
  return "SHORT_WRITTEN_ANSWER";
}

export function extractQuestionsFromPages(pages: ExtractedPageInput[]) {
  const questions: ExtractedQuestion[] = [];
  const instructions: Array<{ pageNumber: number; text: string }> = [];

  for (const page of pages) {
    const lines = page.text.split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
    let current: Omit<ExtractedQuestion, "type"> | null = null;
    const commit = () => {
      if (!current) return;
      const prompt = current.prompt.trim();
      if (prompt.length >= 8) questions.push({ ...current, prompt, sourceText: current.sourceText.trim(), type: questionType(prompt, current.options) });
      current = null;
    };

    for (const line of lines) {
      if (STRUCTURAL_LINE.test(line)) {
        if (/^(section\s+[a-z]|end\s+of\s+(?:paper|questions?))/iu.test(line)) commit();
        instructions.push({ pageNumber: page.pageNumber, text: line });
        continue;
      }
      const option = OPTION_START.exec(line);
      if (option && current) {
        current.options.push({ label: option[1], content: option[2].trim() });
        current.sourceText += `\n${line}`;
        continue;
      }
      const match = QUESTION_START.exec(line);
      if (match) {
        commit();
        const numberLabel = match[1].replace(/\s+/gu, "");
        const numericLabel = Number(numberLabel);
        if (/^\d{4}$/u.test(numberLabel) && numericLabel >= 1900 && numericLabel <= 2200) continue;
        current = { numberLabel, options: [], pageNumber: page.pageNumber, prompt: match[2], sourceText: line };
        continue;
      }
      if (current && line.length > 1) {
        current.prompt += ` ${line}`;
        current.sourceText += `\n${line}`;
      }
    }
    commit();
  }

  return { instructions, questions };
}

const COVERAGE_STOP_WORDS = new Set(["account", "answer", "calculate", "correct", "explain", "identify", "main", "prepare", "question", "recording", "statement", "treated", "using", "which"]);

function coverageTerms(value: string) {
  return new Set(value.toLowerCase().match(/[a-z]{4,}/gu)?.filter((term) => !COVERAGE_STOP_WORDS.has(term)) ?? []);
}

export function bestTopicIndexForQuestion(question: { numberLabel: string; prompt: string }, topics: Array<{ learningObjectives: string[]; relatedQuestionNumbers: string[]; title: string }>) {
  const normalizedNumber = question.numberLabel.replace(/\s+/gu, "").toLowerCase();
  const explicit = topics.findIndex((topic) => topic.relatedQuestionNumbers.some((number) => number.replace(/\s+/gu, "").toLowerCase() === normalizedNumber));
  if (explicit >= 0) return explicit;
  const questionTerms = coverageTerms(question.prompt);
  let best = { index: -1, overlap: 0 };
  topics.forEach((topic, index) => {
    const topicTerms = coverageTerms(`${topic.title} ${topic.learningObjectives.join(" ")}`);
    const overlap = [...questionTerms].filter((term) => topicTerms.has(term)).length;
    if (overlap > best.overlap) best = { index, overlap };
  });
  return best.overlap > 0 ? best.index : -1;
}

export function boundedSourceChunks(pages: ExtractedPageInput[], maximumCharacters = 18_000) {
  const chunks: Array<{ endPage: number; startPage: number; text: string }> = [];
  let current = { endPage: 0, startPage: 0, text: "" };
  for (const page of pages) {
    const block = `\n\n--- SOURCE PAGE ${page.pageNumber} ---\n${page.text}`;
    if (current.text && current.text.length + block.length > maximumCharacters) {
      chunks.push(current);
      current = { endPage: 0, startPage: 0, text: "" };
    }
    if (!current.startPage) current.startPage = page.pageNumber;
    current.endPage = page.pageNumber;
    current.text += block.slice(0, maximumCharacters);
  }
  if (current.text) chunks.push(current);
  return chunks;
}
