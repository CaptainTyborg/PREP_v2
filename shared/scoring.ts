import type { Question } from "./schema";

/** JAMB marks every subject out of 100, however many questions it has. Four subjects make 400. */
export function scoreExam(
  subjects: string[],
  questions: Record<string, Question[]>,
  answers: Record<string, string>,
): { subjectScores: Record<string, number>; total: number } {
  const subjectScores: Record<string, number> = {};
  for (const subject of subjects) {
    const list = questions[subject] ?? [];
    const correct = list.filter((q) => answers[q.id] === q.correct_answer).length;
    subjectScores[subject] = list.length ? Math.round((correct / list.length) * 100) : 0;
  }
  return { subjectScores, total: Object.values(subjectScores).reduce((a, b) => a + b, 0) };
}
