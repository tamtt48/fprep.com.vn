import { parseAndRepairJson } from '@/lib/jsonRepair';

export type QuestionType = 'mcq' | 'tf' | 'saq' | 'matching';

export interface OptionItem {
  id: string;
  text: string;
}

export interface MatchingOptions {
  left: OptionItem[];
  right: OptionItem[];
}

/**
 * Kiểm tra đề thi có thuộc kỳ thi V-SAT (ĐH Cần Thơ) hay không.
 */
export function isVsatExam(exam?: { exam_type?: string; title?: string } | null): boolean {
  if (!exam) return false;
  if (exam.exam_type === 'vsat') return true;
  const title = (exam.title || '').toLowerCase();
  return title.includes('vsat') || title.includes('v-sat');
}

const HONOR_ROLL_ELIGIBLE_TYPES = new Set([
  'regular',
  'mid_term_1',
  'final_term_1',
  'mid_term_2',
  'final_term_2',
  'thptqg',
]);

const TIERING_ELIGIBLE_TYPES = new Set([
  'mid_term_1',
  'final_term_1',
  'mid_term_2',
  'final_term_2',
  'mid_term',
  'midterm',
  'midterm_1',
  'midterm_2',
  'final_term',
  'final',
  'final_1',
  'final_2',
  'thptqg',
  'thpt_qg',
  'thpt',
  'mock',
  'mock_exam',
]);

function matchesMidFinalOrMockKeyword(title: string): boolean {
  return (
    title.includes('thi thử') ||
    title.includes('thpt') ||
    title.includes('tốt nghiệp') ||
    title.includes('quốc gia') ||
    title.includes('mô phỏng') ||
    title.includes('giữa kỳ') ||
    title.includes('giữa kì') ||
    title.includes('45p') ||
    title.includes('45 phút') ||
    title.includes('1 tiết') ||
    title.includes('cuối kỳ') ||
    title.includes('cuối kì') ||
    title.includes('học kỳ') ||
    title.includes('học kì') ||
    /\bgk(?:1|2|ii|i)?\b/i.test(title) ||
    /\bck(?:1|2|ii|i)?\b/i.test(title) ||
    /\bhk(?:1|2|ii|i)?\b/i.test(title)
  );
}

const HONOR_ROLL_EXCLUDED_TYPES = new Set([
  'vsat',
  'dgnl',
  'topic',
  'lesson',
]);

function hasExcludedAbilityTestKeyword(title: string): boolean {
  return (
    title.includes('vsat') ||
    title.includes('v-sat') ||
    title.includes('đgnl') ||
    title.includes('đánh giá năng lực') ||
    title.includes('tsa') ||
    title.includes('hsa') ||
    title.includes('tư duy')
  );
}

/**
 * Kiểm tra đề thi có được tính vào bảng vinh danh học sinh hay không.
 * Chỉ tính: Kiểm tra thường xuyên, Giữa kỳ, Cuối kỳ và Đề thi thử (THPTQG).
 * Không tính: Luyện theo chủ đề/bài học, VSAT và Đánh giá năng lực (ĐGNL/TSA).
 */
export function isHonorRollEligibleExam(
  exam?: { exam_type?: string | null; title?: string | null; lesson_id?: string | null } | null
): boolean {
  if (!exam) return false;

  const rawType = (exam.exam_type || '').toLowerCase().trim();
  const title = (exam.title || '').toLowerCase();

  if (HONOR_ROLL_EXCLUDED_TYPES.has(rawType)) return false;
  if (hasExcludedAbilityTestKeyword(title)) {
    return false;
  }

  if (HONOR_ROLL_ELIGIBLE_TYPES.has(rawType)) return true;
  if (exam.lesson_id) return false;
  if (rawType === 'test') return true;

  return (
    title.includes('thpt') ||
    title.includes('tốt nghiệp') ||
    title.includes('quốc gia') ||
    title.includes('thi thử') ||
    title.includes('giữa kỳ') ||
    title.includes('giữa kì') ||
    title.includes('gki') ||
    title.includes('gk ') ||
    title.includes('gk1') ||
    title.includes('gk2') ||
    title.includes('cuối kỳ') ||
    title.includes('cuối kì') ||
    title.includes('cki') ||
    title.includes('ck ') ||
    title.includes('ck1') ||
    title.includes('ck2') ||
    title.includes('học kỳ') ||
    title.includes('học kì') ||
    title.includes('hk1') ||
    title.includes('hk2') ||
    title.includes('hk ') ||
    title.includes('thường xuyên') ||
    title.includes('15p') ||
    title.includes('15 phút') ||
    title.includes('10p') ||
    title.includes('miệng') ||
    title.includes('45p') ||
    title.includes('45 phút') ||
    title.includes('1 tiết')
  );
}

/**
 * Kiểm tra đề thi có được tính vào phân tầng năng lực học sinh hay không.
 * Chỉ tính: Giữa kỳ, Cuối kỳ và Đề thi thử (THPTQG).
 * Không tính: Kiểm tra thường xuyên, Luyện theo chủ đề/bài học, VSAT và ĐGNL/TSA.
 */
export function isTieringEligibleExam(
  exam?: { exam_type?: string | null; title?: string | null; lesson_id?: string | null } | null
): boolean {
  if (!exam) return false;

  const rawType = (exam.exam_type || '').toLowerCase().trim();
  const title = (exam.title || '').toLowerCase();

  if (HONOR_ROLL_EXCLUDED_TYPES.has(rawType) || rawType === 'regular') return false;
  if (hasExcludedAbilityTestKeyword(title)) return false;

  if (TIERING_ELIGIBLE_TYPES.has(rawType)) return true;
  if (exam.lesson_id) return false;

  const matchesMidFinalOrMockTitle = matchesMidFinalOrMockKeyword(title);

  if (rawType === 'test') {
    return matchesMidFinalOrMockTitle;
  }

  return matchesMidFinalOrMockTitle;
}

/**
 * Làm sạch và giải mã đệ quy các tầng JSON stringified lồng nhau cho nội dung phương án.
 */
export function cleanOptionText(raw: any): string {
  if (raw === null || raw === undefined) return '';
  let cur: any = raw;

  let objectDepth = 0;
  while (typeof cur === 'object' && cur !== null && objectDepth < 12) {
    if (cur.text !== undefined) cur = cur.text;
    else if (cur.content !== undefined) cur = cur.content;
    else if (cur.label !== undefined) cur = cur.label;
    else break;
    objectDepth++;
  }

  let stringDepth = 0;
  while (typeof cur === 'string' && stringDepth < 12) {
    const trimmed = cur.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === 'object' && parsed !== null) {
          cur = Array.isArray(parsed)
            ? (parsed.length > 0 ? parsed[0] : '')
            : (parsed.text ?? parsed.content ?? parsed.label ?? parsed);
          stringDepth++;
          continue;
        }
      } catch {
        try {
          const repaired = parseAndRepairJson(trimmed);
          if (typeof repaired === 'object' && repaired !== null) {
            cur = (repaired as any).text ?? (repaired as any).content ?? (repaired as any).label ?? repaired;
            stringDepth++;
            continue;
          }
        } catch {}
        break;
      }
    }
    break;
  }

  if (typeof cur === 'object' && cur !== null) {
    cur = (cur as any).text ?? (cur as any).content ?? (cur as any).label ?? '';
  }

  return typeof cur === 'string' ? cur : String(cur ?? '');
}

/**
 * Chuẩn hóa 1 phần tử phương án (tránh bọc JSON lồng nhau khi lưu/tải lại từ Postgres text[]).
 */
export function normalizeOptionItem(opt: any, fallbackId: string, lowercaseId = false): OptionItem {
  let obj: any = opt;
  if (typeof opt === 'string') {
    const trimmed = opt.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        obj = JSON.parse(trimmed);
      } catch {
        try {
          obj = parseAndRepairJson(trimmed);
        } catch {
          obj = opt;
        }
      }
    }
  }
  const rawId = obj && typeof obj === 'object' && obj.id ? String(obj.id) : fallbackId;
  return {
    id: lowercaseId ? rawId.toLowerCase() : rawId.toUpperCase(),
    text: cleanOptionText(obj),
  };
}

function unwrapItemObject(item: any): any {
  if (item && typeof item === 'object') return item;
  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        try {
          return parseAndRepairJson(trimmed);
        } catch {
          return item;
        }
      }
    }
  }
  return item;
}

/**
 * Kiểm tra dữ liệu options có phải dạng ghép nối (object { left, right } hoặc mảng có trường side) hay không.
 */
export function isMatchingOptionsData(rawOptions: any): boolean {
  if (!rawOptions) return false;
  let obj: any = rawOptions;
  if (typeof obj === 'string') {
    try {
      obj = parseAndRepairJson(obj);
    } catch {
      return false;
    }
  }
  if (Array.isArray(obj)) {
    const unwrapped = obj.map(unwrapItemObject);
    const hasSide = unwrapped.some((item: any) => item && typeof item === 'object' && (item.side === 'left' || item.side === 'right'));
    if (hasSide) return true;
    const hasNumericLeft = unwrapped.some((item: any) => item && typeof item === 'object' && /^\d+$/.test(String(item.id || '').trim()));
    const hasAlphaRight = unwrapped.some((item: any) => item && typeof item === 'object' && /^[A-Z]$/i.test(String(item.id || '').trim()));
    return hasNumericLeft && hasAlphaRight;
  }
  if (typeof obj === 'object' && obj !== null) {
    return (
      Array.isArray(obj.left) ||
      Array.isArray(obj.right) ||
      Array.isArray(obj.column_a) ||
      Array.isArray(obj.column_b) ||
      Array.isArray(obj.columnA) ||
      Array.isArray(obj.columnB) ||
      Array.isArray(obj.cot_trai) ||
      Array.isArray(obj.cot_phai)
    );
  }
  return false;
}

/**
 * Chuẩn hóa dữ liệu 2 cột (left: 1..N, right: A..Z) cho câu hỏi ghép nối (matching).
 * Hỗ trợ cả định dạng Object { left, right } và Array [{ side, id, text }] lưu trong DB.
 */
export function parseMatchingOptions(rawOptions: any): MatchingOptions {
  if (!rawOptions) return { left: [], right: [] };

  let obj: any = rawOptions;
  if (typeof obj === 'string') {
    try {
      obj = parseAndRepairJson(obj);
    } catch {
      return { left: [], right: [] };
    }
  }

  if (!obj || typeof obj !== 'object') {
    return { left: [], right: [] };
  }

  let rawLeft: any[] = [];
  let rawRight: any[] = [];

  if (Array.isArray(obj)) {
    const unwrapped = obj.map(unwrapItemObject);
    const hasSide = unwrapped.some((item: any) => item && typeof item === 'object' && (item.side === 'left' || item.side === 'right'));
    if (hasSide) {
      rawLeft = unwrapped.filter((item: any) => item && typeof item === 'object' && item.side === 'left');
      rawRight = unwrapped.filter((item: any) => item && typeof item === 'object' && item.side === 'right');
    } else {
      rawLeft = unwrapped.filter((item: any) => item && typeof item === 'object' && /^\d+$/.test(String(item.id || '').trim()));
      rawRight = unwrapped.filter((item: any) => item && typeof item === 'object' && /^[A-Z]$/i.test(String(item.id || '').trim()));
    }
  } else {
    rawLeft = Array.isArray(obj.left)
      ? obj.left
      : Array.isArray(obj.column_a)
        ? obj.column_a
        : Array.isArray(obj.columnA)
          ? obj.columnA
          : Array.isArray(obj.cot_trai)
            ? obj.cot_trai
            : Array.isArray(obj.items)
              ? obj.items
              : [];

    rawRight = Array.isArray(obj.right)
      ? obj.right
      : Array.isArray(obj.column_b)
        ? obj.column_b
        : Array.isArray(obj.columnB)
          ? obj.columnB
          : Array.isArray(obj.cot_phai)
            ? obj.cot_phai
            : Array.isArray(obj.choices)
              ? obj.choices
              : [];
  }

  const rightLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let left: OptionItem[] = rawLeft.map((item: any, idx: number) => {
    if (typeof item === 'object' && item !== null) {
      return {
        id: String(item.id ?? idx + 1).trim(),
        text: cleanOptionText(item.text ?? item.content ?? item.label ?? '')
      };
    }
    return {
      id: String(idx + 1),
      text: cleanOptionText(item)
    };
  });

  let right: OptionItem[] = rawRight.map((item: any, idx: number) => {
    if (typeof item === 'object' && item !== null) {
      return {
        id: String(item.id ?? rightLetters[idx] ?? String(idx + 1)).trim().toUpperCase(),
        text: cleanOptionText(item.text ?? item.content ?? item.label ?? '')
      };
    }
    return {
      id: rightLetters[idx] || String(idx + 1),
      text: cleanOptionText(item)
    };
  });

  // Nếu cột trái và cột phải bị đảo ngược (VD: cột trái có >4 giá trị ngắn và cột phải có 4 mệnh đề dài hơn)
  // thì tự động hoán đổi và đánh số lại 1..N (trái) và A..Z (phải) chuẩn V-SAT
  if (left.length > right.length && right.length > 0) {
    const avgLeftLen = left.reduce((s, it) => s + it.text.length, 0) / left.length;
    const avgRightLen = right.reduce((s, it) => s + it.text.length, 0) / right.length;
    if (avgRightLen >= avgLeftLen || left[0]?.id !== '1') {
      const origLeft = left;
      const origRight = right;
      left = origRight.map((it, idx) => ({ id: String(idx + 1), text: it.text }));
      right = origLeft.map((it, idx) => ({ id: rightLetters[idx] || String(idx + 1), text: it.text }));
    }
  }

  return { left, right };
}

/**
 * Chuyển đổi options ghép nối sang mảng JSON chuẩn để lưu an toàn vào cột JSONB của Postgres
 * (tránh lỗi "expected JSON array" nếu DB có ràng buộc options là JSON array).
 */
export function serializeMatchingOptionsToArray(
  rawOptions: any
): { side: 'left' | 'right'; id: string; text: string }[] {
  const { left, right } = parseMatchingOptions(rawOptions);
  return [
    ...left.map(item => ({ side: 'left' as const, id: item.id, text: item.text })),
    ...right.map(item => ({ side: 'right' as const, id: item.id, text: item.text }))
  ];
}

/**
 * Kiểm tra correct_answer có dạng ghép cặp { "1": "A", "2": "B", ... } hay không.
 */
export function isMatchingAnswerData(rawAnswer: any): boolean {
  const parsed = parseMatchingAnswer(rawAnswer);
  const entries = Object.entries(parsed);
  if (entries.length === 0) return false;
  return entries.every(([k, v]) => /^\d+$/.test(k) && /^[A-Z]$/.test(v));
}

/**
 * Chuẩn hóa đáp án ghép nối về dạng { "1": "A", "2": "B", ... }.
 */
export function parseMatchingAnswer(rawAnswer: any): Record<string, string> {
  if (!rawAnswer) return {};
  let obj: any = rawAnswer;

  if (typeof obj === 'string') {
    try {
      obj = parseAndRepairJson(obj);
    } catch {
      return {};
    }
  }

  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {};
  }

  const normalized: Record<string, string> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (typeof v === 'boolean') return;
    const cleanKey = String(k).trim();
    const cleanVal = String(v ?? '').trim().toUpperCase();
    if (cleanKey && cleanVal && cleanVal !== 'TRUE' && cleanVal !== 'FALSE') {
      normalized[cleanKey] = cleanVal;
    }
  });
  return normalized;
}

/**
 * Lấy danh sách câu hỏi của một đề thi theo đúng thứ tự chuẩn (order_index tăng dần).
 * Nếu truyền examId thì lọc đúng câu hỏi thuộc đề đó trước khi sắp xếp.
 * Giữ nguyên thứ tự gốc khi thiếu order_index hoặc hai câu có cùng order_index (stable sort).
 */
export function getExamQuestionsInOrder<T extends { exam_id?: string | null; order_index?: number | null }>(
  questions: T[] | null | undefined,
  examId?: string | null
): T[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];
  const filtered = examId
    ? questions.filter(q => q.exam_id === examId)
    : questions;

  const parseOrder = (val: unknown): number | null => {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isFinite(num) && num >= 0 ? num : null;
  };

  return filtered
    .map((item, idx) => ({ item, idx, order: parseOrder(item.order_index) }))
    .sort((a, b) => {
      if (a.order !== null && b.order !== null && a.order !== b.order) {
        return a.order - b.order;
      }
      if (a.order !== null && b.order === null) return -1;
      if (a.order === null && b.order !== null) return 1;
      return a.idx - b.idx;
    })
    .map(entry => entry.item);
}

/**
 * Chuẩn hoá và nhận diện loại câu hỏi (mcq | tf | saq | matching) dùng chung cho cả Server và Client.
 */
export function resolveQuestionType(q: {
  question_type?: string | null;
  type?: string | null;
  options?: any;
  correct_answer?: any;
  content?: string | null;
}): QuestionType {
  const declaredType = q.question_type || q.type;
  if (declaredType === 'matching') return 'matching';

  let rawOpts: any = q.options;
  if (typeof rawOpts === 'string') {
    try { rawOpts = parseAndRepairJson(rawOpts); } catch {}
  }
  if (isMatchingOptionsData(rawOpts) || isMatchingAnswerData(q.correct_answer)) {
    return 'matching';
  }

  if (declaredType === 'tf' || declaredType === 'saq') return declaredType;

  const contentLower = (q.content || '').toLowerCase();
  const isTfByContent =
    contentLower.includes('đúng hoặc sai') ||
    contentLower.includes('đúng sai') ||
    contentLower.includes('tính đúng/sai') ||
    contentLower.includes('tính đúng sai') ||
    contentLower.includes('xét tính đúng') ||
    contentLower.includes('mệnh đề sau');

  if (declaredType === 'mcq') {
    const hasOptionsArray = Array.isArray(rawOpts) && rawOpts.length > 0;
    if (!hasOptionsArray) return 'saq';
    if (isTfByContent) return 'tf';
    return 'mcq';
  }

  if (isTfByContent) return 'tf';

  if (typeof q.correct_answer === 'object' && q.correct_answer !== null && !Array.isArray(q.correct_answer)) {
    return 'tf';
  }
  if (typeof q.correct_answer === 'string') {
    try {
      const parsedCa = parseAndRepairJson(q.correct_answer);
      if (typeof parsedCa === 'object' && parsedCa !== null && !Array.isArray(parsedCa)) return 'tf';
    } catch {}
  }

  const hasOptionsArray = Array.isArray(rawOpts) && rawOpts.length > 0;
  if (!hasOptionsArray) return 'saq';
  return 'mcq';
}
