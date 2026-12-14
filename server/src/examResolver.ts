import type { Exam, GradeLevel, Question, UserAnswer } from '../../shared/types.js';
import { generateCustomMathExam, getExamById } from '../../shared/content/index.js';
import { getStoredExamForTeacher } from './db.js';

const RANDOM_EXAM_ID = /^toan-([6-9])-random-(-?\d{1,16})$/;

/**
 * Tìm nội dung đề trên máy chủ để tự chấm điểm, không tin dữ liệu đề hay điểm do trình duyệt gửi lên.
 * Thứ tự: bản đề gia sư đã lưu -> đề mặc định -> đề ngẫu nhiên sinh lại từ mã đề.
 */
export async function resolveExam(teacherId: string | null, examId: string): Promise<Exam | null> {
  if (teacherId) {
    const stored = await getStoredExamForTeacher(teacherId, examId);
    if (stored.exam) return stored.exam;
  }
  const builtIn = getExamById(examId);
  if (builtIn) return builtIn;
  const m = RANDOM_EXAM_ID.exec(examId);
  if (m) return generateCustomMathExam(Number(m[1]) as GradeLevel, Number(m[2]));
  return null;
}

/** Chỉ giữ câu trả lời hợp lệ cho đúng các câu có trong đề, đúng kiểu dữ liệu và giới hạn độ dài. */
export function sanitizeAnswers(exam: Exam, raw: unknown): Record<string, UserAnswer> {
  const out: Record<string, UserAnswer> = {};
  if (!raw || typeof raw !== 'object') return out;
  const input = raw as Record<string, unknown>;
  for (const q of exam.questions as Question[]) {
    const a = input[q.id] as Record<string, unknown> | undefined;
    if (!a || typeof a !== 'object') continue;
    if (q.type === 'mcq' && a.type === 'mcq') {
      const idx = Number(a.selectedIndex);
      if (Number.isInteger(idx) && idx >= 0 && idx < q.options.length) out[q.id] = { type: 'mcq', selectedIndex: idx };
    } else if (q.type === 'multi-select' && a.type === 'multi-select' && Array.isArray(a.selectedIndices)) {
      const picked = Array.from(
        new Set(a.selectedIndices.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < q.options.length)),
      );
      out[q.id] = { type: 'multi-select', selectedIndices: picked };
    } else if (q.type === 'true-false' && a.type === 'true-false' && a.values && typeof a.values === 'object') {
      const v = a.values as Record<string, unknown>;
      const pick = (k: 'a' | 'b' | 'c' | 'd') => (typeof v[k] === 'boolean' ? (v[k] as boolean) : null);
      out[q.id] = { type: 'true-false', values: { a: pick('a'), b: pick('b'), c: pick('c'), d: pick('d') } };
    } else if (q.type === 'short-answer' && a.type === 'short-answer' && typeof a.text === 'string') {
      out[q.id] = { type: 'short-answer', text: a.text.slice(0, 300) };
    }
  }
  return out;
}

/**
 * Bản câu hỏi gửi cho học sinh khi đang làm bài: bỏ hết đáp án, lời giải.
 * Các trường đáp án bắt buộc theo kiểu dữ liệu được thay bằng giá trị trung tính không mang thông tin.
 */
export function toPaperQuestion(q: Question): Question {
  const base = {
    id: q.id,
    prompt: q.prompt,
    topic: q.topic,
    difficulty: q.difficulty,
    explanation: '',
    ...(q.image ? { image: q.image, imageAlt: q.imageAlt } : {}),
  };
  switch (q.type) {
    case 'mcq':
      return { ...base, type: 'mcq', options: q.options, correctIndex: -1 as unknown as 0 };
    case 'multi-select':
      return { ...base, type: 'multi-select', options: q.options, correctIndices: [] };
    case 'true-false':
      return {
        ...base,
        type: 'true-false',
        statements: q.statements.map((s) => ({ label: s.label, text: s.text, isTrue: false })) as typeof q.statements,
      };
    case 'short-answer':
      return { ...base, type: 'short-answer', acceptedAnswers: [], displayAnswer: '', ...(q.unit ? { unit: q.unit } : {}) };
  }
}

export function toPaperExam(exam: Exam): Exam {
  return { ...exam, isPaper: true, questions: exam.questions.map(toPaperQuestion) };
}
