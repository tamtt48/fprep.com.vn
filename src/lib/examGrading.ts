import { parseAndRepairJson } from '@/lib/jsonRepair';
import {
  OptionItem,
  QuestionType,
  normalizeOptionItem,
  parseMatchingAnswer,
  parseMatchingOptions,
  resolveQuestionType,
} from '@/lib/examUtils';

export interface GradableQuestion {
  id: string;
  content?: string | null;
  question_type?: QuestionType | string | null;
  type?: QuestionType | string | null;
  options?: any;
  correct_option_index?: number | null;
  correct_answer?: any;
  points?: number | string | null;
}

export interface QuestionGradingDetail {
  id: string;
  questionType: QuestionType;
  maxPoints: number;
  earnedPoints: number;
  isFullyCorrect: boolean;
}

export interface ExamGradingResult {
  earnedPoints: number;
  totalMaxScore: number;
  score: number;
  correctCount: number;
  totalCount: number;
  part1Score: number;
  part2Score: number;
  part3Score: number;
  questionResults: QuestionGradingDetail[];
}

function parseTfSubKeys(rawOptions: any): string[] {
  let opts: any = rawOptions;
  if (typeof opts === 'string') {
    try { opts = parseAndRepairJson(opts); } catch { return ['a', 'b', 'c', 'd']; }
  }
  if (!Array.isArray(opts) || opts.length === 0) return ['a', 'b', 'c', 'd'];
  const defaultKeys = ['a', 'b', 'c', 'd'];
  const items: OptionItem[] = opts.map((opt, idx) =>
    normalizeOptionItem(opt, defaultKeys[idx] || String(idx + 1), true)
  );
  return items.map(o => o.id.toLowerCase());
}

/**
 * Hàm thuần chấm điểm bài thi theo đúng quy tắc chuẩn Bộ GD&ĐT (thang 10) và V-SAT (thang 150).
 * Giữ nguyên toàn bộ quy tắc:
 * - MCQ: đúng = đủ điểm câu, cộng part1Score
 * - TF: đúng 4 ý = 100% (+correctCount), 3 ý = 50%, 2 ý = 25%, 1 ý = 10%, 0 ý = 0%, cộng part2Score
 * - Matching: đúng đủ cặp = 100% (+correctCount), đúng một phần = tỷ lệ matchedPairs/totalPairs, cộng part3Score
 * - SAQ: chuẩn hoá dấu phẩy thành dấu chấm, trim, lowercase, cộng part3Score
 */
export function gradeExamQuestions(
  questions: GradableQuestion[],
  answers: Record<string, any> | null | undefined,
  isVsat: boolean
): ExamGradingResult {
  const safeAnswers = answers && typeof answers === 'object' ? answers : {};

  let earnedPoints = 0;
  let correctCount = 0;
  let part1Score = 0;
  let part2Score = 0;
  let part3Score = 0;
  let totalMaxScore = 0;
  const questionResults: QuestionGradingDetail[] = [];

  for (const q of questions) {
    const qType = resolveQuestionType(q);
    const parsedPoints =
      q.points !== undefined && q.points !== null && !Number.isNaN(Number(q.points)) && Number(q.points) > 0
        ? Number(q.points)
        : isVsat
        ? 6
        : qType === 'tf' || qType === 'matching'
        ? 1.0
        : qType === 'saq'
        ? 0.5
        : 0.25;

    totalMaxScore += parsedPoints;
    const userAns = safeAnswers[q.id];

    if (userAns === undefined || userAns === null) {
      questionResults.push({
        id: q.id,
        questionType: qType,
        maxPoints: parsedPoints,
        earnedPoints: 0,
        isFullyCorrect: false,
      });
      continue;
    }

    let qEarned = 0;
    let isFullyCorrect = false;

    if (qType === 'mcq') {
      const correctOpt = q.correct_answer
        ? String(q.correct_answer).toUpperCase().trim()
        : q.correct_option_index !== undefined && q.correct_option_index !== null
        ? ['A', 'B', 'C', 'D'][q.correct_option_index]
        : 'A';

      if (String(userAns).toUpperCase().trim() === correctOpt) {
        qEarned = parsedPoints;
        isFullyCorrect = true;
        correctCount++;
        part1Score += qEarned;
      }
    } else if (qType === 'tf') {
      let correctTarget: Record<string, boolean> = {};
      if (typeof q.correct_answer === 'object' && q.correct_answer !== null) {
        correctTarget = q.correct_answer;
      } else if (typeof q.correct_answer === 'string') {
        try {
          correctTarget = JSON.parse(q.correct_answer);
        } catch {}
      }

      const subKeys = parseTfSubKeys(q.options);
      let matchingSubs = 0;
      if (typeof userAns === 'object' && userAns !== null) {
        for (const k of subKeys) {
          if (userAns[k] === correctTarget[k]) matchingSubs++;
        }
      }

      if (matchingSubs === 4) {
        qEarned = parsedPoints * 1.0;
        isFullyCorrect = true;
        correctCount++;
      } else if (matchingSubs === 3) {
        qEarned = parsedPoints * 0.5;
      } else if (matchingSubs === 2) {
        qEarned = parsedPoints * 0.25;
      } else if (matchingSubs === 1) {
        qEarned = parsedPoints * 0.1;
      }
      part2Score += qEarned;
    } else if (qType === 'matching') {
      const mOpts = parseMatchingOptions(q.options);
      const correctTarget = parseMatchingAnswer(q.correct_answer);
      const totalPairs = mOpts.left.length || Object.keys(correctTarget).length;
      if (totalPairs > 0 && typeof userAns === 'object' && userAns !== null) {
        let matchedPairs = 0;
        mOpts.left.forEach(item => {
          if (String(userAns[item.id] || '').toUpperCase().trim() === (correctTarget[item.id] || '')) {
            matchedPairs++;
          }
        });
        if (matchedPairs === totalPairs) {
          qEarned = parsedPoints;
          isFullyCorrect = true;
          correctCount++;
          part3Score += qEarned;
        } else if (matchedPairs > 0) {
          qEarned = parsedPoints * (matchedPairs / totalPairs);
          part3Score += qEarned;
        }
      }
    } else if (qType === 'saq') {
      const cleanUser = String(userAns).trim().replace(/,/g, '.').toLowerCase();
      const cleanCorrect = String(q.correct_answer || '').trim().replace(/,/g, '.').toLowerCase();
      if (cleanUser !== '' && cleanUser === cleanCorrect) {
        qEarned = parsedPoints;
        isFullyCorrect = true;
        correctCount++;
        part3Score += qEarned;
      }
    }

    earnedPoints += qEarned;
    questionResults.push({
      id: q.id,
      questionType: qType,
      maxPoints: parsedPoints,
      earnedPoints: qEarned,
      isFullyCorrect,
    });
  }

  const totalCount = questions.length;
  const maxScoreScale = isVsat ? 150 : 10;
  const score =
    totalMaxScore > 0
      ? Math.round((earnedPoints / totalMaxScore) * maxScoreScale * 100) / 100
      : 0;

  return {
    earnedPoints,
    totalMaxScore,
    score,
    correctCount,
    totalCount,
    part1Score,
    part2Score,
    part3Score,
    questionResults,
  };
}
