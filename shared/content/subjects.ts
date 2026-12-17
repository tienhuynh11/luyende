import type { SubjectMeta } from '../types.js';

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'toan',
    name: 'Toán học',
    shortName: 'Toán',
    description: 'Đại số, Số học & Hình học THCS theo chương trình GDPT 2018',
    icon: '∑',
    color: '#1f5f4f',
    available: true,
  },
  {
    id: 'ngu-van',
    name: 'Ngữ văn',
    shortName: 'Văn',
    description: 'Đọc hiểu văn bản, Tiếng Việt & Làm văn (sắp bổ sung)',
    icon: '文',
    color: '#9a4d32',
    available: false,
  },
  {
    id: 'tieng-anh',
    name: 'Tiếng Anh',
    shortName: 'Anh',
    description: 'Ngữ pháp, Từ vựng, Giao tiếp & Viết lại câu THCS',
    icon: 'Aa',
    color: '#2b598a',
    available: true,
  },
  {
    id: 'khtn',
    name: 'Khoa học tự nhiên',
    shortName: 'KHTN',
    description: 'Vật lí, Hóa học & Sinh học tích hợp THCS (sắp bổ sung)',
    icon: '⚛',
    color: '#5a438c',
    available: false,
  },
  {
    id: 'ls-dl',
    name: 'Lịch sử & Địa lí',
    shortName: 'Sử - Địa',
    description: 'Lịch sử và Địa lí THCS theo GDPT 2018 (sắp bổ sung)',
    icon: '✦',
    color: '#8c6219',
    available: false,
  },
  {
    id: 'cong-nghe',
    name: 'Công nghệ',
    shortName: 'CN',
    description: 'Bản vẽ kĩ thuật, Bản vẽ nhà & Vật liệu cơ khí THCS',
    icon: '△',
    color: '#4d5a1e',
    available: true,
  },
];

export function getSubjectMeta(id: string): SubjectMeta | undefined {
  return SUBJECTS.find((s) => s.id === id);
}
