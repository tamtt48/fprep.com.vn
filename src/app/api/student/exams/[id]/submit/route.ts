import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin, verifySessionToken } from '@/lib/supabase';
import { getExamQuestionsInOrder, isVsatExam, resolveQuestionType } from '@/lib/examUtils';
import { gradeExamQuestions } from '@/lib/examGrading';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const DUPLICATE_WINDOW_MS = 10_000;

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id: examId } = await context.params;
    if (!examId) {
      return NextResponse.json({ error: 'Thiếu mã đề thi' }, { status: 400 });
    }

    const authHeader = request.headers.get('authorization') || '';
    let token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      const cookieStore = await cookies();
      token = cookieStore.get('supabase-jwt')?.value || '';
    }
    if (!token) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const payload = verifySessionToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    const studentId = String(payload.sub);

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Lỗi máy chủ cơ sở dữ liệu' }, { status: 500 });
    }

    // Chỉ lấy answers và time_spent_seconds — BỎ QUA mọi điểm số/correct_answers do client gửi
    const body = await request.json().catch(() => ({}));
    const rawAnswers = body?.answers;
    const answers: Record<string, any> =
      rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers) ? rawAnswers : {};
    const rawTimeSpent = Number(body?.time_spent_seconds);
    const timeSpentSeconds = Number.isFinite(rawTimeSpent) && rawTimeSpent >= 0 ? Math.round(rawTimeSpent) : 0;

    // Đọc đề thi và đáp án từ cơ sở dữ liệu
    const [{ data: exam }, { data: rawQuestions, error: qErr }] = await Promise.all([
      supabaseAdmin.from('exams').select('id, title, exam_type, duration_minutes').eq('id', examId).maybeSingle(),
      supabaseAdmin.from('questions').select('*').eq('exam_id', examId).order('order_index', { ascending: true }),
    ]);

    if (!exam) {
      return NextResponse.json({ error: 'Không tìm thấy đề thi' }, { status: 404 });
    }
    if (qErr) {
      return NextResponse.json({ error: 'Không thể tải câu hỏi đề thi' }, { status: 500 });
    }

    const questions = getExamQuestionsInOrder(rawQuestions || []);
    const isVsat = isVsatExam(exam) || questions.some(q => resolveQuestionType(q) === 'matching');

    const graded = gradeExamQuestions(questions, answers, isVsat);
    const maxDurationSeconds = Math.max(60, (Number(exam.duration_minutes) || 45) * 60);
    const safeTimeSpent = Math.min(timeSpentSeconds, maxDurationSeconds);

    // Chống nộp trùng khi bấm hai lần trong vòng 10 giây
    const { data: recentExisting } = await supabaseAdmin
      .from('exam_results')
      .select('id, score, correct_answers, total_questions, time_spent_seconds, created_at')
      .eq('student_id', studentId)
      .eq('exam_id', examId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    let savedRecord = recentExisting;
    const isRecentDuplicate =
      recentExisting?.created_at &&
      Date.now() - new Date(recentExisting.created_at).getTime() < DUPLICATE_WINDOW_MS &&
      Number(recentExisting.score) === graded.score &&
      Number(recentExisting.correct_answers) === graded.correctCount;

    if (!isRecentDuplicate) {
      const insertPayload: Record<string, any> = {
        student_id: studentId,
        exam_id: examId,
        score: graded.score,
        correct_answers: graded.correctCount,
        total_questions: graded.totalCount,
        time_spent_seconds: safeTimeSpent,
        answers,
      };

      let insertRes = await supabaseAdmin
        .from('exam_results')
        .insert(insertPayload)
        .select('id, score, correct_answers, total_questions, time_spent_seconds, created_at')
        .single();

      // Giữ cơ chế dự phòng khi bảng exam_results thiếu cột answers
      if (
        insertRes.error &&
        (insertRes.error.message?.includes('answers') || insertRes.error.message?.includes('schema cache'))
      ) {
        const { answers: _unused, ...fallbackPayload } = insertPayload;
        insertRes = await supabaseAdmin
          .from('exam_results')
          .insert(fallbackPayload)
          .select('id, score, correct_answers, total_questions, time_spent_seconds, created_at')
          .single();
      }

      if (insertRes.error) {
        console.error('[ExamSubmit] Insert error:', insertRes.error);
        return NextResponse.json({ error: 'Không thể lưu kết quả bài làm' }, { status: 500 });
      }
      savedRecord = insertRes.data;
    }

    const answersKey = questions.map(q => ({
      id: q.id,
      correct_answer: q.correct_answer,
      correct_option_index: q.correct_option_index,
      explanation: q.explanation || '',
    }));

    return NextResponse.json({
      success: true,
      duplicate: Boolean(isRecentDuplicate),
      result: {
        id: savedRecord?.id || null,
        score: graded.score,
        correctCount: graded.correctCount,
        totalCount: graded.totalCount,
        timeSpent: safeTimeSpent,
        part1Correct: graded.part1Score,
        part2Correct: graded.part2Score,
        part3Correct: graded.part3Score,
        created_at: savedRecord?.created_at || new Date().toISOString(),
      },
      answersKey,
    });
  } catch (err: any) {
    console.error('[ExamSubmit API Error]:', err);
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ khi nộp bài' }, { status: 500 });
  }
}
