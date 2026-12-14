import type { ServerResponse } from 'node:http';
import type {
  AccountPublic,
  BoardPage,
  Exam,
  LiveChatMessage,
  LiveRoomState,
  WhiteboardItem,
  WhiteboardPoint,
} from '../../shared/types.js';
import { generateId } from './auth.js';
import { toPaperQuestion } from './examResolver.js';

interface SseClient {
  id: string;
  user: AccountPublic;
  res: ServerResponse;
}

interface RoomInstance {
  state: LiveRoomState;
  clients: Map<string, SseClient>;
  /** Nội dung đầy đủ của đề đang chiếu, chỉ giữ trên server */
  spotlightExam: Exam | null;
}

// Mỗi giáo viên có 1 phòng dạy hoàn toàn tách biệt (multi-tenant isolation)
const rooms = new Map<string, RoomInstance>();

function createPage(num: number): BoardPage {
  return {
    id: generateId('pg'),
    title: `Trang ${num}`,
    backgroundImage: null,
    items: [],
  };
}

function getOrCreateRoom(teacherId: string): RoomInstance {
  let room = rooms.get(teacherId);
  if (!room) {
    room = {
      clients: new Map(),
      spotlightExam: null,
      state: {
        active: false,
        hostName: '',
        startedAt: null,
        examId: null,
        questionIndex: 0,
        showSolution: false,
        studentCanDraw: false,
        gridPaper: true,
        meetUrl: '',
        pages: [createPage(1)],
        currentPageIndex: 0,
        messages: [],
        participants: [],
      },
    };
    rooms.set(teacherId, room);
  }
  return room;
}

export function resolveRoomTeacherId(user: AccountPublic): string | null {
  return user.role === 'teacher' ? user.id : user.teacherId;
}

function currentPage(state: LiveRoomState): BoardPage {
  if (state.pages.length === 0) {
    state.pages = [createPage(1)];
    state.currentPageIndex = 0;
  }
  if (state.currentPageIndex >= state.pages.length) {
    state.currentPageIndex = state.pages.length - 1;
  }
  return state.pages[state.currentPageIndex];
}

function syncParticipants(room: RoomInstance) {
  const map = new Map<string, { id: string; name: string; role: AccountPublic['role'] }>();
  for (const c of room.clients.values()) {
    map.set(c.user.id, { id: c.user.id, name: c.user.fullName, role: c.user.role });
  }
  room.state.participants = Array.from(map.values());
}

function sendEvent(res: ServerResponse, event: string, data: unknown) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // ignore broken pipe
  }
}

function broadcast(room: RoomInstance, event: string, data: unknown, excludeUserId?: string) {
  for (const c of room.clients.values()) {
    if (excludeUserId && c.user.id === excludeUserId) continue;
    sendEvent(c.res, event, data);
  }
}

function sanitizeStateForUser(room: RoomInstance, user: AccountPublic): LiveRoomState {
  syncParticipants(room);
  // Nếu phòng chưa mở, không rò rỉ nội dung bảng/tin nhắn/link gọi cho học sinh
  if (user.role !== 'teacher' && !room.state.active) {
    return {
      active: false,
      hostName: room.state.hostName,
      startedAt: null,
      examId: null,
      questionIndex: 0,
      showSolution: false,
      studentCanDraw: false,
      gridPaper: true,
      meetUrl: '',
      pages: [createPage(1)],
      currentPageIndex: 0,
      messages: [],
      participants: [],
    };
  }
  return { ...room.state, spotlight: buildSpotlight(room, user) };
}

function buildSpotlight(room: RoomInstance, user: AccountPublic): LiveRoomState['spotlight'] {
  const exam = room.spotlightExam;
  if (!exam || room.state.examId !== exam.id || exam.questions.length === 0) return null;
  const idx = Math.max(0, Math.min(exam.questions.length - 1, room.state.questionIndex));
  const q = exam.questions[idx];
  // Học sinh chỉ thấy đáp án/lời giải khi gia sư bấm Hiện giải
  const question = user.role === 'teacher' || room.state.showSolution ? q : toPaperQuestion(q);
  return { examId: exam.id, title: exam.title, total: exam.questions.length, question };
}

/** Gia sư chọn đề để chiếu: server tự nạp nội dung đề (api.ts gọi trước khi xử lý set-spotlight). */
export function setRoomSpotlightExam(teacherId: string, exam: Exam | null) {
  getOrCreateRoom(teacherId).spotlightExam = exam;
}

export function isLiveRoomActiveForTeacher(teacherId: string | null): {
  active: boolean;
  hostName: string;
  startedAt: string | null;
} {
  if (!teacherId) return { active: false, hostName: '', startedAt: null };
  const room = rooms.get(teacherId);
  if (!room) return { active: false, hostName: '', startedAt: null };
  return { active: room.state.active, hostName: room.state.hostName, startedAt: room.state.startedAt };
}

export function getLiveRoomStateForUser(user: AccountPublic): LiveRoomState {
  const tid = resolveRoomTeacherId(user);
  if (!tid) {
    return {
      active: false,
      hostName: '',
      startedAt: null,
      examId: null,
      questionIndex: 0,
      showSolution: false,
      studentCanDraw: false,
      gridPaper: true,
      meetUrl: '',
      pages: [createPage(1)],
      currentPageIndex: 0,
      messages: [],
      participants: [],
    };
  }
  const room = getOrCreateRoom(tid);
  return sanitizeStateForUser(room, user);
}

export function registerLiveClient(user: AccountPublic, res: ServerResponse) {
  const tid = resolveRoomTeacherId(user);
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });

  if (!tid) {
    sendEvent(res, 'state', getLiveRoomStateForUser(user));
    res.end();
    return;
  }

  const room = getOrCreateRoom(tid);
  const cid = generateId('sse');
  room.clients.set(cid, { id: cid, user, res });
  syncParticipants(room);

  sendEvent(res, 'state', sanitizeStateForUser(room, user));
  broadcast(room, 'participants', room.state.participants);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  res.on('close', () => {
    clearInterval(heartbeat);
    room.clients.delete(cid);
    syncParticipants(room);
    broadcast(room, 'participants', room.state.participants);
  });
}

export type LiveActionPayload =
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

function broadcastStatePerRole(room: RoomInstance) {
  syncParticipants(room);
  for (const c of room.clients.values()) {
    sendEvent(c.res, 'state', sanitizeStateForUser(room, c.user));
  }
}

const STROKE_TOOLS = new Set(['pen', 'highlighter', 'line', 'rect', 'circle', 'eraser']);

function cleanColor(raw: unknown): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw) ? raw : '#1c1f21';
}

function cleanItemId(raw: unknown, prefix: string): string {
  return typeof raw === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw) ? raw : generateId(prefix);
}

function clamp01(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

/** Làm sạch nét vẽ/chữ từ client: chỉ giữ đúng trường, đúng kiểu, giới hạn kích thước. */
function sanitizeBoardItem(raw: unknown, authorName: string): WhiteboardItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const it = raw as Record<string, unknown>;
  if (it.kind === 'text') {
    const text = String(it.text ?? '').trim().slice(0, 300);
    if (!text) return null;
    return {
      id: cleanItemId(it.id, 'txt'),
      kind: 'text',
      authorName,
      color: cleanColor(it.color),
      fontSize: Math.max(12, Math.min(48, Number(it.fontSize) || 18)),
      x: clamp01(it.x, 0.1),
      y: clamp01(it.y, 0.1),
      text,
    };
  }
  const points = Array.isArray(it.points)
    ? it.points.slice(0, 1000).map((p) => {
        const pt = (p ?? {}) as Record<string, unknown>;
        return { x: clamp01(pt.x, 0), y: clamp01(pt.y, 0) };
      })
    : [];
  if (points.length === 0) return null;
  return {
    id: cleanItemId(it.id, 'str'),
    kind: 'stroke',
    tool: (STROKE_TOOLS.has(String(it.tool)) ? it.tool : 'pen') as 'pen',
    authorName,
    color: cleanColor(it.color),
    width: Math.max(1, Math.min(36, Number(it.width) || 3)),
    points,
  };
}

export function applyLiveAction(user: AccountPublic, action: LiveActionPayload): { ok: boolean; error?: string } {
  const tid = resolveRoomTeacherId(user);
  if (!tid) return { ok: false, error: 'Tài khoản chưa được gắn với gia sư nào.' };
  const room = getOrCreateRoom(tid);
  const { state } = room;

  if (action.type === 'set-active') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới mở/đóng phòng học.' };
    state.active = Boolean(action.active);
    if (state.active) {
      state.hostName = user.fullName;
      state.startedAt = new Date().toISOString();
    } else {
      state.startedAt = null;
    }
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'set-spotlight') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới điều khiển câu hỏi đang chiếu.' };
    const exam = room.spotlightExam;
    state.examId = exam && action.examId === exam.id ? exam.id : null;
    if (!state.examId) room.spotlightExam = null;
    if (typeof action.questionIndex === 'number' && Number.isFinite(action.questionIndex)) {
      const max = exam ? exam.questions.length - 1 : 0;
      state.questionIndex = Math.max(0, Math.min(max, Math.floor(action.questionIndex)));
    }
    if (typeof action.showSolution === 'boolean') state.showSolution = action.showSolution;
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'set-options') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới thay đổi cài đặt phòng.' };
    if (typeof action.studentCanDraw === 'boolean') state.studentCanDraw = action.studentCanDraw;
    if (typeof action.gridPaper === 'boolean') state.gridPaper = action.gridPaper;
    if (typeof action.meetUrl === 'string') {
      const clean = action.meetUrl.trim();
      if (!clean || /^https?:\/\//i.test(clean)) {
        state.meetUrl = clean.slice(0, 300);
      }
    }
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'laser') {
    if (user.role !== 'teacher') return { ok: true };
    if (state.active) broadcast(room, 'laser', { point: action.point, name: user.fullName }, user.id);
    return { ok: true };
  }

  if (action.type === 'live-preview') {
    if (user.role !== 'teacher' && (!state.active || !state.studentCanDraw)) return { ok: true };
    const previewItem = sanitizeBoardItem(action.item, user.fullName);
    if (state.active && previewItem) broadcast(room, 'preview', { pageIndex: state.currentPageIndex, item: previewItem }, user.id);
    return { ok: true };
  }

  if (action.type === 'add-item') {
    if (user.role !== 'teacher' && (!state.active || !state.studentCanDraw)) {
      return { ok: false, error: 'Phòng chưa mở hoặc gia sư đang khóa quyền viết bảng.' };
    }
    const page = currentPage(state);
    const item = sanitizeBoardItem(action.item, user.fullName);
    if (!item) return { ok: true };

    page.items.push(item);
    if (page.items.length > 400) page.items = page.items.slice(-400);
    if (state.active) {
      broadcast(room, 'item', { pageIndex: state.currentPageIndex, item });
    } else {
      // Only echo to teacher clients while room is closed
      for (const c of room.clients.values()) {
        if (c.user.role === 'teacher') sendEvent(c.res, 'item', { pageIndex: state.currentPageIndex, item });
      }
    }
    return { ok: true };
  }

  if (action.type === 'undo-item') {
    if (user.role !== 'teacher' && (!state.active || !state.studentCanDraw)) {
      return { ok: false, error: 'Không có quyền hoàn tác.' };
    }
    const page = currentPage(state);
    if (page.items.length > 0) {
      page.items.pop();
      broadcastStatePerRole(room);
    }
    return { ok: true };
  }

  if (action.type === 'clear-page') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới xóa bảng.' };
    const page = currentPage(state);
    page.items = [];
    if (action.includeImage) page.backgroundImage = null;
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'set-page-image') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới tải ảnh đề lên bảng.' };
    if (action.imageDataUrl && !action.imageDataUrl.startsWith('data:image/')) {
      return { ok: false, error: 'Định dạng ảnh không hợp lệ.' };
    }
    if (action.imageDataUrl && action.imageDataUrl.length > 2.2 * 1024 * 1024) {
      return { ok: false, error: 'Ảnh quá lớn, vui lòng chọn ảnh nhỏ hơn.' };
    }
    const page = currentPage(state);
    page.backgroundImage = action.imageDataUrl;
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'add-page') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới thêm trang mới.' };
    if (state.pages.length >= 12) return { ok: false, error: 'Tối đa 12 trang trong một buổi học.' };
    const page = createPage(state.pages.length + 1);
    if (action.title?.trim()) page.title = action.title.trim().slice(0, 40);
    if (action.imageDataUrl && action.imageDataUrl.startsWith('data:image/')) {
      page.backgroundImage = action.imageDataUrl;
    }
    state.pages.push(page);
    state.currentPageIndex = state.pages.length - 1;
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'switch-page') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới chuyển trang.' };
    const idx = Math.max(0, Math.min(state.pages.length - 1, Math.trunc(action.index)));
    state.currentPageIndex = idx;
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'delete-page') {
    if (user.role !== 'teacher') return { ok: false, error: 'Chỉ gia sư mới xóa trang.' };
    if (state.pages.length <= 1) {
      state.pages[0].items = [];
      state.pages[0].backgroundImage = null;
    } else {
      const idx = Math.max(0, Math.min(state.pages.length - 1, Math.trunc(action.index)));
      state.pages.splice(idx, 1);
      state.currentPageIndex = Math.min(state.currentPageIndex, state.pages.length - 1);
    }
    broadcastStatePerRole(room);
    return { ok: true };
  }

  if (action.type === 'chat') {
    if (user.role !== 'teacher' && !state.active) {
      return { ok: false, error: 'Phòng dạy trực tiếp chưa mở.' };
    }
    const text = String(action.text ?? '').trim().slice(0, 1000);
    if (!text) return { ok: false, error: 'Nội dung trống.' };
    const msg: LiveChatMessage = {
      id: generateId('msg'),
      authorId: user.id,
      authorName: user.fullName,
      role: user.role,
      text,
      createdAt: new Date().toISOString(),
    };
    state.messages.push(msg);
    if (state.messages.length > 100) state.messages = state.messages.slice(-100);
    if (state.active) {
      broadcast(room, 'chat', msg);
    } else {
      for (const c of room.clients.values()) {
        if (c.user.role === 'teacher') sendEvent(c.res, 'chat', msg);
      }
    }
    return { ok: true };
  }

  return { ok: false, error: 'Thao tác không hợp lệ.' };
}
