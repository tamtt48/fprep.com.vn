'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Circle,
  PlayCircle,
  Target,
  ArrowRight,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Calendar,
  Sparkles,
  Award,
  BarChart3,
  BookOpen,
  CloudCheck,
  Loader2,
  AlertCircle,
  Filter,
  TrendingUp,
} from 'lucide-react';
import SubjectIcon from '@/components/student/SubjectIcon';
import { getSubjectColorTheme } from '@/lib/schoolUtils';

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

export interface FocusSubjectEffort {
  id: string;
  name: string;
  roleLabel: string; // 'Môn bắt buộc' | 'Tự chọn 1' | 'Tự chọn 2'
  isPlaceholder?: boolean;
  completedLessons: number;
  totalLessons: number;
  studyMinutes: number;
  examsDone: number;
  totalExams: number;
  avgScore: number | null;
}

interface SystemTaskItem {
  id: string;
  title: string;
  subjectId: string | null;
  subjectName: string;
  type: 'lesson' | 'exam';
  status: PersonalPlanStatus;
  href: string;
  score?: number;
}

interface LearningPlanSectionProps {
  lastAccessedLesson?: any;
  subjects: any[];
  chapters: any[];
  progress: any[];
  exams: any[];
  examResults: any[];
  focusSubjects?: FocusSubjectEffort[];
  initialPlanItems?: PersonalPlanItem[];
  hasCustomElectives?: boolean;
}

function formatDateVi(isoOrDate: string | null | undefined, includeTime = false): string {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  const datePart = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  if (!includeTime) return datePart;
  const timePart = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return `${datePart} ${timePart}`;
}

function isOverdue(dueDate: string | null, status: PersonalPlanStatus): boolean {
  if (!dueDate || status === 'completed') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  return !Number.isNaN(due.getTime()) && due < today;
}

function getEffortLevel(subject: FocusSubjectEffort, goalDone: number, goalTotal: number): {
  label: string;
  percent: number;
  badgeClass: string;
} {
  const lessonPct = subject.totalLessons > 0 ? (subject.completedLessons / subject.totalLessons) * 100 : 0;
  const examPct = subject.totalExams > 0 ? (subject.examsDone / subject.totalExams) * 100 : 0;
  const goalPct = goalTotal > 0 ? (goalDone / goalTotal) * 100 : 0;

  let weighted = 0;
  if (subject.totalLessons > 0 && goalTotal > 0) {
    weighted = lessonPct * 0.5 + examPct * 0.2 + goalPct * 0.3;
  } else if (subject.totalLessons > 0) {
    weighted = subject.totalExams > 0 ? lessonPct * 0.7 + examPct * 0.3 : lessonPct;
  } else if (goalTotal > 0) {
    weighted = goalPct;
  } else if (subject.examsDone > 0) {
    weighted = Math.min(100, subject.examsDone * 25);
  }

  const percent = Math.max(0, Math.min(100, Math.round(weighted)));
  if (percent >= 80) {
    return {
      label: 'Xuất sắc',
      percent,
      badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (percent >= 45) {
    return {
      label: 'Đang tiến bộ',
      percent,
      badgeClass: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    };
  }
  if (percent > 0 || subject.studyMinutes > 0 || subject.examsDone > 0) {
    return {
      label: 'Cần tăng tốc',
      percent,
      badgeClass: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    };
  }
  return {
    label: 'Chưa bắt đầu',
    percent: 0,
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
}

export default function LearningPlanSection({
  lastAccessedLesson,
  subjects,
  exams,
  examResults,
  focusSubjects = [],
  initialPlanItems = [],
  hasCustomElectives = false,
}: LearningPlanSectionProps) {
  const [planItems, setPlanItems] = useState<PersonalPlanItem[]>(initialPlanItems);
  const [viewMode, setViewMode] = useState<'personal' | 'system'>('personal');
  const [statusFilter, setStatusFilter] = useState<'all' | PersonalPlanStatus>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  // Form thêm mới
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState<string>(focusSubjects[0]?.id || '');
  const [newDueDate, setNewDueDate] = useState('');
  const [newNote, setNewNote] = useState('');

  // Form chỉnh sửa
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editNote, setEditNote] = useState('');

  // Trạng thái đồng bộ server
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistPlanItems = async (nextItems: PersonalPlanItem[]) => {
    setSaveState('saving');
    setSaveError('');
    try {
      const res = await fetch('/api/student/learning-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: nextItems }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Không thể lưu kế hoạch');
      }
      if (Array.isArray(data.items)) {
        setPlanItems(data.items);
      }
      setSaveState('saved');
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setSaveState('idle'), 2400);
    } catch (err: any) {
      setSaveState('error');
      setSaveError(err?.message || 'Lỗi lưu dữ liệu');
    }
  };

  const updateAndSave = (nextItems: PersonalPlanItem[]) => {
    setPlanItems(nextItems);
    void persistPlanItems(nextItems);
  };

  const resolveSubjectMeta = (subjectId: string) => {
    if (!subjectId || subjectId === '__general__') {
      return { subject_id: null, subject_name: 'Mục tiêu chung' };
    }
    const foundFocus = focusSubjects.find(s => s.id === subjectId);
    if (foundFocus) return { subject_id: foundFocus.id, subject_name: foundFocus.name };
    const foundAny = subjects.find((s: any) => String(s.id) === subjectId);
    if (foundAny) return { subject_id: String(foundAny.id), subject_name: String(foundAny.name) };
    return { subject_id: null, subject_name: 'Mục tiêu chung' };
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;

    const nowIso = new Date().toISOString();
    const meta = resolveSubjectMeta(newSubjectId);
    const created: PersonalPlanItem = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      subject_id: meta.subject_id,
      subject_name: meta.subject_name,
      due_date: newDueDate || null,
      note: newNote.trim(),
      status: 'pending',
      created_at: nowIso,
      updated_at: nowIso,
      self_confirmed_at: null,
      source_href: null,
    };

    const nextItems = [created, ...planItems];
    updateAndSave(nextItems);
    setNewTitle('');
    setNewDueDate('');
    setNewNote('');
    setIsAdding(false);
    setViewMode('personal');
  };

  const handleAddFromSuggestion = (task: SystemTaskItem) => {
    const exists = planItems.some(
      p => (task.href && p.source_href === task.href) || p.title.toLowerCase() === task.title.toLowerCase()
    );
    if (exists) {
      setViewMode('personal');
      return;
    }

    const nowIso = new Date().toISOString();
    const created: PersonalPlanItem = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: task.title,
      subject_id: task.subjectId,
      subject_name: task.subjectName,
      due_date: null,
      note: task.type === 'lesson' ? 'Hoàn thành bài học lý thuyết và ghi chép trọng tâm.' : 'Làm đề nghiêm túc và xem lại các câu sai.',
      status: task.status === 'in_progress' ? 'in_progress' : 'pending',
      created_at: nowIso,
      updated_at: nowIso,
      self_confirmed_at: null,
      source_href: task.href,
    };

    updateAndSave([created, ...planItems]);
    setViewMode('personal');
  };

  const handleChangeStatus = (id: string, nextStatus: PersonalPlanStatus) => {
    const nowIso = new Date().toISOString();
    const nextItems = planItems.map(item =>
      item.id === id
        ? {
            ...item,
            status: nextStatus,
            updated_at: nowIso,
            self_confirmed_at: nextStatus === 'completed' ? nowIso : null,
          }
        : item
    );
    updateAndSave(nextItems);
  };

  const handleToggleComplete = (item: PersonalPlanItem) => {
    const nextStatus: PersonalPlanStatus = item.status === 'completed' ? 'in_progress' : 'completed';
    handleChangeStatus(item.id, nextStatus);
  };

  const handleStartEdit = (item: PersonalPlanItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditSubjectId(item.subject_id || '__general__');
    setEditDueDate(item.due_date || '');
    setEditNote(item.note || '');
  };

  const handleSaveEdit = (id: string) => {
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) return;
    const meta = resolveSubjectMeta(editSubjectId);
    const nowIso = new Date().toISOString();
    const nextItems = planItems.map(item =>
      item.id === id
        ? {
            ...item,
            title: cleanTitle,
            subject_id: meta.subject_id,
            subject_name: meta.subject_name,
            due_date: editDueDate || null,
            note: editNote.trim(),
            updated_at: nowIso,
          }
        : item
    );
    updateAndSave(nextItems);
    setEditingId(null);
  };

  const handleDeleteGoal = (id: string) => {
    const nextItems = planItems.filter(item => item.id !== id);
    updateAndSave(nextItems);
  };

  // Nhiệm vụ gợi ý từ hệ thống (giữ lại logic cũ)
  const systemTasks: SystemTaskItem[] = useMemo(() => {
    const list: SystemTaskItem[] = [];

    if (lastAccessedLesson && lastAccessedLesson.lessons) {
      const subName = lastAccessedLesson.lessons.chapters?.subjects?.name || 'Môn học';
      const subObj = subjects.find((s: any) => String(s.name).trim() === String(subName).trim());
      list.push({
        id: `progress-${lastAccessedLesson.lesson_id}`,
        title: lastAccessedLesson.lessons.title,
        subjectId: subObj ? String(subObj.id) : null,
        subjectName: subName,
        type: 'lesson',
        status: 'in_progress',
        href: `/dashboard/student/lessons/${lastAccessedLesson.lesson_id}`,
      });
    }

    const takenExamIds = new Set(examResults.map((r: any) => r.exam_id));
    const pendingExams = exams.filter((e: any) => !takenExamIds.has(e.id)).slice(0, 4);
    pendingExams.forEach((exam: any) => {
      const sub = subjects.find((s: any) => s.id === exam.subject_id);
      list.push({
        id: `exam-${exam.id}`,
        title: exam.title,
        subjectId: sub ? String(sub.id) : null,
        subjectName: sub?.name || 'Luyện đề',
        type: 'exam',
        status: 'pending',
        href: `/dashboard/student/exams/${exam.id}`,
      });
    });

    examResults.slice(0, 3).forEach((res: any) => {
      const exam = exams.find((e: any) => e.id === res.exam_id);
      const sub = exam ? subjects.find((s: any) => s.id === exam.subject_id) : null;
      list.push({
        id: `result-${res.id}`,
        title: exam?.title || 'Đề thi khảo thí',
        subjectId: sub ? String(sub.id) : null,
        subjectName: sub?.name || 'Đã nộp bài',
        type: 'exam',
        status: 'completed',
        href: '/dashboard/student/exams',
        score: res.score,
      });
    });

    return list;
  }, [lastAccessedLesson, exams, examResults, subjects]);

  const activeSuggestions = useMemo(
    () =>
      systemTasks
        .filter(t => t.status !== 'completed')
        .filter(t => !planItems.some(p => p.source_href === t.href))
        .slice(0, 3),
    [systemTasks, planItems]
  );

  // Thống kê mục tiêu cá nhân theo từng môn trọng tâm
  const personalStatsBySubject = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    for (const item of planItems) {
      const key = item.subject_id || '__general__';
      const cur = map.get(key) || { total: 0, done: 0 };
      cur.total += 1;
      if (item.status === 'completed') cur.done += 1;
      map.set(key, cur);
    }
    return map;
  }, [planItems]);

  const filteredPersonalItems = useMemo(() => {
    return planItems.filter(item => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (subjectFilter === '__general__' && item.subject_id !== null) return false;
      if (subjectFilter !== 'all' && subjectFilter !== '__general__' && item.subject_id !== subjectFilter) return false;
      return true;
    });
  }, [planItems, statusFilter, subjectFilter]);

  const filteredSystemTasks = useMemo(() => {
    return systemTasks.filter(item => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (subjectFilter === '__general__' && item.subjectId !== null) return false;
      if (subjectFilter !== 'all' && subjectFilter !== '__general__' && item.subjectId !== subjectFilter) return false;
      return true;
    });
  }, [systemTasks, statusFilter, subjectFilter]);

  const activeList = viewMode === 'personal' ? planItems : systemTasks;
  const pendingCount = activeList.filter(t => t.status === 'pending').length;
  const inProgressCount = activeList.filter(t => t.status === 'in_progress').length;
  const completedCount = activeList.filter(t => t.status === 'completed').length;

  const personalTotal = planItems.length;
  const personalDone = planItems.filter(i => i.status === 'completed').length;
  const personalCompletionPct = personalTotal > 0 ? Math.round((personalDone / personalTotal) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* =================================================================== */}
      {/* 1. NỖ LỰC HỌC TẬP Ở MÔN TOÁN & 2 MÔN TỰ CHỌN                       */}
      {/* =================================================================== */}
      {focusSubjects.length > 0 && (
        <div className="p-5 sm:p-6 rounded-[18px] bg-white dark:bg-[#0B1B55]/70 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_4px_20px_-2px_rgba(11,27,85,0.04)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-3.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <h2 className="text-base sm:text-lg font-black font-heading text-[#14213D] dark:text-white m-0">
                  Nỗ Lực Ở Môn Toán &amp; 2 Môn Tự Chọn
                </h2>
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium m-0">
                Tổng hợp bài học hoàn thành, thời gian tự học, số đề đã làm, điểm trung bình và lộ trình tự đặt theo từng môn.
              </p>
            </div>

            {!hasCustomElectives && (
              <Link
                href="/dashboard/student"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4338CA] dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 rounded-xl hover:bg-indigo-100 transition-colors self-start sm:self-auto shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Chọn đúng 2 môn tự chọn
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {focusSubjects.map(sub => {
              const theme = getSubjectColorTheme(sub.name);
              const goalStat = personalStatsBySubject.get(sub.id) || { total: 0, done: 0 };
              const effort = getEffortLevel(sub, goalStat.done, goalStat.total);
              const isSelectedFilter = subjectFilter === sub.id;

              return (
                <div
                  key={sub.id}
                  className={`rounded-2xl border p-4 transition-all flex flex-col gap-3.5 bg-[#F8FAFC]/70 dark:bg-slate-900/40 ${
                    isSelectedFilter
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
                      : 'border-[#E2E8F0] dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                  }`}
                >
                  {/* Card header */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-10 h-10 rounded-xl ${theme.iconBg} ${theme.iconColor} border ${theme.iconBorder} flex items-center justify-center shrink-0`}>
                        <SubjectIcon name={sub.name} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 mb-0.5">
                          {sub.roleLabel}
                        </span>
                        <h3 className="text-sm sm:text-base font-black text-[#14213D] dark:text-white truncate m-0 font-heading" title={sub.name}>
                          {sub.name}
                        </h3>
                      </div>
                    </div>

                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${effort.badgeClass}`}>
                      {effort.label}
                    </span>
                  </div>

                  {/* Effort Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#64748B] dark:text-slate-400">Chỉ số nỗ lực tổng hợp</span>
                      <span className="text-[#14213D] dark:text-white font-black">{effort.percent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3730A3] via-[#4F46E5] to-[#087CFF] transition-all duration-500"
                        style={{ width: `${effort.percent}%` }}
                      />
                    </div>
                  </div>

                  {/* 4 compact metrics */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-white dark:bg-[#0B1B55]/60 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] dark:text-slate-400">
                        <BookOpen className="w-3 h-3 text-blue-500" /> Bài hoàn thành
                      </div>
                      <p className="text-sm font-black text-[#14213D] dark:text-white m-0 mt-0.5">
                        {sub.completedLessons}
                        <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                          {sub.totalLessons > 0 ? ` / ${sub.totalLessons}` : ' bài'}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-[#0B1B55]/60 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] dark:text-slate-400">
                        <Clock className="w-3 h-3 text-emerald-500" /> Tự học
                      </div>
                      <p className="text-sm font-black text-[#14213D] dark:text-white m-0 mt-0.5">
                        {sub.studyMinutes}
                        <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400"> phút</span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-[#0B1B55]/60 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] dark:text-slate-400">
                        <Award className="w-3 h-3 text-amber-500" /> Đề đã làm
                      </div>
                      <p className="text-sm font-black text-[#14213D] dark:text-white m-0 mt-0.5">
                        {sub.examsDone}
                        <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                          {sub.totalExams > 0 ? ` / ${sub.totalExams}` : ' đề'}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-[#0B1B55]/60 border border-[#E2E8F0] dark:border-slate-800 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-[#64748B] dark:text-slate-400">
                        <BarChart3 className="w-3 h-3 text-cyan-500" /> Điểm TB
                      </div>
                      <p className="text-sm font-black text-[#14213D] dark:text-white m-0 mt-0.5">
                        {sub.avgScore !== null ? sub.avgScore.toFixed(1) : '---'}
                        {sub.avgScore !== null && (
                          <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400"> /10</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Personal plan progress footer */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]/80 dark:border-slate-800">
                    <span className="text-[11px] font-bold text-[#475569] dark:text-slate-300 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-indigo-500" />
                      Lộ trình: <strong className="text-[#14213D] dark:text-white">{goalStat.done}/{goalStat.total}</strong> mục tiêu
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('personal');
                          setSubjectFilter(isSelectedFilter ? 'all' : sub.id);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                          isSelectedFilter
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50'
                        }`}
                      >
                        {isSelectedFilter ? 'Bỏ lọc' : 'Lọc lộ trình'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNewSubjectId(sub.id);
                          setIsAdding(true);
                          setViewMode('personal');
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[#1746D1]/10 text-[#1746D1] dark:bg-blue-500/20 dark:text-blue-300 hover:bg-[#1746D1]/20 transition-colors cursor-pointer"
                        title={`Thêm mục tiêu cho môn ${sub.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. KẾ HOẠCH CÁ NHÂN & LỘ TRÌNH TỰ XÁC NHẬN                          */}
      {/* =================================================================== */}
      <div className="p-5 sm:p-6 rounded-[18px] bg-white dark:bg-[#0B1B55]/70 border border-[#E2E8F0] dark:border-[#1B317A] shadow-[0_4px_20px_-2px_rgba(11,27,85,0.04)] space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#1746D1]/10 text-[#1746D1] dark:bg-blue-500/20 dark:text-blue-300">
                <Target className="w-4 h-4" />
              </span>
              <h3 className="text-lg sm:text-xl font-black font-heading text-[#14213D] dark:text-white m-0">
                Kế Hoạch &amp; Lộ Trình Học Tập Cá Nhân
              </h3>

              {/* Sync status badge */}
              {saveState === 'saving' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
                  <Loader2 className="w-3 h-3 animate-spin" /> Đang lưu...
                </span>
              )}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  <CloudCheck className="w-3 h-3" /> Đã lưu lộ trình
                </span>
              )}
              {saveState === 'error' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800" title={saveError}>
                  <AlertCircle className="w-3 h-3" /> Lỗi lưu
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium font-body m-0">
              Tự xây dựng mục tiêu theo năng lực riêng của bạn và chủ động xác nhận hoàn thành từng chặng đường.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            {/* Switch: Lộ trình cá nhân / Gợi ý hệ thống */}
            <div className="flex items-center gap-1 bg-[#F1F5F9] dark:bg-slate-900 p-1 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('personal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'personal'
                    ? 'bg-white dark:bg-[#0B1B55] text-[#1746D1] dark:text-blue-300 shadow-xs font-black'
                    : 'text-[#64748B] hover:text-[#14213D]'
                }`}
              >
                Lộ trình của tôi ({planItems.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('system')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'system'
                    ? 'bg-white dark:bg-[#0B1B55] text-[#1746D1] dark:text-blue-300 shadow-xs font-black'
                    : 'text-[#64748B] hover:text-[#14213D]'
                }`}
              >
                Gợi ý hệ thống ({systemTasks.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setViewMode('personal');
                setIsAdding(v => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-[#3730A3] to-[#1746D1] text-white hover:opacity-95 transition-opacity shadow-xs cursor-pointer"
            >
              {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {isAdding ? 'Đóng form' : 'Thêm mục tiêu'}
            </button>
          </div>
        </div>

        {/* Thanh tiến độ tự xác nhận cá nhân */}
        {viewMode === 'personal' && personalTotal > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-indigo-50/80 via-blue-50/70 to-emerald-50/60 dark:from-indigo-950/30 dark:via-blue-950/20 dark:to-emerald-950/20 border border-indigo-100 dark:border-indigo-900/50 p-3.5 sm:p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-[#14213D] dark:text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Tiến độ tự xác nhận hoàn thành lộ trình cá nhân
              </span>
              <span className="text-[#1746D1] dark:text-blue-300 font-black">
                {personalDone} / {personalTotal} mục tiêu ({personalCompletionPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/90 dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-blue-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${personalCompletionPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Form thêm mục tiêu cá nhân */}
        {isAdding && (
          <form
            onSubmit={handleAddGoal}
            className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-black text-indigo-800 dark:text-indigo-200">
              <Sparkles className="w-4 h-4" /> Tạo mục tiêu mới trong lộ trình của bạn
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 space-y-1">
                <label className="text-[11px] font-bold text-[#475569] dark:text-slate-300">
                  Nội dung mục tiêu / nhiệm vụ *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="VD: Ôn xong chuyên đề Khảo sát hàm số & làm 2 đề..."
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-[#475569] dark:text-slate-300">
                  Môn học
                </label>
                <select
                  value={newSubjectId}
                  onChange={e => setNewSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {focusSubjects.map(sub => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.roleLabel})
                    </option>
                  ))}
                  <option value="__general__">Mục tiêu chung / Kỹ năng</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-[#475569] dark:text-slate-300">
                  Hạn dự kiến
                </label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={e => setNewDueDate(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#475569] dark:text-slate-300">
                Ghi chú / tiêu chí tự xác nhận hoàn thành (không bắt buộc)
              </label>
              <input
                type="text"
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                placeholder="VD: Đạt từ 8.0 trở lên và tự chữa hết các câu sai"
                className="w-full rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-[#14213D] dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-4 py-2 rounded-xl text-xs font-black bg-[#1746D1] text-white hover:bg-[#087CFF] disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Lưu vào lộ trình
              </button>
            </div>
          </form>
        )}

        {/* Filter bar: Subject + Status */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Subject filter pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 flex items-center gap-1 mr-0.5">
              <Filter className="w-3 h-3" /> Môn:
            </span>
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                subjectFilter === 'all'
                  ? 'bg-[#14213D] text-white border-[#14213D] dark:bg-white dark:text-[#0B1B55] dark:border-white'
                  : 'bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-100'
              }`}
            >
              Tất cả môn
            </button>
            {focusSubjects.map(sub => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubjectFilter(sub.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                  subjectFilter === sub.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:bg-indigo-50'
                }`}
              >
                {sub.name}
              </button>
            ))}
            {viewMode === 'personal' && (
              <button
                type="button"
                onClick={() => setSubjectFilter('__general__')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border ${
                  subjectFilter === '__general__'
                    ? 'bg-slate-700 text-white border-slate-700'
                    : 'bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-100'
                }`}
              >
                Mục tiêu chung
              </button>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 bg-[#F1F5F9] dark:bg-slate-900 p-1 rounded-xl border border-[#E2E8F0] dark:border-slate-800 self-start md:self-auto overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-[#0B1B55] text-[#14213D] dark:text-white shadow-xs font-black'
                  : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Tất cả ({activeList.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('in_progress')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                statusFilter === 'in_progress'
                  ? 'bg-[#087CFF] text-white shadow-xs font-black'
                  : 'text-[#64748B] hover:text-[#087CFF]'
              }`}
            >
              <Clock className="w-3 h-3" />
              Đang làm ({inProgressCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                statusFilter === 'pending'
                  ? 'bg-[#E9A23B] text-white shadow-xs font-black'
                  : 'text-[#64748B] hover:text-[#d97706]'
              }`}
            >
              <Circle className="w-3 h-3" />
              Chưa làm ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                statusFilter === 'completed'
                  ? 'bg-[#16A36A] text-white shadow-xs font-black'
                  : 'text-[#64748B] hover:text-[#16A36A]'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              Đã xong ({completedCount})
            </button>
          </div>
        </div>

        {/* Gợi ý thêm nhanh từ hệ thống */}
        {viewMode === 'personal' && activeSuggestions.length > 0 && (
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/40 border border-dashed border-[#CBD5E1] dark:border-slate-700 p-3 space-y-2">
            <span className="text-[11px] font-bold text-[#475569] dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Thêm nhanh gợi ý từ bài học / đề thi chưa hoàn thành:
            </span>
            <div className="flex flex-wrap gap-2">
              {activeSuggestions.map(task => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleAddFromSuggestion(task)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#14213D] dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-700 transition-colors cursor-pointer max-w-full"
                  title={`Thêm "${task.title}" vào lộ trình cá nhân`}
                >
                  <Plus className="w-3 h-3 text-indigo-500 shrink-0" />
                  <span className="truncate max-w-[240px]">{task.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-[#64748B] dark:text-slate-300 shrink-0">
                    {task.subjectName}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* LIST: LỘ TRÌNH CÁ NHÂN */}
        {viewMode === 'personal' ? (
          <div className="space-y-3">
            {filteredPersonalItems.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC]/60 dark:bg-slate-900/30 space-y-2.5">
                <Target className="w-9 h-9 text-indigo-400 mx-auto" />
                <p className="text-sm font-bold text-[#14213D] dark:text-white m-0">
                  {planItems.length === 0
                    ? 'Bạn chưa tạo mục tiêu học tập nào cho riêng mình.'
                    : 'Không có mục tiêu nào khớp bộ lọc hiện tại.'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 max-w-md mx-auto">
                  Hãy bấm <strong>&ldquo;Thêm mục tiêu&rdquo;</strong> để tự lên lộ trình cho môn Toán và 2 môn tự chọn, sau đó tự đánh dấu xác nhận khi bạn hoàn thành.
                </p>
                {planItems.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setIsAdding(true)}
                    className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl text-xs font-black bg-[#1746D1] text-white hover:bg-[#087CFF] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tạo mục tiêu đầu tiên
                  </button>
                )}
              </div>
            ) : (
              filteredPersonalItems.map(item => {
                const isCompleted = item.status === 'completed';
                const isInProgress = item.status === 'in_progress';
                const overdue = isOverdue(item.due_date, item.status);
                const subTheme = getSubjectColorTheme(item.subject_name);
                const isEditing = editingId === item.id;

                if (isEditing) {
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border-2 border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={e => setEditTitle(e.target.value)}
                          className="md:col-span-6 rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-bold text-[#14213D] dark:text-white"
                        />
                        <select
                          value={editSubjectId}
                          onChange={e => setEditSubjectId(e.target.value)}
                          className="md:col-span-3 rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-[#14213D] dark:text-white"
                        >
                          {focusSubjects.map(sub => (
                            <option key={sub.id} value={sub.id}>
                              {sub.name}
                            </option>
                          ))}
                          <option value="__general__">Mục tiêu chung</option>
                        </select>
                        <input
                          type="date"
                          value={editDueDate}
                          onChange={e => setEditDueDate(e.target.value)}
                          className="md:col-span-3 rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-[#14213D] dark:text-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={editNote}
                        onChange={e => setEditNote(e.target.value)}
                        placeholder="Ghi chú / tiêu chí tự đánh giá..."
                        className="w-full rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-[#14213D] dark:text-white"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 cursor-pointer"
                        >
                          Huỷ
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-black bg-[#1746D1] text-white cursor-pointer inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Lưu thay đổi
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isCompleted
                        ? 'bg-emerald-50/45 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-900/50'
                        : isInProgress
                        ? 'bg-blue-50/45 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50'
                        : overdue
                        ? 'bg-rose-50/40 dark:bg-rose-950/15 border-rose-200 dark:border-rose-900/40'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/40 border-[#E2E8F0] dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Self-confirm toggle button */}
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(item)}
                        title={isCompleted ? 'Bỏ xác nhận hoàn thành' : 'Tự xác nhận đã hoàn thành'}
                        className={`mt-0.5 w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          isCompleted
                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                            : isInProgress
                            ? 'bg-blue-500/15 text-blue-600 border-blue-400 hover:bg-emerald-500 hover:text-white hover:border-emerald-500'
                            : 'bg-white dark:bg-slate-800 text-slate-400 border-slate-300 dark:border-slate-600 hover:bg-emerald-500 hover:text-white hover:border-emerald-500'
                        }`}
                      >
                        <Check className={`w-4 h-4 ${isCompleted ? 'opacity-100' : 'opacity-60'}`} />
                      </button>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${subTheme.badgeBg} ${subTheme.badgeText} ${subTheme.badgeBorder}`}>
                            {item.subject_name}
                          </span>

                          {item.due_date && (
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              overdue
                                ? 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                                : 'bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700'
                            }`}>
                              <Calendar className="w-3 h-3" />
                              {overdue ? 'Quá hạn: ' : 'Hạn: '}
                              {formatDateVi(item.due_date)}
                            </span>
                          )}

                          {isCompleted && item.self_confirmed_at && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                              Tự xác nhận: {formatDateVi(item.self_confirmed_at, true)}
                            </span>
                          )}
                        </div>

                        <h4 className={`text-sm font-bold m-0 font-heading break-words ${
                          isCompleted
                            ? 'text-emerald-900 dark:text-emerald-200 line-through decoration-emerald-500/60'
                            : 'text-[#14213D] dark:text-white'
                        }`}>
                          {item.title}
                        </h4>

                        {item.note && (
                          <p className="text-xs text-[#64748B] dark:text-slate-400 m-0 break-words">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right actions: status switch + optional link + edit/delete */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 lg:pl-0">
                      <select
                        value={item.status}
                        onChange={e => handleChangeStatus(item.id, e.target.value as PersonalPlanStatus)}
                        aria-label="Cập nhật trạng thái mục tiêu"
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border cursor-pointer focus:outline-none ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                            : isInProgress
                            ? 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800'
                            : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                        }`}
                      >
                        <option value="pending">Chưa thực hiện</option>
                        <option value="in_progress">Đang thực hiện</option>
                        <option value="completed">Đã hoàn thành</option>
                      </select>

                      {item.source_href && (
                        <Link
                          href={item.source_href}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#1746D1] dark:text-blue-300 hover:bg-blue-50 transition-colors"
                          title="Mở bài học / đề thi liên quan"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                        title="Chỉnh sửa mục tiêu"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(item.id)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                        title="Xóa mục tiêu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* LIST: GỢI Ý TỪ HỆ THỐNG (giữ nguyên tính năng gốc + thêm nút đưa vào lộ trình) */
          <div className="space-y-3">
            {filteredSystemTasks.length === 0 ? (
              <div className="py-8 text-center text-[#64748B] space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#16A36A] mx-auto opacity-70" />
                <p className="text-xs font-bold">Không có nhiệm vụ nào trong mục này.</p>
              </div>
            ) : (
              filteredSystemTasks.map(task => {
                const isCompleted = task.status === 'completed';
                const isInProgress = task.status === 'in_progress';
                const alreadyAdded = planItems.some(p => p.source_href === task.href);

                return (
                  <div
                    key={task.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isInProgress
                        ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50'
                        : isCompleted
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200/80 dark:border-emerald-900/40'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/40 border-[#E2E8F0] dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`mt-0.5 p-2 rounded-xl border shrink-0 ${
                        isInProgress
                          ? 'bg-[#087CFF]/15 text-[#087CFF] border-[#087CFF]/30'
                          : isCompleted
                          ? 'bg-[#16A36A]/15 text-[#16A36A] border-[#16A36A]/30'
                          : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                      }`}>
                        {isInProgress ? (
                          <Clock className="w-4 h-4" />
                        ) : isCompleted ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-[#1746D1]/8 text-[#1746D1] dark:bg-blue-500/20 dark:text-blue-300 border border-[#1746D1]/15">
                            {task.subjectName}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            isInProgress
                              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-300'
                              : isCompleted
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border-amber-300'
                          }`}>
                            {isInProgress ? 'Đang thực hiện' : isCompleted ? 'Đã hoàn thành' : 'Chưa thực hiện'}
                          </span>
                          {task.score !== undefined && (
                            <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                              {task.score} điểm
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-[#14213D] dark:text-white truncate m-0 font-heading">
                          {task.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                      {!isCompleted && (
                        <button
                          type="button"
                          onClick={() => handleAddFromSuggestion(task)}
                          disabled={alreadyAdded}
                          className="px-3 py-2 rounded-xl text-xs font-bold border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          {alreadyAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Đã thêm
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" /> Thêm vào lộ trình
                            </>
                          )}
                        </button>
                      )}

                      <Link
                        href={task.href}
                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isInProgress
                            ? 'bg-[#1746D1] text-white hover:bg-[#087CFF] shadow-xs'
                            : isCompleted
                            ? 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[#14213D] dark:text-white hover:bg-slate-100'
                            : 'bg-gradient-to-r from-[#0B1B55] to-[#1746D1] text-white hover:opacity-95 shadow-xs'
                        }`}
                      >
                        {isInProgress ? (
                          <>
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>Học tiếp</span>
                          </>
                        ) : isCompleted ? (
                          <>
                            <span>Xem lại</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Bắt đầu</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
