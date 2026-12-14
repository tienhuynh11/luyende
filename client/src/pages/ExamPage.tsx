import {
  ArrowLeft,
  Clock,
  LayoutGrid,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { gradeExam } from '@shared/scoring';
import {
  CATEGORY_LABELS,
  TEXTBOOK_LABELS,
  type Exam,
  type GradeLevel,
  type QuestionResult,
  type UserAnswer,
} from '@shared/types';
import { QuestionCard } from '../components/QuestionCard';
import { getSubjectMeta } from '@shared/content/subjects.js';
import { apiSaveSubmission, fetchExamPaper, fetchRandomExam, type SubmitResponse } from '../lib/api';
import { useAuth } from '../lib/authContext';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function getRatingLabel(score: number): { text: string; cls: string } {
  if (score >= 9) return { text: 'Xuất sắc', cls: 'good' };
  if (score >= 8) return { text: 'Giỏi', cls: 'good' };
  if (score >= 6.5) return { text: 'Khá', cls: 'warn' };
  if (score >= 5) return { text: 'Đạt', cls: 'warn' };
  return { text: 'Chưa đạt', cls: 'bad' };
}

function isAnswerFilled(ans: UserAnswer | undefined): boolean {
  if (!ans) return false;
  if (ans.type === 'mcq') return ans.selectedIndex >= 0;
  if (ans.type === 'multi-select') return ans.selectedIndices.length > 0;
  if (ans.type === 'true-false') return Object.values(ans.values).some((v) => v !== null);
  return ans.text.trim().length > 0;
}

type GradedView = {
  score: number;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  results: QuestionResult[];
};

export function ExamPage() {
  const navigate = useNavigate();
  const params = useParams<{ examId?: string; grade?: string; seed?: string }>();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading, refreshNotifications } = useAuth();

  const modeParam = searchParams.get('mode') === 'practice' ? 'practice' : 'exam';
  const assignmentId = searchParams.get('assignment');

  // Đề tải từ server: học sinh nhận bản KHÔNG kèm đáp án (isPaper), gia sư nhận bản đầy đủ
  const [paper, setPaper] = useState<Exam | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'denied' | 'missing' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  // Đề đầy đủ + kết quả server chấm, chỉ có sau khi nộp bài và kết quả được công bố
  const [solvedExam, setSolvedExam] = useState<Exam | null>(null);
  const [serverResult, setServerResult] = useState<SubmitResponse['result'] | null>(null);

  const [mode, setMode] = useState<'exam' | 'practice'>(assignmentId ? 'exam' : modeParam);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [checkedPracticeIds, setCheckedPracticeIds] = useState<Record<string, boolean>>({});
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(900);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [resultPublished, setResultPublished] = useState(true);
  const [syncSaved, setSyncSaved] = useState<'idle' | 'saved' | 'error'>('idle');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setLoadState('loading');
    setPaper(null);
    const g = Number(params.grade) as GradeLevel;
    const seed = Number(params.seed) || 12345;
    const req = params.examId
      ? fetchExamPaper(params.examId)
      : g === 6 || g === 7 || g === 8 || g === 9
        ? fetchRandomExam(g, Math.abs(Math.floor(seed)) % 1000000000)
        : Promise.reject(new Error('missing'));
    req
      .then(({ exam: loaded }) => {
        if (cancelled) return;
        setPaper(loaded);
        setRemainingSeconds(loaded.durationMinutes * 60);
        setStartedAt(Date.now());
        // Bản đề không đáp án không hỗ trợ "luyện từng câu" (xem lời giải trước khi nộp)
        if (loaded.isPaper) setMode('exam');
        setLoadState('ready');
      })
      .catch((err: Error) => {
        if (cancelled) return;
        const msg = err.message || '';
        if (msg === 'missing' || /Không tìm thấy|không hợp lệ/i.test(msg)) setLoadState('missing');
        else if (/chưa được gia sư giao|đăng nhập|Chỉ gia sư/i.test(msg)) setLoadState('denied');
        else {
          setLoadError(msg);
          setLoadState('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, params.examId, params.grade, params.seed, user?.id]);

  const exam: Exam | null = solvedExam ?? paper;
  const isPaper = Boolean(paper?.isPaper);

  useEffect(() => {
    if (!paper || submitted || mode !== 'exam') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paper, submitted, mode]);

  useEffect(() => {
    if (paper && !submitted && !submitting && mode === 'exam' && remainingSeconds === 0) {
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds]);

  const graded = useMemo<GradedView | null>(() => {
    if (!exam) return null;
    const answeredCount = exam.questions.filter((q) => isAnswerFilled(answers[q.id])).length;
    if (serverResult) return { ...serverResult, answeredCount };
    // Gia sư / bản chạy thử có đề đầy đủ: chấm ngay trên máy để luyện tập
    if (!exam.isPaper) return gradeExam(exam, answers);
    return { score: 0, correctCount: 0, answeredCount, totalQuestions: exam.questions.length, results: [] };
  }, [exam, answers, serverResult]);

  const resultMap = useMemo(() => {
    const map = new Map<string, QuestionResult>();
    if (!graded) return map;
    for (const r of graded.results) map.set(r.questionId, r);
    return map;
  }, [graded]);

  if (authLoading || loadState === 'loading') {
    return (
      <div className="container">
        <div className="panel empty-inline">Đang tải đề kiểm tra...</div>
      </div>
    );
  }

  if (loadState === 'denied') {
    return (
      <div className="container narrow-container" style={{ marginTop: 24 }}>
        <div className="panel" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: 8 }}>Chưa được phép làm đề này</h2>
          <p className="muted-text" style={{ marginBottom: 14 }}>
            {user ? 'Đề kiểm tra này chưa được gia sư giao cho bạn.' : 'Vui lòng đăng nhập để làm bài.'}
          </p>
          <button type="button" className="btn-primary btn-sm" onClick={() => navigate(user ? '/' : '/dang-nhap')}>
            {user ? 'Về bài tập được giao' : 'Đăng nhập'}
          </button>
        </div>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div className="container narrow-container" style={{ marginTop: 24 }}>
        <div className="panel" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: 8 }}>Không tải được đề</h2>
          <p className="muted-text" style={{ marginBottom: 14 }}>
            {loadError || 'Kết nối mạng không ổn định.'} Vui lòng kiểm tra mạng rồi thử lại.
          </p>
          <button type="button" className="btn-primary btn-sm" onClick={() => window.location.reload()}>
            Tải lại
          </button>
        </div>
      </div>
    );
  }

  if (!exam || !graded || !paper) {
    return (
      <div className="container">
        <div className="panel empty-inline">
          <p>Không tìm thấy đề kiểm tra này.</p>
          <button type="button" className="btn-primary" onClick={() => navigate('/')}>
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  const handleAnswerChange = (qId: string, ans: UserAnswer) => {
    if (submitted || submitting) return;
    setAnswers((prev) => ({ ...prev, [qId]: ans }));
  };

  const handleToggleFlag = (qId: string) => {
    setFlagged((prev) => (prev.includes(qId) ? prev.filter((x) => x !== qId) : [...prev, qId]));
  };

  const handleSubmit = () => {
    if (submitted || submitting) return;
    setShowConfirmModal(false);
    setSubmitError('');

    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));

    // Không đăng nhập (bản chạy thử không DB): chấm trên máy, không gửi server
    if (!user) {
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    apiSaveSubmission({
      assignmentId,
      examId: paper.id,
      examTitle: paper.title,
      grade: paper.grade,
      category: paper.category,
      mode,
      durationSeconds: elapsed,
      answers,
    })
      .then((res) => {
        setSyncSaved('saved');
        setResultPublished(res.published);
        if (res.published && res.result && res.exam) {
          setServerResult(res.result);
          setSolvedExam(res.exam);
        }
        setSubmitted(true);
        void refreshNotifications();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
      .catch((err: Error) => {
        if (isPaper) {
          // Học sinh: giữ nguyên bài làm, cho phép nộp lại khi có mạng
          setSubmitError(err.message || 'Không gửi được bài làm.');
        } else {
          setSyncSaved('error');
          setSubmitted(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      })
      .finally(() => setSubmitting(false));
  };

  const handleRetry = () => {
    setAnswers({});
    setFlagged([]);
    setCheckedPracticeIds({});
    setSolvedExam(null);
    setServerResult(null);
    setSubmitError('');
    setStartedAt(Date.now());
    setRemainingSeconds(paper.durationMinutes * 60);
    setSubmitted(false);
    setResultPublished(true);
    setSyncSaved('idle');
    setReviewFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Chỉ hiện điểm/đáp án khi đã có đề đầy đủ (gia sư) hoặc server đã trả kết quả công bố
  const showResults = submitted && resultPublished && !exam.isPaper;

  const scrollToQuestion = (qId: string) => {
    setMobileSheetOpen(false);
    const el = document.getElementById(`q-${qId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const answeredCount = graded.answeredCount;
  const rating = getRatingLabel(graded.score);

  const visibleQuestions = exam.questions
    .map((q, i) => ({ q, i }))
    .filter(({ q }) => {
      if (!submitted || reviewFilter === 'all') return true;
      return !resultMap.get(q.id)?.isFullyCorrect;
    });

  const partStats = [
    { key: 'mcq', label: 'Phần I · Trắc nghiệm 4 lựa chọn' },
    { key: 'true-false', label: 'Phần II · Đúng / Sai' },
    { key: 'short-answer', label: 'Phần III · Trả lời ngắn' },
  ]
    .map((p) => {
      const qs = exam.questions.filter((q) => q.type === p.key);
      if (qs.length === 0) return null;
      const earned = qs.reduce((acc, q) => acc + (resultMap.get(q.id)?.earnedPoints ?? 0), 0);
      const max = qs.reduce((acc, q) => acc + (resultMap.get(q.id)?.maxPoints ?? 0), 0);
      const full = qs.filter((q) => resultMap.get(q.id)?.isFullyCorrect).length;
      return { ...p, count: qs.length, full, earned, max };
    })
    .filter(Boolean);

  const navGrid = (
    <div className="q-nav-grid">
      {exam.questions.map((q, idx) => {
        const res = resultMap.get(q.id);
        const isAns = Boolean(res?.isAnswered);
        const isFlg = flagged.includes(q.id);
        let cls = 'q-nav-btn';
        if (showResults) {
          cls += res?.isFullyCorrect ? ' good' : ' bad';
        } else {
          if (isAns) cls += ' answered';
          if (isFlg) cls += ' flagged';
        }
        return (
          <button key={q.id} type="button" className={cls} onClick={() => scrollToQuestion(q.id)}>
            {idx + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="container exam-page">
      <div className="exam-header-bar">
        <button type="button" className="back-btn" onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> Kho đề
        </button>

        <div className="exam-header-info">
          <div className="exam-badges">
            <span className={`cat-badge cat-${exam.category}`}>{CATEGORY_LABELS[exam.category]}</span>
            <span className="book-badge">{getSubjectMeta(exam.subjectId)?.shortName ?? 'Toán'} Lớp {exam.grade}</span>
            <span className="book-badge hide-xs">{TEXTBOOK_LABELS[exam.textbook]}</span>
            {assignmentId && <span className="tag">Bài giáo viên giao</span>}
          </div>
          <h1>{exam.title}</h1>
          {exam.sourceNote && <div className="exam-source">{exam.sourceNote}</div>}
        </div>

        {!submitted && !assignmentId && !isPaper && (
          <div className="mode-switch">
            <button
              type="button"
              className={`seg-btn ${mode === 'exam' ? 'active' : ''}`}
              onClick={() => setMode('exam')}
            >
              Thi thử
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'practice' ? 'active' : ''}`}
              onClick={() => setMode('practice')}
            >
              Luyện từng câu
            </button>
          </div>
        )}
      </div>

      {/* Mobile sticky bar */}
      <div className="mobile-exam-bar">
        <div className={`timer-pill ${remainingSeconds < 300 && mode === 'exam' && !submitted ? 'urgent' : ''}`}>
          <Clock size={15} />
          {submitted
            ? showResults
              ? `${graded.score.toFixed(2)} / 10đ`
              : 'Đã nộp bài'
            : mode === 'exam'
              ? formatTime(remainingSeconds)
              : 'Luyện tập'}
        </div>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setMobileSheetOpen(true)}>
          <LayoutGrid size={15} /> Phiếu ({answeredCount}/{exam.questions.length})
        </button>
        {!submitted ? (
          <button type="button" className="btn-primary btn-sm" disabled={submitting} onClick={() => setShowConfirmModal(true)}>
            {submitting ? 'Đang nộp...' : 'Nộp bài'}
          </button>
        ) : (
          <button type="button" className="btn-primary btn-sm" onClick={handleRetry}>
            <RotateCcw size={14} /> Làm lại
          </button>
        )}
      </div>

      {submitted && !showResults && (
        <section className="panel" style={{ marginBottom: 18, borderLeft: '3px solid var(--accent)' }}>
          <h2 style={{ marginBottom: 6 }}>Đã nộp bài thành công</h2>
          {resultPublished ? (
            <p className="muted-text" style={{ marginBottom: 14 }}>
              Bài làm đã được lưu. Xem điểm và lời giải chi tiết ở mục <strong>Lịch sử</strong>.
            </p>
          ) : (
          <p className="muted-text" style={{ marginBottom: 14 }}>
            Đề này đang ở chế độ <strong>chờ gia sư xem và xác nhận công bố kết quả</strong>. Khi gia sư chấm chữa và
            xác nhận xong, điểm số cùng lời giải chi tiết sẽ hiển thị ở mục <strong>Lịch sử</strong> và báo ở chuông
            thông báo.
          </p>
          )}
          <button type="button" className="btn-primary btn-sm" onClick={() => navigate('/')}>
            Quay về bài tập được giao
          </button>
        </section>
      )}

      {showResults && (
        <section className="result-banner">
          <div className="result-score-col">
            <div className="result-score-box">
              <strong>{graded.score.toFixed(2)}</strong>
              <span>/ 10 điểm</span>
            </div>
            <span className={`rating-pill ${rating.cls}`}>{rating.text}</span>
          </div>

          <div className="result-details">
            <h2>Kết quả bài làm</h2>
            <p>
              Đúng trọn vẹn <strong>{graded.correctCount}/{exam.questions.length}</strong> câu.
              {syncSaved === 'saved' && ' Kết quả đã được lưu lên hệ thống cho giáo viên theo dõi.'}
              {syncSaved === 'error' && ' (Chưa gửi được kết quả lên máy chủ, đã lưu tạm trên máy.)'}
            </p>
            <div className="part-breakdown">
              {partStats.map(
                (ps) =>
                  ps && (
                    <div key={ps.key} className="part-stat">
                      <span>{ps.label}</span>
                      <strong>
                        {ps.full}/{ps.count} câu ({ps.earned.toFixed(2)}/{ps.max.toFixed(2)}đ)
                      </strong>
                    </div>
                  ),
              )}
            </div>
            <div className="result-actions">
              <button type="button" className="btn-primary btn-sm" onClick={handleRetry}>
                <RotateCcw size={15} /> Làm lại đề này
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => navigate('/')}>
                Về kho đề
              </button>
            </div>
          </div>
        </section>
      )}

      {submitError && !submitted && (
        <section className="panel" role="alert" style={{ marginBottom: 18, borderLeft: '3px solid var(--bad)' }}>
          <h2 style={{ marginBottom: 6 }}>Chưa nộp được bài</h2>
          <p className="muted-text" style={{ marginBottom: 14 }}>
            {submitError} Bài làm của bạn vẫn được giữ nguyên trên trang này, <strong>đừng tải lại trang</strong>. Kiểm tra
            mạng rồi bấm nộp lại.
          </p>
          <button type="button" className="btn-primary btn-sm" disabled={submitting} onClick={handleSubmit}>
            {submitting ? 'Đang nộp...' : 'Nộp lại bài'}
          </button>
        </section>
      )}

      <div className="exam-layout">
        <div className="exam-questions-col">
          {showResults && (
            <div className="review-filter-bar">
              <span>Đáp án & Lời giải chi tiết</span>
              <div className="cat-pills">
                <button
                  type="button"
                  className={`pill-btn ${reviewFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('all')}
                >
                  Tất cả ({exam.questions.length})
                </button>
                <button
                  type="button"
                  className={`pill-btn ${reviewFilter === 'wrong' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('wrong')}
                >
                  Câu chưa đúng ({exam.questions.length - graded.correctCount})
                </button>
              </div>
            </div>
          )}

          {visibleQuestions.length === 0 ? (
            <div className="panel empty-inline">Bạn đã làm đúng tất cả các câu hỏi trong đề này.</div>
          ) : (
            visibleQuestions.map(({ q, i }) => (
              <QuestionCard
                key={q.id}
                question={q}
                index={i}
                answer={answers[q.id]}
                result={resultMap.get(q.id)}
                showSolution={showResults}
                isFlagged={flagged.includes(q.id)}
                isPracticeMode={mode === 'practice'}
                isCheckedInPractice={Boolean(checkedPracticeIds[q.id])}
                onChangeAnswer={(ans) => handleAnswerChange(q.id, ans)}
                onToggleFlag={() => handleToggleFlag(q.id)}
                onCheckPractice={() => setCheckedPracticeIds((prev) => ({ ...prev, [q.id]: true }))}
              />
            ))
          )}

          {!submitted && (
            <div className="bottom-submit-box">
              <p>
                Đã trả lời <strong>{answeredCount}/{exam.questions.length}</strong> câu.
              </p>
              <button type="button" className="btn-primary" disabled={submitting} onClick={() => setShowConfirmModal(true)}>
                {submitting ? 'Đang nộp bài...' : isPaper ? 'Nộp bài' : 'Nộp bài & Xem lời giải'}
              </button>
            </div>
          )}
        </div>

        <aside className="exam-sidebar">
          <div className="sidebar-card">
            {!submitted ? (
              <div className={`sidebar-timer ${remainingSeconds < 300 && mode === 'exam' ? 'urgent' : ''}`}>
                <Clock size={17} />
                <div>
                  <small>{mode === 'exam' ? 'Thời gian còn lại' : 'Chế độ luyện từng câu'}</small>
                  <strong>{mode === 'exam' ? formatTime(remainingSeconds) : 'Không giới hạn'}</strong>
                </div>
              </div>
            ) : (
              <div className="sidebar-score">
                <small>{showResults ? 'Điểm số' : 'Trạng thái'}</small>
                <strong>{showResults ? `${graded.score.toFixed(2)} / 10` : resultPublished ? 'Đã nộp bài' : 'Chờ gia sư chấm'}</strong>
              </div>
            )}

            <div className="sidebar-progress">
              <div className="sidebar-progress-top">
                <span>Đã làm</span>
                <strong>{answeredCount}/{exam.questions.length}</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.round((answeredCount / exam.questions.length) * 100)}%` }}
                />
              </div>
            </div>

            <div className="sidebar-section-title">Phiếu câu hỏi</div>
            {navGrid}

            <div className="nav-legend">
              {!submitted ? (
                <>
                  <span><i className="dot answered" /> Đã làm</span>
                  <span><i className="dot flagged" /> Đánh dấu</span>
                  <span><i className="dot" /> Chưa làm</span>
                </>
              ) : (
                <>
                  <span><i className="dot good" /> Đúng</span>
                  <span><i className="dot bad" /> Sai</span>
                </>
              )}
            </div>

            {!submitted ? (
              <button type="button" className="btn-primary full-width" disabled={submitting} onClick={() => setShowConfirmModal(true)}>
                {submitting ? 'Đang nộp...' : 'Nộp bài'}
              </button>
            ) : (
              <button type="button" className="btn-primary full-width" onClick={handleRetry}>
                <RotateCcw size={15} /> Làm lại đề này
              </button>
            )}
          </div>
        </aside>
      </div>

      {mobileSheetOpen && (
        <div className="modal-backdrop" onClick={() => setMobileSheetOpen(false)}>
          <div className="mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <strong>Phiếu câu hỏi ({answeredCount}/{exam.questions.length})</strong>
              <button type="button" className="icon-btn" onClick={() => setMobileSheetOpen(false)}>
                <X size={18} />
              </button>
            </div>
            {navGrid}
          </div>
        </div>
      )}

      {showConfirmModal && (
        <div className="modal-backdrop" onClick={() => setShowConfirmModal(false)}>
          <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Xác nhận nộp bài?</h3>
            <p>
              Bạn đã làm <strong>{answeredCount}/{exam.questions.length}</strong> câu.
              {answeredCount < exam.questions.length
                ? ` Còn ${exam.questions.length - answeredCount} câu chưa chọn đáp án.`
                : ''}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowConfirmModal(false)}>
                Kiểm tra lại
              </button>
              <button type="button" className="btn-primary" disabled={submitting} onClick={handleSubmit}>
                Nộp bài
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
