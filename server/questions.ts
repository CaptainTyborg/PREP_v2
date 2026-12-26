import fs from "fs";
import path from "path";
import type { Passage, Question } from "@shared/schema";

const DATA_DIR = path.join(process.cwd(), "data");
const ENGLISH = "Use of English";

/**
 * JAMB's Use of English paper (60 questions):
 *   Comprehension 25: passage 5, cloze passage 10, reading text 10
 *   Lexis and structure 25
 *   Oral forms 10
 * Reading text questions go in data/questions/use_of_english_novel.json. Until that
 * file exists, two more comprehension passages take their place.
 */
const READING_TEXT_COUNT = 10;
const LEXIS_COUNT = 25;
const ORAL_COUNT = 10;
const ORAL_TOPIC = "Oral English";
const OTHER_SUBJECT_COUNT = 40;

const slug = (subject: string) => subject.toLowerCase().replace(/[^a-z0-9]+/g, "_");

function pick<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

function toQuestion(raw: any, id: string, subject: string): Question {
  return {
    id,
    subject,
    topic: raw.topic || "General",
    year: String(raw.year || ""),
    difficulty: raw.difficulty || "medium",
    question: raw.question,
    options: raw.options,
    correct_answer: raw.correct_answer,
    explanation: raw.explanation || `The correct answer is ${raw.correct_answer}.`,
  };
}

function loadBank(name: string, subject: string): Question[] {
  const parsed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "questions", `${name}.json`), "utf-8"));
  const list: any[] = Array.isArray(parsed) ? parsed : parsed.questions;
  return list.map((raw, index) => toQuestion(raw, `${name}-${raw.id || index}`, subject));
}

interface PassageSet extends Passage {
  questions: any[];
}

function passageQuestions({ questions, ...passage }: PassageSet, topic: string): Question[] {
  return questions.map((raw, index) => ({
    ...toQuestion({ ...raw, topic }, `use_of_english-${passage.id}-${index + 1}`, ENGLISH),
    passage,
    gap: raw.gap,
  }));
}

function buildEnglishPaper(): Question[] {
  const passages: { comprehension: PassageSet[]; cloze: PassageSet[] } = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "passages", "use_of_english.json"), "utf-8"),
  );
  const bank = loadBank("use_of_english", ENGLISH);
  const hasReadingText = fs.existsSync(path.join(DATA_DIR, "questions", "use_of_english_novel.json"));

  return [
    ...pick(passages.comprehension, hasReadingText ? 1 : 3).flatMap((p) => passageQuestions(p, "Comprehension")),
    ...pick(passages.cloze, 1).flatMap((p) => passageQuestions(p, "Cloze")),
    ...(hasReadingText ? pick(loadBank("use_of_english_novel", ENGLISH), READING_TEXT_COUNT) : []),
    ...pick(bank.filter((q) => q.topic !== ORAL_TOPIC), LEXIS_COUNT),
    ...pick(bank.filter((q) => q.topic === ORAL_TOPIC), ORAL_COUNT),
  ];
}

/** Throws if there is no question bank for the subject. */
export function buildPaper(subject: string): Question[] {
  if (subject === ENGLISH) return buildEnglishPaper();
  return pick(loadBank(slug(subject), subject), OTHER_SUBJECT_COUNT);
}

/** Looks up one of our own questions, so the AI tutor never answers text sent by the browser. */
export function findQuestion(subject: string, id: string): Question | undefined {
  try {
    const questions = loadBank(slug(subject), subject);
    if (subject === ENGLISH) {
      const { comprehension, cloze }: { comprehension: PassageSet[]; cloze: PassageSet[] } = JSON.parse(
        fs.readFileSync(path.join(DATA_DIR, "passages", "use_of_english.json"), "utf-8"),
      );
      questions.push(
        ...comprehension.flatMap((p) => passageQuestions(p, "Comprehension")),
        ...cloze.flatMap((p) => passageQuestions(p, "Cloze")),
      );
      if (fs.existsSync(path.join(DATA_DIR, "questions", "use_of_english_novel.json"))) {
        questions.push(...loadBank("use_of_english_novel", ENGLISH));
      }
    }
    return questions.find((q) => q.id === id);
  } catch {
    return undefined;
  }
}
