import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin, getSupabaseServerClient, JWT_SECRET } from '@/lib/supabase';
import jwt from 'jsonwebtoken';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const LEARNING_PLAN_ACTION = 'UPDATE_STUDENT_LEARNING_PLAN';

export type PersonalPlanStatus = 'pending' | 'in_progress' | 'completed';

export interface PersonalPlanItem {
  id: string;
  title: string;
  subject_id: string | null;
  subject_name: string;
  due_date: string | null;
  note: string;
  status: PersonalPlanStatus;
  created_at: string;
  updated_at: string;
  self_confirmed_at: string | null;
  source_href?: string | null;
}

const VALID_STATUSES = new Set<PersonalPlanStatus>(['pending', 'in_progress', 'completed']);

function sanitizePlanItems(raw: unknown): PersonalPlanItem[] {
  if (!Array.isArray(raw)) return [];
  const nowIso = new Date().toISOString();

  return raw
    .slice(0, 60)
    .map((entry: any, idx: number): PersonalPlanItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const title = String(entry.title ?? '').trim().slice(0, 200);
      if (!title) return null;

      const rawStatus = String(entry.status ?? 'pending') as PersonalPlanStatus;
      const status: PersonalPlanStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'pending';

      const idRaw = String(entry.id ?? '').trim().slice(0, 80);
      const id = idRaw || `goal-${Date.now()}-${idx}`;

      const subject_id =
        typeof entry.subject_id === 'string' && entry.subject_id.trim()
          ? entry.subject_id.trim().slice(0, 80)
          : null;

      const subject_name = String(entry.subject_name ?? 'Chung').trim().slice(0, 100) || 'Chung';

      const due_date =
        typeof entry.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.due_date.trim())
          ? entry.due_date.trim()
          : null;

      const note = String(entry.note ?? '').trim().slice(0, 400);

      const created_at =
        typeof entry.created_at === 'string' && entry.created_at.trim()
          ? entry.created_at.trim()
          : nowIso;

      const updated_at = nowIso;

      const self_confirmed_at =
        status === 'completed'
          ? typeof entry.self_confirmed_at === 'string' && entry.self_confirmed_at.trim()
            ? entry.self_confirmed_at.trim()
            : nowIso
          : null;

      const source_href =
        typeof entry.source_href === 'string' && entry.source_href.trim().startsWith('/')
          ? entry.source_href.trim().slice(0, 240)
          : null;

      return {
        id,
        title,
        subject_id,
        subject_name,
        due_date,
        note,
        status,
        created_at,
        updated_at,
        self_confirmed_at,
        source_href,
      };
    })
    .filter((item): item is PersonalPlanItem => item !== null);
}

async function getAuthenticatedStudent(request?: Request) {
  const cookieStore = await cookies();
  let token = cookieStore.get('supabase-jwt')?.value || '';

  if (!token && request) {
    const authHeader = request.headers.get('authorization') || '';
    token = authHeader.replace(/^Bearer\s+/i, '');
  }

  if (!token) return null;

  let decoded: any = null;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    decoded = jwt.decode(token);
  }

  if (!decoded || !decoded.sub) return null;

  const studentId = String(decoded.sub);
  const studentEmail = String(decoded.email || '').trim().toLowerCase();

  const db = supabaseAdmin || (await getSupabaseServerClient());
  let actualStudentId = studentId;

  if (studentEmail && db) {
    const { data: profile } = await db
      .from('profiles')
      .select('id')
      .eq('email', studentEmail)
      .maybeSingle();

    if (profile?.id) {
      actualStudentId = profile.id;
    }
  }

  return { studentId, actualStudentId, db };
}

async function readLatestPlanItems(db: any, actualStudentId: string, studentId: string): Promise<PersonalPlanItem[]> {
  try {
    const { data: logs } = await db
      .from('audit_logs')
      .select('new_values, created_at')
      .eq('target_table', 'student_details')
      .eq('action', LEARNING_PLAN_ACTION)
      .or(`target_id.eq.${actualStudentId},target_id.eq.${studentId}`)
      .order('created_at', { ascending: false })
      .limit(1);

    const latest = logs?.[0]?.new_values;
    if (latest && typeof latest === 'object' && Array.isArray(latest.items)) {
      return sanitizePlanItems(latest.items);
    }
  } catch (err) {
    console.warn('[StudentLearningPlan] Error reading audit_logs:', err);
  }
  return [];
}

export async function GET(request: Request) {
  try {
    const auth = await getAuthenticatedStudent(request);
    if (!auth || !auth.db) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const items = await readLatestPlanItems(auth.db, auth.actualStudentId, auth.studentId);
    return NextResponse.json({ success: true, items });
  } catch (error: any) {
    console.error('[StudentLearningPlan GET Error]:', error);
    return NextResponse.json({ error: error?.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getAuthenticatedStudent(request);
    if (!auth || !auth.db) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const body = await request.json();
    if (!Array.isArray(body?.items)) {
      return NextResponse.json({ error: 'Dữ liệu kế hoạch học tập không hợp lệ' }, { status: 400 });
    }

    const items = sanitizePlanItems(body.items);

    const { error: logErr } = await auth.db.from('audit_logs').insert({
      actor_id: auth.actualStudentId,
      action: LEARNING_PLAN_ACTION,
      target_table: 'student_details',
      target_id: auth.actualStudentId,
      new_values: {
        items,
        updated_at: new Date().toISOString(),
      },
    });

    if (logErr) {
      console.error('[StudentLearningPlan] Audit log insert error:', logErr);
      return NextResponse.json({ error: 'Không thể lưu kế hoạch học tập' }, { status: 500 });
    }

    return NextResponse.json({ success: true, items });
  } catch (error: any) {
    console.error('[StudentLearningPlan POST Error]:', error);
    return NextResponse.json({ error: error?.message || 'Lỗi máy chủ' }, { status: 500 });
  }
}
