import { store } from './index';

export interface Student {
  studentId: string;
  name: string;
  major: string;
  createdAt: number;
}

export interface ChatMsg {
  id: string;
  studentId: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface CounselorNote {
  id: string;
  studentId: string;
  timestamp: number;
  content: string;
}

export interface Diary {
  id: string;
  studentId: string;
  content: string;
  emotion_score: number;
  stress_keywords: string[];
  summary: string;
  timestamp: number;
  dimensions?: {
    anxiety: number;
    sadness: number;
    peace: number;
    fatigue: number;
    confidence: number;
  };
}

export interface Alert {
  id: string;
  studentId: string;
  studentName: string;
  timestamp: number;
  trigger_text: string;
  reason: string;
  status: 'unread' | 'read';
  risk_level?: 'low' | 'medium' | 'high';
}

type ExportPayload = {
  version: string;
  exportedAt: number;
  students: Student[];
  chats: ChatMsg[];
  diaries: Diary[];
  alerts: Alert[];
  notes: CounselorNote[];
};

function ensureArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function toSafeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toSafeTimestamp(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : Date.now();
}

function clampScore(value: unknown, min = 1, max = 10, fallback = 5): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function dedupeByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();
  for (const item of items) {
    map.set(getKey(item), item);
  }
  return Array.from(map.values());
}

function validateStudent(input: any): Student | null {
  const studentId = toSafeString(input?.studentId);
  const name = toSafeString(input?.name);
  const major = toSafeString(input?.major);
  if (!studentId || !name || !major) return null;
  return {
    studentId,
    name,
    major,
    createdAt: toSafeTimestamp(input?.createdAt),
  };
}

function validateChat(input: any): ChatMsg | null {
  const id = toSafeString(input?.id) || String(Date.now());
  const studentId = toSafeString(input?.studentId);
  const text = toSafeString(input?.text);
  const role = input?.role === 'model' ? 'model' : input?.role === 'user' ? 'user' : null;
  if (!studentId || !text || !role) return null;
  return {
    id,
    studentId,
    text,
    role,
    timestamp: toSafeTimestamp(input?.timestamp),
  };
}

function validateDiary(input: any): Diary | null {
  const id = toSafeString(input?.id) || String(Date.now());
  const studentId = toSafeString(input?.studentId);
  const content = toSafeString(input?.content);
  const summary = toSafeString(input?.summary);
  if (!studentId || !content) return null;
  return {
    id,
    studentId,
    content,
    summary,
    timestamp: toSafeTimestamp(input?.timestamp),
    emotion_score: clampScore(input?.emotion_score, 1, 10, 5),
    stress_keywords: ensureArray<string>(input?.stress_keywords)
      .map((item) => toSafeString(item))
      .filter(Boolean)
      .slice(0, 8),
    dimensions: input?.dimensions
      ? {
          anxiety: clampScore(input?.dimensions?.anxiety, 1, 10, 5),
          sadness: clampScore(input?.dimensions?.sadness, 1, 10, 5),
          peace: clampScore(input?.dimensions?.peace, 1, 10, 5),
          fatigue: clampScore(input?.dimensions?.fatigue, 1, 10, 5),
          confidence: clampScore(input?.dimensions?.confidence, 1, 10, 5),
        }
      : undefined,
  };
}

function validateAlert(input: any): Alert | null {
  const id = toSafeString(input?.id) || String(Date.now());
  const studentId = toSafeString(input?.studentId);
  if (!studentId) return null;
  const riskLevel = ['low', 'medium', 'high'].includes(input?.risk_level) ? input.risk_level : undefined;
  return {
    id,
    studentId,
    studentName: toSafeString(input?.studentName) || '未知学生',
    timestamp: toSafeTimestamp(input?.timestamp),
    trigger_text: toSafeString(input?.trigger_text),
    reason: toSafeString(input?.reason),
    status: input?.status === 'read' ? 'read' : 'unread',
    risk_level: riskLevel,
  };
}

function validateNote(input: any): CounselorNote | null {
  const id = toSafeString(input?.id) || String(Date.now());
  const studentId = toSafeString(input?.studentId);
  const content = toSafeString(input?.content);
  if (!studentId || !content) return null;
  return {
    id,
    studentId,
    content,
    timestamp: toSafeTimestamp(input?.timestamp),
  };
}

function sortByTimeDesc<T extends { timestamp?: number; createdAt?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = typeof a.timestamp === 'number' ? a.timestamp : a.createdAt || 0;
    const tb = typeof b.timestamp === 'number' ? b.timestamp : b.createdAt || 0;
    return tb - ta;
  });
}

function sanitizeImportPayload(payload: any): ExportPayload {
  const raw = payload?.version ? payload : {
    students: payload?.students,
    chats: payload?.chats,
    diaries: payload?.diaries,
    alerts: payload?.alerts,
    notes: payload?.notes,
  };

  return {
    version: '2.0.0',
    exportedAt: Date.now(),
    students: dedupeByKey(ensureArray<any>(raw.students).map(validateStudent).filter(Boolean) as Student[], (item) => item.studentId),
    chats: sortByTimeDesc(dedupeByKey(ensureArray<any>(raw.chats).map(validateChat).filter(Boolean) as ChatMsg[], (item) => item.id)).reverse(),
    diaries: sortByTimeDesc(dedupeByKey(ensureArray<any>(raw.diaries).map(validateDiary).filter(Boolean) as Diary[], (item) => item.id)),
    alerts: sortByTimeDesc(dedupeByKey(ensureArray<any>(raw.alerts).map(validateAlert).filter(Boolean) as Alert[], (item) => item.id)),
    notes: sortByTimeDesc(dedupeByKey(ensureArray<any>(raw.notes).map(validateNote).filter(Boolean) as CounselorNote[], (item) => item.id)),
  };
}

export const db = {
  getStudents: (): Student[] => ensureArray<Student>(store.get('sys_students')),
  setStudents: (data: Student[]) => store.set('sys_students', dedupeByKey(data, (item) => item.studentId)),
  addStudent: (data: Student) => {
    const all = db.getStudents().filter((item) => item.studentId !== data.studentId);
    db.setStudents(sortByTimeDesc([data, ...all]));
  },

  getChats: (): ChatMsg[] => ensureArray<ChatMsg>(store.get('sys_chats')),
  setChats: (data: ChatMsg[]) => store.set('sys_chats', dedupeByKey(data, (item) => item.id)),
  addChat: (data: ChatMsg) => db.setChats([...db.getChats(), data]),

  getDiaries: (): Diary[] => ensureArray<Diary>(store.get('sys_diaries')),
  setDiaries: (data: Diary[]) => store.set('sys_diaries', sortByTimeDesc(dedupeByKey(data, (item) => item.id))),
  addDiary: (data: Diary) => db.setDiaries([data, ...db.getDiaries()]),

  getAlerts: (): Alert[] => ensureArray<Alert>(store.get('sys_alerts')),
  setAlerts: (data: Alert[]) => store.set('sys_alerts', sortByTimeDesc(dedupeByKey(data, (item) => item.id))),
  addAlert: (data: Alert) => db.setAlerts([data, ...db.getAlerts()]),

  getNotes: (): CounselorNote[] => ensureArray<CounselorNote>(store.get('sys_notes')),
  setNotes: (data: CounselorNote[]) => store.set('sys_notes', sortByTimeDesc(dedupeByKey(data, (item) => item.id))),
  addNote: (data: CounselorNote) => db.setNotes([data, ...db.getNotes()]),

  exportData: () => {
    const payload: ExportPayload = {
      version: '2.0.0',
      exportedAt: Date.now(),
      students: db.getStudents(),
      chats: db.getChats(),
      diaries: db.getDiaries(),
      alerts: db.getAlerts(),
      notes: db.getNotes(),
    };
    return JSON.stringify(payload, null, 2);
  },

  importData: (jsonStr: string) => {
    try {
      const data = sanitizeImportPayload(JSON.parse(jsonStr));
      db.setStudents(data.students);
      db.setChats(data.chats);
      db.setDiaries(data.diaries);
      db.setAlerts(data.alerts);
      db.setNotes(data.notes);
      return true;
    } catch (e) {
      return false;
    }
  }
};
