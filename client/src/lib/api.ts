import type {
  AccountPublic,
  AssignmentInfo,
  Exam,
  ExamCategory,
  QuestionResult,
  GradeLevel,
  LiveRoomState,
  NotificationItem,
  ResultReleaseMode,
  StudentSummary,
  SubjectId,
  SubmissionRecord,
  TheoryNote,
  UserAnswer,
  UserRole,
  WhiteboardItem,
  WhiteboardPoint,
} from '@shared/types';

export interface StoredExamDto {
  exam: Exam;
  isDeleted: boolean;
  teacherId: string;
  updatedAt: string;
}

export interface ServerConfig {
  dbEnabled: boolean;
  needsFirstTeacher: boolean;
  teacherInviteRequired: boolean;
  teacherCodeRequiredForStudent?: boolean;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Lỗi ${res.status}`);
  }
  return data as T;
}

export function fetchConfig(): Promise<ServerConfig> {
  return request<ServerConfig>('/api/config');
}

export function fetchMe(): Promise<{ user: AccountPublic | null }> {
  return request<{ user: AccountPublic | null }>('/api/auth/me');
}

export function apiLogin(username: string, password: string): Promise<{ user: AccountPublic }> {
  return request<{ user: AccountPublic }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function apiRegister(payload: {
  username: string;
  fullName: string;
  password: string;
  role: UserRole;
  grade?: GradeLevel;
  teacherCode?: string;
  teacherInviteCode?: string;
}): Promise<{ user: AccountPublic }> {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiLogout(): Promise<{ ok: boolean }> {
  return request('/api/auth/logout', { method: 'POST' });
}

export function fetchStudentDashboard(): Promise<{
  assignments: AssignmentInfo[];
  submissions: SubmissionRecord[];
}> {
  return request('/api/student/dashboard');
}

export function apiSaveSubmission(payload: {
  assignmentId?: string | null;
  examId: string;
  examTitle: string;
  grade: GradeLevel;
  category: ExamCategory;
  mode: 'exam' | 'practice';
  durationSeconds: number;
  answers: Record<string, UserAnswer>;
}): Promise<SubmitResponse> {
  return request('/api/submissions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface SubmitResponse {
  id: string;
  submittedAt: string;
  published: boolean;
  /** Chỉ có khi kết quả được công bố ngay: điểm do server chấm + đề đầy đủ để xem lời giải */
  result?: { score: number; correctCount: number; totalQuestions: number; results: QuestionResult[] };
  exam?: Exam;
}

export function fetchTeacherDashboard(): Promise<{
  students: StudentSummary[];
  assignments: AssignmentInfo[];
  submissions: SubmissionRecord[];
}> {
  return request('/api/teacher/dashboard');
}

export function apiCreateStudent(payload: {
  username: string;
  fullName: string;
  password: string;
  grade: GradeLevel;
}): Promise<{ student: StudentSummary }> {
  return request('/api/teacher/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiDeleteStudent(studentId: string): Promise<{ ok: boolean }> {
  return request(`/api/teacher/students/${encodeURIComponent(studentId)}`, { method: 'DELETE' });
}

export function apiCreateAssignment(payload: {
  studentId: string | null;
  examId: string;
  examTitle: string;
  grade: GradeLevel;
  note: string;
  dueAt: string | null;
  resultMode: ResultReleaseMode;
}): Promise<{ assignment: AssignmentInfo }> {
  return request('/api/teacher/assignments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiDeleteAssignment(assignmentId: string): Promise<{ ok: boolean }> {
  return request(`/api/teacher/assignments/${encodeURIComponent(assignmentId)}`, { method: 'DELETE' });
}

export function fetchSubmissionDetail(submissionId: string): Promise<{ submission: SubmissionRecord }> {
  return request(`/api/teacher/submissions/${encodeURIComponent(submissionId)}`);
}

export function fetchStoredExams(): Promise<{ exams: StoredExamDto[] }> {
  return request('/api/exams');
}

/** Kho đề mặc định kèm đáp án: chỉ gia sư (hoặc bản chạy thử không có DB) mới tải được. */
export function fetchBuiltInExams(): Promise<{ exams: Exam[] }> {
  return request('/api/exams/builtin');
}

/** Đề để làm bài. Học sinh nhận bản không kèm đáp án (exam.isPaper = true), gia sư nhận bản đầy đủ. */
export function fetchExamPaper(examId: string): Promise<{ exam: Exam }> {
  return request(`/api/exams/paper/${encodeURIComponent(examId)}`);
}

export function fetchRandomExam(grade: GradeLevel, seed: number): Promise<{ exam: Exam }> {
  return request(`/api/exams/random/${grade}/${seed}`);
}

export function apiSaveExam(exam: Exam): Promise<{ stored: StoredExamDto }> {
  return request('/api/teacher/exams', {
    method: 'POST',
    body: JSON.stringify({ exam }),
  });
}

export function apiDeleteOrHideExam(examId: string, mode: 'delete' | 'hide'): Promise<{ ok: boolean }> {
  return request(`/api/teacher/exams/${encodeURIComponent(examId)}?mode=${mode}`, {
    method: 'DELETE',
  });
}

export function fetchNotifications(): Promise<{ count: number; items: NotificationItem[]; liveActive?: boolean }> {
  return request('/api/notifications');
}

export function apiMarkAllReviewed(): Promise<{ ok: boolean }> {
  return request('/api/teacher/submissions/review-all', { method: 'POST' });
}

export function apiSaveSubmissionFeedback(
  submissionId: string,
  payload: {
    teacherNote: string;
    questionNotes: Record<string, string>;
    adjustedScore: number | null;
    publishResult?: boolean;
  },
): Promise<{ submission: SubmissionRecord }> {
  return request(`/api/teacher/submissions/${encodeURIComponent(submissionId)}/feedback`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchTheoryNotes(): Promise<{ notes: TheoryNote[] }> {
  return request('/api/theory');
}

export function apiSaveTheoryNote(payload: {
  id?: string;
  studentId: string | null;
  subjectId: SubjectId;
  grade: GradeLevel;
  title: string;
  summary: string;
  content: string;
  imageDataUrl: string | null;
}): Promise<{ note: TheoryNote }> {
  return request('/api/teacher/theory', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiDeleteTheoryNote(noteId: string): Promise<{ ok: boolean }> {
  return request(`/api/teacher/theory/${encodeURIComponent(noteId)}`, { method: 'DELETE' });
}

export function fetchStudentSubmissionDetail(submissionId: string): Promise<{ submission: SubmissionRecord; exam: Exam | null }> {
  return request(`/api/student/submissions/${encodeURIComponent(submissionId)}`);
}

export function fetchLiveState(): Promise<{ state: LiveRoomState }> {
  return request('/api/live/state');
}

export type LiveActionClientPayload =
  | { type: 'set-active'; active: boolean }
  | { type: 'set-spotlight'; examId: string | null; questionIndex?: number; showSolution?: boolean }
  | { type: 'set-options'; studentCanDraw?: boolean; gridPaper?: boolean; meetUrl?: string }
  | { type: 'add-item'; item: WhiteboardItem }
  | { type: 'live-preview'; item: WhiteboardItem | null }
  | { type: 'laser'; point: WhiteboardPoint | null }
  | { type: 'undo-item' }
  | { type: 'clear-page'; includeImage?: boolean }
  | { type: 'set-page-image'; imageDataUrl: string | null }
  | { type: 'add-page'; imageDataUrl?: string | null; title?: string }
  | { type: 'switch-page'; index: number }
  | { type: 'delete-page'; index: number }
  | { type: 'chat'; text: string };

export function apiSendLiveAction(action: LiveActionClientPayload): Promise<{ ok: boolean }> {
  return request('/api/live/action', {
    method: 'POST',
    body: JSON.stringify(action),
  });
}
