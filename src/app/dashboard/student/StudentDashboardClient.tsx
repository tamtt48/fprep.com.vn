'use client';

import React, { useState, useEffect } from 'react';
import { 
  BookOpen, ChevronDown, ChevronUp, PlayCircle, 
  FileText, CheckCircle2, Circle, ChevronRight, Award, 
  Clock, ArrowLeft, GraduationCap, Sparkles, Layers,
  Compass, BarChart3, CheckSquare, RotateCcw, ArrowRight,
  ClipboardList, ArrowUpRight, Check
} from 'lucide-react';
import Link from 'next/link';
import SubjectIcon from '@/components/student/SubjectIcon';
import { getSubjectColorTheme } from '@/lib/schoolUtils';

interface Lesson {
  id: string;
  chapter_id: string;
  title: string;
  order_index: number;
}

interface Chapter {
  id: string;
  subject_id: string;
  title: string;
  order_index: number;
  lessons?: Lesson[];
}

interface Subject {
  id: string;
  name: string;
  group_type: string;
}

interface Progress {
  lesson_id: string;
  completed: boolean;
}

interface Exam {
  id: string;
  subject_id: string;
  lesson_id?: string | null;
  title: string;
  duration_minutes: number;
  exam_type?: string;
}

interface StudentDashboardClientProps {
  subjects: Subject[];
  chapters: Chapter[];
  progress: Progress[];
  exams: Exam[];
  examResults: any[];
}

export default function StudentDashboardClient({
  subjects,
  chapters,
  progress,
  exams,
  examResults = []
}: StudentDashboardClientProps) {
  const [activeGroupTab, setActiveGroupTab] = useState<'all' | 'T' | 'X' | 'ENG'>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [subjectViewTab, setSubjectViewTab] = useState<'lessons' | 'exams' | 'guide'>('lessons');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  // Tự động kéo lên đầu trang khi chọn môn hoặc đổi tab
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [selectedSubjectId, subjectViewTab]);

  // Bộ lọc môn học theo Ban
  const filteredSubjects = subjects.filter(sub => {
    if (activeGroupTab === 'all') return true;
    return sub.group_type === activeGroupTab;
  });

  // Tính toán số liệu học tập của môn học
  const getSubjectStats = (subjectId: string) => {
    const subjectChapters = chapters.filter(chap => chap.subject_id === subjectId);
    const subjectLessonIds = subjectChapters.reduce((acc, chap) => {
      const ids = (chap.lessons || []).map(les => les.id);
      return [...acc, ...ids];
    }, [] as string[]);

    const totalLessons = subjectLessonIds.length;
    const completedLessons = subjectLessonIds.filter(id => 
      progress.some(p => p.lesson_id === id && p.completed)
    ).length;

    const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const totalExams = (exams || []).filter(e => e.subject_id === subjectId).length;

    return { totalLessons, completedLessons, percent, totalExams, totalChapters: subjectChapters.length };
  };

  const getGroupBadge = (groupType: string) => {
    switch (groupType) {
      case 'T':
        return <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">Tự nhiên</span>;
      case 'X':
        return <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">Xã hội</span>;
      default:
        return <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">Ngoại ngữ</span>;
    }
  };

  const toggleChapter = (chapId: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [chapId]: !prev[chapId]
    }));
  };

  // =========================================================================
  // VIEW CHI TIẾT MÔN HỌC (SUBJECT DETAIL WORKSPACE)
  // =========================================================================
  if (selectedSubjectId) {
    const sub = subjects.find(s => s.id === selectedSubjectId);
    if (!sub) return null;

    const stats = getSubjectStats(sub.id);
    const subChapters = chapters.filter(chap => chap.subject_id === sub.id);
    const subExams = (exams || []).filter(e => e.subject_id === sub.id);
    const theme = getSubjectColorTheme(sub.name);
    const isMath = sub.name.toLowerCase().includes('toán');

    return (
      <div className="space-y-6 animate-fade-in">
        
        {/* THANH ĐIỀU HƯỚNG VÀ HEADER MÔN HỌC */}
        <div className={`rounded-3xl border ${theme.cardBorder} ${theme.cardBg} p-5 sm:p-7 shadow-xs space-y-5 relative overflow-hidden`}>
          {/* Dải accent trái */}
          <div className={`absolute left-0 top-0 bottom-0 w-2 ${theme.borderAccent}`} />

          <button
            onClick={() => setSelectedSubjectId(null)}
            className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> 
            Quay lại danh sách tất cả môn học
          </button>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-border/80 pb-5">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl ${theme.iconBg} ${theme.iconColor} border ${theme.iconBorder} flex items-center justify-center font-black text-xl shadow-2xs`}>
                  <SubjectIcon name={sub.name} className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-black font-heading text-2xl sm:text-3xl text-foreground tracking-tight m-0">
                      Môn {sub.name}
                    </h2>
                    {getGroupBadge(sub.group_type)}
                  </div>
                  <p className="text-xs text-muted-foreground font-semibold flex flex-wrap items-center gap-3 m-0 mt-1">
                    <span>{stats.totalChapters} Chương học</span>
                    <span>&bull;</span>
                    <span>{stats.totalLessons} Bài giảng & Video</span>
                    <span>&bull;</span>
                    <span>{stats.totalExams} Đề luyện tập</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Thanh tiến độ hoàn thành môn học */}
            <div className="bg-card/90 border border-border rounded-2xl p-4 min-w-[240px] flex items-center justify-between gap-4 shadow-2xs backdrop-blur-md">
              <div>
                <span className="block text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Tiến độ môn</span>
                <span className="text-sm font-black text-foreground">
                  {stats.completedLessons}/{stats.totalLessons} bài
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24 bg-muted rounded-full h-2.5 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-700 ${theme.progressBar}`} 
                    style={{ width: `${stats.percent}%` }}
                  />
                </div>
                <span className={`text-xs font-black w-8 text-right font-ui ${theme.textColor}`}>
                  {stats.percent}%
                </span>
              </div>
            </div>
          </div>

          {/* TAB CHUYỂN ĐỔI CHỨC NĂNG CỦA MÔN HỌC */}
          <div className="flex items-center gap-2 overflow-x-auto pt-1">
            <button
              onClick={() => setSubjectViewTab('lessons')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                subjectViewTab === 'lessons'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border border-border'
              }`}
            >
              <BookOpen className="h-4 w-4" /> Nội dung bài giảng ({stats.totalLessons})
            </button>
            <button
              onClick={() => setSubjectViewTab('exams')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                subjectViewTab === 'exams'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border border-border'
              }`}
            >
              <Award className="h-4 w-4" /> Đề luyện tập môn này ({stats.totalExams})
            </button>
            <button
              onClick={() => setSubjectViewTab('guide')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                subjectViewTab === 'guide'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted border border-border'
              }`}
            >
              <Compass className="h-4 w-4" /> Hướng dẫn tự học
            </button>
          </div>
        </div>

        {/* NỘI DUNG THEO TAB ĐÃ CHỌN */}
        
        {/* TAB 1: NỘI DUNG BÀI GIẢNG (CHƯƠNG & BÀI HỌC DẠNG CÂY) */}
        {subjectViewTab === 'lessons' && (
          <div className="space-y-4">
            {subChapters.length === 0 ? (
              <div className="text-center py-16 rounded-3xl border border-dashed border-border bg-card p-8">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                <p className="font-bold text-muted-foreground text-sm m-0">Chưa có chương học và bài giảng nào cho môn {sub.name}.</p>
              </div>
            ) : (
              subChapters.map((chap, chapIdx) => {
                const isExpanded = expandedChapters[chap.id] !== false;
                const lessons = chap.lessons || [];
                const chapLessonIds = lessons.map(les => les.id);
                const chapExams = (exams || []).filter(e => 
                  (e.lesson_id && chapLessonIds.includes(e.lesson_id)) ||
                  (!e.lesson_id && e.subject_id === sub.id && (e.title?.toLowerCase().includes(chap.title.toLowerCase()) || chapIdx === 0))
                );

                return (
                  <div key={chap.id} className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
                    {/* Header Chương */}
                    <button
                      onClick={() => toggleChapter(chap.id)}
                      className="w-full p-4 sm:p-4.5 flex items-center justify-between bg-muted/30 hover:bg-muted/60 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-xl ${theme.iconBg} ${theme.iconColor} font-black text-xs flex items-center justify-center border ${theme.iconBorder} shrink-0`}>
                          {chapIdx + 1}
                        </span>
                        <div>
                          <h4 className="font-black text-sm sm:text-base text-foreground m-0">{chap.title}</h4>
                          <span className="text-[11px] text-muted-foreground font-semibold">
                            {lessons.length} Bài giảng &bull; {chapExams.length} Bài tập trắc nghiệm
                          </span>
                        </div>
                      </div>
                      <div className="p-1 text-muted-foreground">
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>

                    {/* Nội dung Chương: Bài học & Bài tập */}
                    {isExpanded && (
                      <div className="p-4 sm:p-5 space-y-5 border-t border-border">
                        
                        {/* 1. BÀI GIẢNG LÝ THUYẾT */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-xs font-black text-primary uppercase tracking-wider">
                            <BookOpen className="h-4 w-4" />
                            <span>1. Bài giảng & Học liệu lý thuyết ({lessons.length})</span>
                          </div>

                          <div className="divide-y divide-border bg-muted/20 rounded-xl border border-border px-3 sm:px-4">
                            {lessons.length === 0 ? (
                              <p className="text-xs text-muted-foreground italic py-3 m-0">Chưa có bài giảng trong chương này.</p>
                            ) : (
                              lessons.map((les, lesIdx) => {
                                const isCompleted = progress.some(p => p.lesson_id === les.id && p.completed);

                                return (
                                  <div 
                                    key={les.id}
                                    className="py-3.5 first:pt-3.5 last:pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                                  >
                                    <div className="flex items-start sm:items-center gap-3">
                                      <div className="mt-0.5 sm:mt-0 shrink-0">
                                        {isCompleted ? (
                                          <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center border border-emerald-500/30">
                                            <Check className="h-3.5 w-3.5" />
                                          </div>
                                        ) : (
                                          <Circle className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                        )}
                                      </div>
                                      <div>
                                        <h5 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors leading-snug m-0">
                                          <span className="text-muted-foreground font-semibold mr-1.5">Bài {lesIdx + 1}:</span>
                                          {les.title}
                                        </h5>
                                        <span className="text-[11px] text-muted-foreground font-semibold">
                                          {isCompleted ? 'Đã hoàn thành bài học' : 'Chưa học'}
                                        </span>
                                      </div>
                                    </div>

                                    <Link
                                      href={`/dashboard/student/lessons/${les.id}`}
                                      className={isCompleted ? "btn-secondary text-xs py-1.5 px-3.5 shrink-0 self-start sm:self-auto" : "btn-primary text-xs py-1.5 px-3.5 shrink-0 self-start sm:self-auto"}
                                    >
                                      {isCompleted ? 'Xem lại bài' : 'Vào học'}
                                      <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {/* 2. BÀI TẬP TRẮC NGHIỆM RÈN LUYỆN */}
                        {chapExams.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                              <ClipboardList className="h-4 w-4" />
                              <span>2. Bài tập & Đề trắc nghiệm rèn luyện ({chapExams.length})</span>
                            </div>

                            <div className="grid gap-2.5 sm:grid-cols-2">
                              {chapExams.map((exam) => {
                                const results = (examResults || []).filter(r => r.exam_id === exam.id);
                                const bestScore = results.length > 0 ? Math.max(...results.map(r => r.score)) : null;

                                return (
                                  <div 
                                    key={exam.id}
                                    className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col justify-between gap-3 shadow-2xs"
                                  >
                                    <div className="space-y-1">
                                      <div className="flex items-start justify-between gap-2">
                                        <h5 
                                          className="font-bold text-xs sm:text-[13px] text-foreground m-0 line-clamp-3 leading-snug break-words"
                                          title={exam.title}
                                        >
                                          {exam.title}
                                        </h5>
                                        {bestScore !== null ? (
                                          <span className="badge-success text-[10px] px-2 py-0.5 shrink-0 font-bold">
                                            {bestScore}đ
                                          </span>
                                        ) : (
                                          <span className="text-[10px] bg-background px-2 py-0.5 rounded-md font-semibold text-muted-foreground border border-border shrink-0">
                                            Chưa làm
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-muted-foreground font-semibold flex items-center gap-1.5 m-0">
                                        <Clock className="h-3 w-3 text-primary" /> {exam.duration_minutes} phút &bull; Trắc nghiệm củng cố
                                      </p>
                                    </div>

                                    <Link
                                      href={`/dashboard/student/exams/${exam.id}`}
                                      className="btn-primary w-full text-xs py-1.5 justify-center flex items-center gap-1"
                                    >
                                      <ClipboardList className="h-3.5 w-3.5" />
                                      <span>{bestScore !== null ? 'Luyện tập lại' : 'Làm bài tập'}</span>
                                    </Link>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: ĐỀ LUYỆN TẬP CỦA MÔN HỌC */}
        {subjectViewTab === 'exams' && (
          <div className="space-y-4">
            {subExams.length === 0 ? (
              <div className="text-center py-16 rounded-3xl border border-dashed border-border bg-card p-8">
                <Award className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                <p className="font-bold text-muted-foreground text-sm m-0">Chưa có đề luyện tập nào cho môn {sub.name}.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {subExams.map((exam) => (
                  <div 
                    key={exam.id}
                    className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-primary/50 transition-all shadow-2xs"
                  >
                    <div className="space-y-1.5">
                      <h4 
                        className="font-bold text-sm sm:text-base text-foreground line-clamp-3 leading-snug break-words m-0"
                        title={exam.title}
                      >
                        {exam.title}
                      </h4>
                      <p className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5 m-0">
                        <Clock className="h-3.5 w-3.5 text-primary" /> Thời gian: {exam.duration_minutes} phút
                      </p>
                    </div>

                    <Link
                      href={`/dashboard/student/exams/${exam.id}`}
                      className="btn-primary w-full text-xs py-2 justify-center flex items-center gap-2"
                    >
                      Bắt đầu làm bài <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HƯỚNG DẪN & LƯU Ý TỰ HỌC */}
        {subjectViewTab === 'guide' && (
          <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-2xs">
            <h3 className="font-black font-heading text-lg text-foreground flex items-center gap-2 m-0">
              <Compass className="h-5 w-5 text-primary" /> Lộ trình tự học hiệu quả môn {sub.name}
            </h3>
            
            <div className="space-y-3 text-xs sm:text-sm text-muted-foreground font-semibold leading-relaxed">
              <div className="p-4 bg-muted/30 rounded-2xl border border-border space-y-1">
                <h5 className="font-bold text-foreground m-0">Bước 1: Tiếp thu kiến thức cốt lõi</h5>
                <p className="m-0 text-xs">Mở từng bài giảng theo đúng lộ trình chương học. Đọc kỹ tài liệu PDF tóm tắt lý thuyết và xem video bài giảng của thầy cô.</p>
              </div>

              <div className="p-4 bg-muted/30 rounded-2xl border border-border space-y-1">
                <h5 className="font-bold text-foreground m-0">Bước 2: Tự luyện tập trắc nghiệm củng cố</h5>
                <p className="m-0 text-xs">Sau mỗi bài học, hãy làm ngay các đề trắc nghiệm luyện tập đi kèm để ghi nhớ và đánh giá mức độ hiểu bài.</p>
              </div>

              <div className="p-4 bg-muted/30 rounded-2xl border border-border space-y-1">
                <h5 className="font-bold text-foreground m-0">Bước 3: Đánh dấu hoàn thành bài học</h5>
                <p className="m-0 text-xs">Nhấp vào nút &quot;Đánh dấu hoàn thành bài học&quot; sau khi hoàn tất để hệ thống ghi nhận tiến độ vào biểu đồ chung của bạn.</p>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  // =========================================================================
  // VIEW DANH SÁCH TẤT CẢ MÔN HỌC (GRID CARDS VIEW)
  // =========================================================================
  return (
    <div className="space-y-6 animate-fade-in w-full pb-10">
      
      {/* HEADER MÔN HỌC */}
      <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#1B317A] bg-white dark:bg-[#0B1B55]/90 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#1746D1] via-[#2563EB] to-[#06B6D4]" />
        <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1746D1] to-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(23,70,209,0.5)] flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#1746D1] dark:text-cyan-400">
                Chương trình Khối 12
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold font-heading text-[#0B1B55] dark:text-white tracking-tight m-0">
                Học Liệu &amp; Môn Học
              </h1>
              <p className="text-xs sm:text-[13px] text-[#475569] dark:text-slate-300 m-0 mt-0.5">
                Chọn môn học để xem bài giảng, sơ đồ lý thuyết và bài tập rèn luyện.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/student/leaderboard"
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#EA580C] to-[#F59E0B] hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_4px_12px_-3px_rgba(234,88,12,0.45)] transition-all shrink-0 self-start sm:self-auto"
          >
            <Award className="h-4 w-4" />
            <span>Bảng vàng khảo thí &rarr;</span>
          </Link>
        </div>
      </div>

      {/* CÁC TAB LỰA CHỌN PHÂN BAN */}
      <div className="flex items-center gap-1.5 border-b border-[#E5E7EB] dark:border-[#1B317A] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveGroupTab('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeGroupTab === 'all'
              ? 'bg-[#0F172A] dark:bg-[#1746D1] text-white'
              : 'text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-[#0D2063]'
          }`}
        >
          Tất cả ({subjects.length})
        </button>
        <button
          onClick={() => setActiveGroupTab('T')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeGroupTab === 'T'
              ? 'bg-[#0F3D9E] text-white'
              : 'text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-[#0D2063]'
          }`}
        >
          Tổ Tự Nhiên
        </button>
        <button
          onClick={() => setActiveGroupTab('X')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeGroupTab === 'X'
              ? 'bg-[#0F3D9E] text-white'
              : 'text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-[#0D2063]'
          }`}
        >
          Tổ Xã Hội
        </button>
        <button
          onClick={() => setActiveGroupTab('ENG')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeGroupTab === 'ENG'
              ? 'bg-[#0F3D9E] text-white'
              : 'text-[#475569] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-[#0D2063]'
          }`}
        >
          Ngoại Ngữ
        </button>
      </div>

      {/* LƯỚI THẺ MÔN HỌC ĐỒNG BỘ, TINH GỌN */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSubjects.map((sub) => {
          const stats = getSubjectStats(sub.id);
          const theme = getSubjectColorTheme(sub.name);
          const hasContent = stats.totalLessons > 0 || stats.totalExams > 0;

          return (
            <div
              key={sub.id}
              onClick={() => {
                setSelectedSubjectId(sub.id);
                setSubjectViewTab('lessons');
              }}
              className={`group relative overflow-hidden rounded-xl border border-[#E5E7EB] dark:border-[#1B317A] bg-white dark:bg-[#0B1B55]/85 p-4 sm:p-5 transition-all duration-150 flex flex-col justify-between gap-4 cursor-pointer hover:border-[#0F3D9E]/50 dark:hover:border-cyan-400/50 hover:shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] ${
                hasContent ? '' : 'opacity-80 hover:opacity-100'
              }`}
            >
              {/* Dải accent mảnh 3px bên trái */}
              <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${theme.borderAccent}`} />

              <div className="space-y-3 pl-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-9 h-9 rounded-lg ${theme.iconBg} ${theme.iconColor} border ${theme.iconBorder} flex items-center justify-center`}>
                    <SubjectIcon name={sub.name} className="h-4.5 w-4.5" />
                  </div>
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#64748B] dark:text-slate-400">
                    {theme.shortCode}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold font-heading text-base text-[#0F172A] dark:text-white group-hover:text-[#0F3D9E] dark:group-hover:text-cyan-300 transition-colors m-0">
                    {sub.name}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 m-0 tabular-nums">
                    {stats.totalChapters} chương &bull; {stats.totalLessons} bài &bull; {stats.totalExams} đề thi
                  </p>
                </div>
              </div>

              {/* Tiến độ hoàn thành */}
              <div className="space-y-1.5 pt-3 border-t border-[#F1F5F9] dark:border-[#1B317A] pl-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#64748B] dark:text-slate-400 text-[11px] font-medium">Tiến độ</span>
                  <span className="font-bold tabular-nums text-[#0F172A] dark:text-slate-200 text-[11px]">
                    {stats.completedLessons}/{stats.totalLessons} bài ({stats.percent}%)
                  </span>
                </div>
                <div className="w-full bg-[#F1F5F9] dark:bg-[#0D2063] rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${theme.progressBar}`}
                    style={{ width: `${stats.percent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
