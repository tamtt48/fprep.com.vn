import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin, verifySessionToken } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const STAFF_ROLES = new Set(['teacher', 'head_of_department', 'admin']);

export async function GET(request: Request, context: RouteContext) {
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

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Lỗi máy chủ cơ sở dữ liệu' }, { status: 500 });
    }

    const isStaff = STAFF_ROLES.has(String(payload.role || '').trim());
    if (!isStaff) {
      const { data: existingResult } = await supabaseAdmin
        .from('exam_results')
        .select('id')
        .eq('exam_id', examId)
        .eq('student_id', String(payload.sub))
        .limit(1)
        .maybeSingle();

      if (!existingResult) {
        return NextResponse.json(
          { error: 'Bạn cần hoàn thành và nộp bài trước khi xem đáp án.' },
          { status: 403 }
        );
      }
    }

    const { data: questions, error } = await supabaseAdmin
      .from('questions')
      .select('id, correct_answer, correct_option_index, explanation')
      .eq('exam_id', examId)
      .order('order_index', { ascending: true });

    if (error) {
      return NextResponse.json({ error: 'Không thể tải đáp án' }, { status: 500 });
    }

    const answersKey = (questions || []).map(q => ({
      id: q.id,
      correct_answer: q.correct_answer,
      correct_option_index: q.correct_option_index,
      explanation: q.explanation || '',
    }));

    return NextResponse.json({ success: true, answersKey });
  } catch (err: any) {
    console.error('[ExamReview API Error]:', err);
    return NextResponse.json({ error: err?.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
