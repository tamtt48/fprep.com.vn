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

/**
 * Làm sạch và giải mã đệ quy các tầng JSON stringified lồng nhau cho nội dung phương án.
 */
export function cleanOptionText(raw: any): string {
  if (raw === null || raw === undefined) return '';
  let cur: any = raw;

  let objectDepth = 0;
  while (typeof cur === 'object' && cur !== null && objectDepth < 5) {
    if (cur.text !== undefined) cur = cur.text;
    else if (cur.content !== undefined) cur = cur.content;
    else if (cur.label !== undefined) cur = cur.label;
    else break;
    objectDepth++;
  }

  let stringDepth = 0;
  while (typeof cur === 'string' && stringDepth < 5) {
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
 * Chuẩn hóa dữ liệu 2 cột (left: 1..N, right: A..Z) cho câu hỏi ghép nối (matching).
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

  const rawLeft = Array.isArray(obj.left)
    ? obj.left
    : Array.isArray(obj.column_a)
      ? obj.column_a
      : Array.isArray(obj.items)
        ? obj.items
        : [];

  const rawRight = Array.isArray(obj.right)
    ? obj.right
    : Array.isArray(obj.column_b)
      ? obj.column_b
      : Array.isArray(obj.choices)
        ? obj.choices
        : [];

  const left: OptionItem[] = rawLeft.map((item: any, idx: number) => {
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

  const rightLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const right: OptionItem[] = rawRight.map((item: any, idx: number) => {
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

  return { left, right };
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
    const cleanKey = String(k).trim();
    const cleanVal = String(v ?? '').trim().toUpperCase();
    if (cleanKey && cleanVal) {
      normalized[cleanKey] = cleanVal;
    }
  });
  return normalized;
}
