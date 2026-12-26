'use client';

import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Award, Clock, ChevronRight, CheckCircle2, 
  ChevronDown, ChevronUp, BookOpen, Search, Sparkles,
  FileCheck, Target, Layers, ArrowRight, ArrowLeft, RotateCcw, Calendar, TrendingUp, Trophy,
  History, Eye, FileText, Check, AlertCircle, Lightbulb
} from 'lucide-react';
import Link from 'next/link';
import StudentSubmissionDetailModal from '@/components/exam/StudentSubmissionDetailModal';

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

interface Exam {
  id: string;
  subject_id: string;
  lesson_id?: string | null;
  title: string;
  duration_minutes: number;
  exam_type?: string;
  subjects?: { name: string };
  lessons?: { title: string; chapter_id: string };
}

export type StudentExamCategory = 
  | 'topic' 
  | 'regular' 
  | 'mid_term_1' 
  | 'final_term_1' 
  | 'mid_term_2' 
  | 'final_term_2' 
  | 'thptqg' 
  | 'vsat' 
  | 'dgnl'
  | 'history';

interface ExamResult {
  id: string;
  exam_id: string;
  score: number;
  correct_answers: number;
  total_questions: number;
  time_spent_seconds: number;
  created_at: string;
  answers?: any;
  exams?: any;
}

interface StudentExamsClientProps {
  subjects: Subject[];
  chapters: Chapter[];
  exams: Exam[];
  examResults: ExamResult[];
  studentId: string;
}

export default function StudentExamsClient({
  subjects,
  chapters,
  exams,
  examResults,
  studentId
}: StudentExamsClientProps) {
  const [activeCategory, setActiveCategory] = useState<StudentExamCategory>('topic');
  const [isSubPageOpen, setIsSubPageOpen] = useState<boolean>(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || '');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [inspectingSubmission, setInspectingSubmission] = useState<any | null>(null);
  const [studyMode, setStudyMode] = useState<'practice' | 'guided'>('practice');

  // Đồng bộ URL ?category=... để hỗ trợ nút Back của trình duyệt và mở trang con
  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category') as StudentExamCategory | null;
      if (cat) {
        setActiveCategory(cat);
        setIsSubPageOpen(true);
      } else {
        setIsSubPageOpen(false);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const openCategorySubPage = (catId: StudentExamCategory) => {
    setActiveCategory(catId);
    setIsSubPageOpen(true);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('category', catId);
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const backToCategoryHub = () => {
    setIsSubPageOpen(false);
    setSearchKeyword('');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('category');
      window.history.pushState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Toggle thu phóng Chương
  const toggleChapter = (chapterId: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [chapterId]: !prev[chapterId]
    }));
  };

  // Helper lấy kết quả cao nhất của đề thi
  const getBestResult = (examId: string) => {
    const results = examResults.filter(r => r.exam_id === examId);
    if (results.length === 0) return null;
    return results.reduce((prev, curr) => (Number(curr.score) > Number(prev.score) ? curr : prev), results[0]);
  };

  // Phân loại đề thi thông minh chuẩn 9 nhóm chuyên biệt FPREP
  const categorizeExam = (exam: Exam): StudentExamCategory => {
    const rawType = exam.exam_type;
    if (rawType) {
      if (rawType === 'topic' || rawType === 'lesson') return 'topic';
      if (rawType === 'regular') return 'regular';
      if (rawType === 'mid_term_1') return 'mid_term_1';
      if (rawType === 'final_term_1') return 'final_term_1';
      if (rawType === 'mid_term_2') return 'mid_term_2';
      if (rawType === 'final_term_2') return 'final_term_2';
      if (rawType === 'thptqg') return 'thptqg';
      if (rawType === 'vsat') return 'vsat';
      if (rawType === 'dgnl') return 'dgnl';
    }

    const title = (exam.title || '').toLowerCase();
    if (title.includes('vsat') || title.includes('v-sat')) return 'vsat';
    if (title.includes('đgnl') || title.includes('đánh giá năng lực') || title.includes('tsa') || title.includes('hsa') || title.includes('tư duy')) return 'dgnl';
    if (title.includes('thpt') || title.includes('tốt nghiệp') || title.includes('quốc gia') || title.includes('thi thử')) return 'thptqg';
    
    // Giữa kỳ & Cuối kỳ
    if (title.includes('giữa kỳ 1') || title.includes('giữa kì 1') || title.includes('gki 1') || title.includes('gk 1') || title.includes('gk1')) return 'mid_term_1';
    if (title.includes('cuối kỳ 1') || title.includes('cuối kì 1') || title.includes('cki 1') || title.includes('ck 1') || title.includes('ck1') || title.includes('học kỳ 1') || title.includes('học kì 1') || title.includes('hk1') || title.includes('hk 1')) return 'final_term_1';
    if (title.includes('giữa kỳ 2') || title.includes('giữa kì 2') || title.includes('gki 2') || title.includes('gk 2') || title.includes('gk2')) return 'mid_term_2';
    if (title.includes('cuối kỳ 2') || title.includes('cuối kì 2') || title.includes('cki 2') || title.includes('ck 2') || title.includes('ck2') || title.includes('học kỳ 2') || title.includes('học kì 2') || title.includes('hk2') || title.includes('hk 2')) return 'final_term_2';

    // Thường xuyên
    if (title.includes('thường xuyên') || title.includes('15p') || title.includes('15 phút') || title.includes('10p') || title.includes('miệng')) return 'regular';

    // Xử lý các đề gán 'test' cũ trong database
    if (rawType === 'test') {
      if (title.includes('giữa') || title.includes('45') || title.includes('1 tiết')) return 'mid_term_1';
      if (title.includes('cuối') || title.includes('học kỳ')) return 'final_term_1';
      return 'regular';
    }

    if (exam.lesson_id || title.includes('chủ đề') || title.includes('chuyên đề') || title.includes('bài tập') || title.includes('luyện tập')) return 'topic';

    return 'topic';
  };

  const selectedSubject = subjects.find(s => s.id === selectedSubjectId) || subjects[0];
  const subjectChapters = chapters.filter(c => c.subject_id === selectedSubject?.id);

  // Đề thi đã lọc theo danh mục & môn (sắp xếp tự nhiên Đề 01 -> 02 -> 03...)
  const filteredExams = exams
    .filter(exam => {
      const cat = categorizeExam(exam);
      if (cat !== activeCategory) return false;
      if (activeCategory !== 'topic' && selectedSubjectId && exam.subject_id !== selectedSubjectId) {
        if (selectedSubjectId !== 'all' && exam.subject_id !== selectedSubjectId) return false;
      }
      if (searchKeyword.trim()) {
        const kw = searchKeyword.toLowerCase();
        return (exam.title || '').toLowerCase().includes(kw);
      }
      return true;
    })
    .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'vi', { numeric: true, sensitivity: 'base' }));

  // Render dòng đề thi dạng List chuẩn Future Blue 2.0
  const renderExamCard = (exam: Exam, idx: number) => {
    const bestRes = getBestResult(exam.id);
    const hasTaken = Boolean(bestRes);
    const isVsatItem = exam.exam_type === 'vsat' || (exam.title || '').toLowerCase().includes('vsat') || (exam.title || '').toLowerCase().includes('v-sat');
    const maxScoreLabel = isVsatItem || Number(bestRes?.score) > 10 ? 150 : 10;

    return (
      <div 
        key={exam.id}
        className="p-4 sm:px-5 rounded-2xl bg-white dark:bg-[#0B1B55]/80 border border-[#E2E8F0] dark:border-[#1B317A] flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-[0_2px_12px_-2px_rgba(11,27,85,0.04)] hover:shadow-[0_6px_24px_rgba(23,70,209,0.12)] hover:border-[#1746D1]/50 transition-all group"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B1B55] to-[#1746D1] text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
            {idx + 1}
          </div>

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 
                className="font-bold font-heading text-sm sm:text-[15px] text-[#14213D] dark:text-white m-0 leading-snug group-hover:text-[#1746D1] dark:group-hover:text-[#00DFFF] transition-colors"
                title={exam.title}
              >
                {exam.title}
              </h4>
              {hasTaken ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-black shrink-0 font-body">
                  {bestRes?.score}/{maxScoreLabel}đ
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[#1746D1] dark:text-blue-300 text-[10px] font-bold shrink-0 font-body">
                  Mới
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold font-body">
              <span className="flex items-center gap-1 text-[#64748B] dark:text-slate-300 bg-[#F1F5F9] dark:bg-slate-800 px-2.5 py-0.5 rounded-md border border-[#E2E8F0] dark:border-slate-700 text-[11px]">
                <Clock className="h-3 w-3 text-[#1746D1] dark:text-cyan-400" /> {exam.duration_minutes} phút
              </span>
              {exam.subjects?.name && (
                <span className="bg-[#1746D1]/10 text-[#1746D1] dark:text-blue-300 border border-[#1746D1]/20 px-2.5 py-0.5 rounded-md text-[10px] font-bold">
                  {exam.subjects.name}
                </span>
              )}
              {hasTaken ? (
                <span className="text-[#16A36A] text-[11px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A36A]" /> Đã nộp bài ({`Đúng ${bestRes?.correct_answers}/${bestRes?.total_questions} câu`})
                </span>
              ) : (
                <span className="text-[11px] text-[#64748B] dark:text-slate-400 font-semibold">
                  Chưa làm bài
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E2E8F0] dark:border-slate-800 font-body">
          <div className="flex items-center gap-1.5 shrink-0">
            {hasTaken && (
              <button
                type="button"
                onClick={() => {
                  setInspectingSubmission({
                    ...bestRes,
                    exams: exam
                  });
                }}
                className="px-3 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs"
                title="Xem lại bài đã làm"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Xem lại</span>
              </button>
            )}

            <Link
              href={`/dashboard/student/exams/${exam.id}${studyMode === 'guided' ? '?mode=guided' : ''}`}
              className={studyMode === 'guided'
                ? "px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-95 text-white shadow-xs text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                : hasTaken 
                ? "px-2.5 py-1.5 rounded-xl bg-[#F1F5F9] hover:bg-slate-200 dark:bg-slate-800 text-[#14213D] dark:text-white border border-[#E2E8F0] dark:border-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer" 
                : "px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#0B1B55] to-[#1746D1] hover:opacity-95 text-white shadow-xs text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"}
            >
              {studyMode === 'guided' ? (
                <>
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{hasTaken ? 'Ôn có gợi ý' : 'Luyện có hướng dẫn'}</span>
                </>
              ) : hasTaken ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" /> Luyện lại
                </>
              ) : (
                <>
                  Làm bài ngay <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </Link>
          </div>
        </div>
      </div>
    );
  };

  const categories = [
    { id: 'topic', label: 'Luyện Theo Chủ Đề', icon: <BookOpen className="h-5 w-5" />, desc: 'Theo từng bài học & chủ đề', count: exams.filter(e => categorizeExam(e) === 'topic').length },
    { id: 'regular', label: 'Kiểm Tra Thường Xuyên', icon: <Clock className="h-5 w-5" />, desc: 'Kiểm tra 15 phút & thường xuyên', count: exams.filter(e => categorizeExam(e) === 'regular').length },
    { id: 'mid_term_1', label: 'Kiểm Tra Giữa Kỳ 1', icon: <Calendar className="h-5 w-5" />, desc: 'Đề kiểm tra giữa học kỳ 1', count: exams.filter(e => categorizeExam(e) === 'mid_term_1').length },
    { id: 'final_term_1', label: 'Kiểm Tra Cuối Kỳ 1', icon: <CheckCircle2 className="h-5 w-5" />, desc: 'Đề kiểm tra cuối học kỳ 1', count: exams.filter(e => categorizeExam(e) === 'final_term_1').length },
    { id: 'mid_term_2', label: 'Kiểm Tra Giữa Kỳ 2', icon: <Calendar className="h-5 w-5" />, desc: 'Đề kiểm tra giữa học kỳ 2', count: exams.filter(e => categorizeExam(e) === 'mid_term_2').length },
    { id: 'final_term_2', label: 'Kiểm Tra Cuối Kỳ 2', icon: <CheckCircle2 className="h-5 w-5" />, desc: 'Đề kiểm tra cuối học kỳ 2', count: exams.filter(e => categorizeExam(e) === 'final_term_2').length },
    { id: 'thptqg', label: 'Thi Thử Tốt Nghiệp', icon: <Target className="h-5 w-5" />, desc: 'Chuẩn cấu trúc THPT Quốc Gia', count: exams.filter(e => categorizeExam(e) === 'thptqg').length },
    { id: 'vsat', label: 'Kỳ Thi V-SAT', icon: <TrendingUp className="h-5 w-5" />, desc: 'Đánh giá năng lực V-SAT', count: exams.filter(e => categorizeExam(e) === 'vsat').length },
    { id: 'dgnl', label: 'Đánh Giá Năng Lực', icon: <Sparkles className="h-5 w-5" />, desc: 'Ôn luyện kỳ thi HSA & TSA', count: exams.filter(e => categorizeExam(e) === 'dgnl').length },
    { id: 'history', label: 'Lịch Sử Làm Bài', icon: <History className="h-5 w-5" />, desc: 'Xem lại bài thi & đáp án', count: examResults.length },
  ];

  const getCatTheme = (id: string, isActive: boolean) => {
    if (isActive) {
      return {
        card: 'bg-gradient-to-br from-[#0B1B55] via-[#1746D1] to-[#087CFF] border-[#087CFF] text-white shadow-lg shadow-blue-500/25 ring-2 ring-[#00DFFF]/40',
        icon: 'bg-white/15 text-[#00DFFF] border-white/25',
        badge: 'bg-white text-[#0B1B55] font-black shadow-2xs',
        title: 'text-white',
        desc: 'text-blue-100/90'
      };
    }

    if (id === 'history') {
      return {
        card: 'bg-white dark:bg-[#0B1B55]/90 border-[#E2E8F0] dark:border-[#1B317A] hover:border-cyan-400 hover:shadow-md shadow-sm',
        icon: 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-200/70 dark:border-cyan-500/30',
        badge: 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/35',
        title: 'text-[#14213D] dark:text-white',
        desc: 'text-[#64748B] dark:text-slate-400'
      };
    }

    if (id === 'topic') {
      return {
        card: 'bg-white dark:bg-[#0B1B55]/90 border-[#E2E8F0] dark:border-[#1B317A] hover:border-emerald-400 hover:shadow-md shadow-sm',
        icon: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/30',
        badge: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35',
        title: 'text-[#14213D] dark:text-white',
        desc: 'text-[#64748B] dark:text-slate-400'
      };
    }
    if (id.includes('term') || id === 'regular') {
      return {
        card: 'bg-white dark:bg-[#0B1B55]/90 border-[#E2E8F0] dark:border-[#1B317A] hover:border-orange-400 hover:shadow-md shadow-sm',
        icon: 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-200/70 dark:border-orange-500/30',
        badge: 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-500/35',
        title: 'text-[#14213D] dark:text-white',
        desc: 'text-[#64748B] dark:text-slate-400'
      };
    }
    if (id === 'vsat' || id === 'dgnl') {
      return {
        card: 'bg-white dark:bg-[#0B1B55]/90 border-[#E2E8F0] dark:border-[#1B317A] hover:border-purple-400 hover:shadow-md shadow-sm',
        icon: 'bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-200/70 dark:border-purple-500/30',
        badge: 'bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/35',
        title: 'text-[#14213D] dark:text-white',
        desc: 'text-[#64748B] dark:text-slate-400'
      };
    }
    // thptqg or default
    return {
      card: 'bg-white dark:bg-[#0B1B55]/90 border-[#E2E8F0] dark:border-[#1B317A] hover:border-[#087CFF] hover:shadow-md shadow-sm',
      icon: 'bg-blue-50 dark:bg-blue-500/15 text-[#1746D1] dark:text-cyan-400 border-blue-200/70 dark:border-cyan-500/30',
      badge: 'bg-blue-50 dark:bg-blue-500/20 text-[#1746D1] dark:text-cyan-300 border border-blue-200 dark:border-cyan-500/35',
      title: 'text-[#14213D] dark:text-white',
      desc: 'text-[#64748B] dark:text-slate-400'
    };
  };

  const currentCategoryMeta = categories.find(c => c.id === activeCategory) || categories[0];

  return (
    <div className="space-y-5 animate-fade-in">
      
      {/* THANH TRUY CẬP BẢNG VÀNG */}
      <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#1B317A] bg-white dark:bg-[#0B1B55]/90 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.07)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#FBBF24]" />
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#EA580C] to-[#F59E0B] text-white shadow-[0_5px_12px_-3px_rgba(234,88,12,0.45)] flex items-center justify-center shrink-0">
              <Trophy className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-[13px] font-bold text-[#0B1B55] dark:text-white">
                  Bảng vàng khảo thí tuần &amp; tháng
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA] hidden sm:inline">
                  Top 3 + Top 7
                </span>
              </div>
              <p className="text-xs text-[#475569] dark:text-slate-300 m-0 mt-0.5 truncate">
                Làm bài thi để tích lũy điểm số và ghi danh trên bảng xếp hạng.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/student/leaderboard"
            className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#1746D1] to-[#2563EB] hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_4px_12px_-3px_rgba(23,70,209,0.45)] transition-all shrink-0 self-start sm:self-auto"
          >
            <span>Xem bảng vàng</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* BỘ CHỌN 2 CHẾ ĐỘ LÀM BÀI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setStudyMode('practice')}
          className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
            studyMode === 'practice'
              ? 'bg-[#0F3D9E] border-[#0F3D9E] text-white shadow-[0_6px_18px_-6px_rgba(15,61,158,0.45)]'
              : 'bg-white dark:bg-[#0B1B55]/85 border-[#E5E7EB] dark:border-[#1B317A] hover:border-[#0F3D9E]/45 text-[#0F172A] dark:text-white'
          }`}
        >
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
            studyMode === 'practice'
              ? 'bg-white/15 border-white/25 text-white'
              : 'bg-[#F8FAFC] dark:bg-[#0D2063] border-[#E5E7EB] dark:border-[#1E357E] text-[#475569] dark:text-slate-300'
          }`}>
            <ClipboardList className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-bold">
                Luyện đề chuẩn
              </span>
              {studyMode === 'practice' && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/20 text-white">
                  Đang chọn
                </span>
              )}
            </div>
            <p className={`text-xs m-0 mt-1 leading-relaxed ${
              studyMode === 'practice' ? 'text-blue-100' : 'text-[#64748B] dark:text-slate-400'
            }`}>
              Đếm ngược như phòng thi thật, chấm điểm và xem đáp án sau khi nộp.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStudyMode('guided')}
          className={`p-4 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
            studyMode === 'guided'
              ? 'bg-[#B45309] border-[#B45309] text-white shadow-[0_6px_18px_-6px_rgba(180,83,9,0.4)]'
              : 'bg-white dark:bg-[#0B1B55]/85 border-[#E5E7EB] dark:border-[#1B317A] hover:border-[#B45309]/45 text-[#0F172A] dark:text-white'
          }`}
        >
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
            studyMode === 'guided'
              ? 'bg-white/15 border-white/25 text-white'
              : 'bg-[#F8FAFC] dark:bg-[#0D2063] border-[#E5E7EB] dark:border-[#1E357E] text-[#475569] dark:text-slate-300'
          }`}>
            <Lightbulb className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-bold">
                Luyện đề có hướng dẫn
              </span>
              {studyMode === 'guided' && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/20 text-white">
                  Đang chọn
                </span>
              )}
            </div>
            <p className={`text-xs m-0 mt-1 leading-relaxed ${
              studyMode === 'guided' ? 'text-amber-100' : 'text-[#64748B] dark:text-slate-400'
            }`}>
              Gợi ý phương pháp giải và công thức trọng tâm — không đưa sẵn đáp án.
            </p>
          </div>
        </button>
      </div>

      {/* TRANG CHÍNH: BỘ CHỌN 10 DANH MỤC ĐỀ THI LỚN */}
      {!isSubPageOpen ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {categories.map((cat) => {
            const tilePalette: Record<string, { border: string; topBar: string; icon: string; badge: string; title: string; bg: string }> = {
              topic:        { border: 'border-[#10B981]/65 hover:border-[#059669]', topBar: 'from-[#059669] to-[#10B981]', icon: 'from-[#059669] to-[#10B981]', badge: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]', title: 'text-[#065F46] dark:text-emerald-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#F0FDF4] dark:from-[#0B1B55] dark:to-[#072B24]' },
              regular:      { border: 'border-[#F59E0B]/70 hover:border-[#D97706]', topBar: 'from-[#D97706] to-[#F59E0B]', icon: 'from-[#D97706] to-[#F59E0B]', badge: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]', title: 'text-[#92400E] dark:text-amber-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FFFBEB] dark:from-[#0B1B55] dark:to-[#2B1F07]' },
              mid_term_1:   { border: 'border-[#EA580C]/65 hover:border-[#C2410C]', topBar: 'from-[#C2410C] to-[#FB923C]', icon: 'from-[#EA580C] to-[#FB923C]', badge: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]', title: 'text-[#9A3412] dark:text-orange-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FFF7ED] dark:from-[#0B1B55] dark:to-[#2B1407]' },
              final_term_1: { border: 'border-[#E11D48]/60 hover:border-[#BE123C]', topBar: 'from-[#BE123C] to-[#F43F5E]', icon: 'from-[#E11D48] to-[#F43F5E]', badge: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]', title: 'text-[#9F1239] dark:text-rose-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FFF1F2] dark:from-[#0B1B55] dark:to-[#2B0A16]' },
              mid_term_2:   { border: 'border-[#0284C7]/65 hover:border-[#0369A1]', topBar: 'from-[#0369A1] to-[#38BDF8]', icon: 'from-[#0284C7] to-[#38BDF8]', badge: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]', title: 'text-[#075985] dark:text-sky-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#F0F9FF] dark:from-[#0B1B55] dark:to-[#072138]' },
              final_term_2: { border: 'border-[#4F46E5]/65 hover:border-[#3730A3]', topBar: 'from-[#3730A3] to-[#6366F1]', icon: 'from-[#4F46E5] to-[#6366F1]', badge: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]', title: 'text-[#312E81] dark:text-indigo-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#EEF2FF] dark:from-[#0B1B55] dark:to-[#13143F]' },
              thptqg:       { border: 'border-[#1746D1]/75 hover:border-[#0B1B55]', topBar: 'from-[#0B1B55] via-[#1746D1] to-[#2563EB]', icon: 'from-[#1746D1] to-[#2563EB]', badge: 'bg-[#EFF6FF] text-[#1746D1] border-[#BFDBFE]', title: 'text-[#0B1B55] dark:text-blue-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#EFF6FF] dark:from-[#0B1B55] dark:to-[#0A1F5C]' },
              vsat:         { border: 'border-[#9333EA]/65 hover:border-[#7E22CE]', topBar: 'from-[#7E22CE] to-[#A855F7]', icon: 'from-[#9333EA] to-[#A855F7]', badge: 'bg-[#FAF5FF] text-[#7E22CE] border-[#E9D5FF]', title: 'text-[#581C87] dark:text-purple-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FAF5FF] dark:from-[#0B1B55] dark:to-[#230E3D]' },
              dgnl:         { border: 'border-[#DB2777]/65 hover:border-[#BE185D]', topBar: 'from-[#BE185D] to-[#EC4899]', icon: 'from-[#DB2777] to-[#EC4899]', badge: 'bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]', title: 'text-[#831843] dark:text-pink-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#FDF2F8] dark:from-[#0B1B55] dark:to-[#2E0B1E]' },
              history:      { border: 'border-[#0891B2]/65 hover:border-[#0E7490]', topBar: 'from-[#0E7490] to-[#22D3EE]', icon: 'from-[#0891B2] to-[#22D3EE]', badge: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]', title: 'text-[#155E75] dark:text-cyan-200', bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#ECFEFF] dark:from-[#0B1B55] dark:to-[#072633]' },
            };
            const tp = tilePalette[cat.id] || tilePalette.thptqg;

            return (
              <button
                key={cat.id}
                onClick={() => openCategorySubPage(cat.id as StudentExamCategory)}
                className={`group relative overflow-hidden rounded-2xl border-2 min-h-[158px] text-center transition-all duration-200 flex flex-col cursor-pointer shadow-[0_4px_14px_-6px_rgba(15,23,42,0.12)] hover:-translate-y-1 hover:shadow-[0_12px_24px_-8px_rgba(15,23,42,0.2)] ${tp.border} ${tp.bg}`}
              >
                <div className={`h-1 w-full bg-gradient-to-r ${tp.topBar}`} />

                {/* Số lượng đề góc phải trên */}
                <span className={`absolute top-3.5 right-3 text-[11px] font-extrabold tabular-nums px-2 py-0.5 rounded-full border ${tp.badge}`}>
                  {cat.count} đề
                </span>

                {/* Nội dung căn giữa: Icon tròn màu đậm + Tiêu đề lớn không viết tắt */}
                <div className="flex-1 flex flex-col items-center justify-center gap-2.5 px-3.5 py-5">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br text-white shadow-md flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${tp.icon}`}>
                    {cat.icon}
                  </div>
                  <span className={`block text-[15px] sm:text-base font-black leading-snug tracking-tight ${tp.title}`}>
                    {cat.label}
                  </span>
                  <span className="text-[11px] font-medium text-[#475569] dark:text-slate-300 leading-tight line-clamp-1">
                    {cat.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* TRANG CON: DANH SÁCH ĐỀ THI CỦA MỤC ĐÃ CHỌN */
        <div className="space-y-5 animate-fade-in">
          {/* Thanh điều hướng quay lại danh mục lớn */}
          <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={backToCategoryHub}
                className="px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#0D2063] hover:bg-[#1746D1] hover:text-white text-[#14213D] dark:text-white border border-[#E2E8F0] dark:border-[#1B317A] text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Quay lại Danh mục</span>
              </button>
              <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#14213D] dark:text-white min-w-0">
                <span className="text-[#64748B] dark:text-slate-400 hidden sm:inline font-bold">Kho đề</span>
                <ChevronRight className="h-4 w-4 text-[#64748B] hidden sm:inline shrink-0" />
                <span className="text-[#1746D1] dark:text-[#00DFFF] flex items-center gap-1.5 truncate">
                  {currentCategoryMeta.icon}
                  <span className="truncate">{currentCategoryMeta.label}</span>
                </span>
              </div>
            </div>

            <span className="text-xs font-black px-3 py-1 rounded-full bg-[#1746D1]/10 text-[#1746D1] dark:bg-[#00DFFF]/15 dark:text-[#00DFFF] border border-[#1746D1]/20 shrink-0">
              {currentCategoryMeta.count} đề
            </span>
          </div>

          {/* THANH BỘ LỌC MÔN HỌC & TÌM KIẾM */}
      <div className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        
        {/* Lựa chọn môn học */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 max-w-full">
          <span className="text-xs font-extrabold text-[#1746D1] dark:text-[#00DFFF] uppercase shrink-0 mr-1 flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[#1746D1] dark:text-[#00DFFF]" /> Môn học:
          </span>
          {subjects.map((sub) => {
            const isSelected = selectedSubjectId === sub.id;
            const subExamCount = exams.filter(e => e.subject_id === sub.id).length;
            return (
              <button
                key={sub.id}
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                  isSelected
                    ? 'bg-[#0B1B55] dark:bg-[#1746D1] text-white border-[#0B1B55] dark:border-[#087CFF] shadow-sm font-extrabold'
                    : 'bg-[#F1F5F9] dark:bg-[#0D2063] text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-[#1B317A] hover:border-[#1746D1]/40 hover:bg-blue-50 dark:hover:bg-[#15276B] hover:text-[#1746D1]'
                }`}
              >
                <span>{sub.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-white dark:bg-[#0B1B55] text-[#64748B] dark:text-slate-300 border border-[#E2E8F0] dark:border-[#1B317A]'
                }`}>
                  {subExamCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ô tìm kiếm đề */}
        <div className="relative w-full md:w-64 shrink-0">
          <input
            type="text"
            placeholder="Tìm kiếm đề thi..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="w-full bg-[#F8FAFC] dark:bg-[#0D2063] border border-[#E2E8F0] dark:border-[#1B317A] rounded-xl px-3 py-2 pl-8 text-xs font-semibold text-[#14213D] dark:text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1746D1] focus:ring-2 focus:ring-[#1746D1]/15 transition-colors"
          />
          <Search className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400 absolute left-2.5 top-2.5" />
        </div>

      </div>

      {/* NỘI DUNG THEO TỪNG TAB */}
      
      {/* 1. NẾU LÀ TAB LUYỆN TẬP THEO BÀI & CHỦ ĐỀ (MÔN > CHƯƠNG > BÀI) */}
      {activeCategory === 'topic' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1B317A] pb-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold font-heading text-[#14213D] dark:text-white flex items-center gap-2 m-0">
                <BookOpen className="h-4.5 w-4.5 text-[#1746D1] dark:text-[#00DFFF]" />
                Luyện tập môn {selectedSubject?.name} theo Chủ đề & Bài học
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium m-0 mt-0.5">
                Chọn chương học và mở từng bài để làm bài tập trắc nghiệm củng cố kiến thức theo chủ đề.
              </p>
            </div>
          </div>

          {subjectChapters.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#0B1B55]/90 border border-dashed border-[#CBD5E1] dark:border-[#1B317A] rounded-2xl">
              <BookOpen className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 opacity-50" />
              <p className="font-bold text-[#64748B] dark:text-slate-400 text-sm m-0">Chưa có dữ liệu bài học cho môn học này.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {subjectChapters.map((chap, chapIdx) => {
                const isExpanded = expandedChapters[chap.id] !== false; // Mặc định mở
                const lessons = chap.lessons || [];

                return (
                  <div key={chap.id} className="bg-white dark:bg-[#0B1B55]/90 border border-[#E2E8F0] dark:border-[#1B317A] rounded-2xl overflow-hidden shadow-sm">
                    {/* Header Chương */}
                    <button
                      onClick={() => toggleChapter(chap.id)}
                      className="w-full p-4 flex items-center justify-between bg-[#F8FAFC] dark:bg-[#0D2063]/80 hover:bg-blue-50/70 dark:hover:bg-[#15276B] transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/20 text-[#1746D1] dark:text-[#00DFFF] font-black text-xs flex items-center justify-center border border-blue-200 dark:border-blue-500/30 shrink-0">
                          {chapIdx + 1}
                        </span>
                        <div>
                          <h4 className="font-extrabold text-[15px] text-[#14213D] dark:text-white m-0">{chap.title}</h4>
                          <span className="text-[11px] text-[#64748B] dark:text-slate-400 font-semibold">{lessons.length} Bài học</span>
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg text-[#64748B] dark:text-slate-400">
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-[#1746D1] dark:text-[#00DFFF]" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>

                    {/* Danh sách Bài học & Đề thi tương ứng */}
                    {isExpanded && (
                      <div className="p-4 sm:p-5 space-y-4 border-t border-[#E2E8F0] dark:border-[#1B317A] bg-white dark:bg-[#0B1B55]/60">
                        {lessons.length === 0 ? (
                          <p className="text-xs text-[#64748B] dark:text-slate-400 italic pl-2 m-0">Chưa có bài học trong chương này.</p>
                        ) : (
                          lessons.map((les, lesIdx) => {
                            const lessonExams = exams.filter(e => e.lesson_id === les.id || (categorizeExam(e) === 'topic' && e.title.toLowerCase().includes(`bài ${lesIdx + 1}`)));

                            return (
                              <div key={les.id} className="space-y-2.5 pl-3.5 border-l-2 border-[#1746D1]/35 dark:border-[#00DFFF]/40">
                                <div className="flex items-center justify-between gap-2">
                                  <h5 className="font-bold text-[13px] sm:text-[14px] text-[#14213D] dark:text-white flex items-center gap-2 m-0">
                                    <span className="text-[#1746D1] dark:text-[#00DFFF] font-extrabold">Bài {lesIdx + 1}:</span> {les.title}
                                  </h5>
                                  <span className="text-[10px] font-bold text-[#1746D1] dark:text-cyan-300 bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-2.5 py-0.5 rounded-full shrink-0">
                                    {lessonExams.length} Đề luyện tập
                                  </span>
                                </div>

                                {lessonExams.length === 0 ? (
                                  <p className="text-xs text-[#64748B] dark:text-slate-400 italic pl-2 m-0">Chưa có đề luyện tập cho bài học này.</p>
                                ) : (
                                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 pt-1">
                                    {lessonExams.map(renderExamCard)}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : activeCategory === 'history' ? (
        /* 2. LỊCH SỬ LÀM BÀI CỦA HỌC SINH */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E2E8F0] dark:border-[#1B317A] pb-3 gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold font-heading text-[#14213D] dark:text-white flex items-center gap-2 m-0">
                <History className="h-5 w-5 text-[#1746D1] dark:text-[#00DFFF]" />
                Lịch Sử Làm Bài & Khảo Thí Của Bạn ({examResults.length} lượt nộp)
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium m-0 mt-0.5">
                Xem lại chi tiết từng lần làm bài: điểm số, câu đúng, câu sai, đáp án bạn đã chọn và lời giải chi tiết.
              </p>
            </div>

            {examResults.length > 0 && (
              <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-xl shrink-0 self-start sm:self-auto">
                Điểm TB: {(examResults.reduce((sum, r) => sum + Number(r.score || 0), 0) / examResults.length).toFixed(1)}/10đ
              </span>
            )}
          </div>

          {examResults.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#0B1B55]/90 border border-dashed border-[#CBD5E1] dark:border-[#1B317A] rounded-2xl">
              <History className="h-10 w-10 text-[#94A3B8] mx-auto mb-3 opacity-50" />
              <p className="font-bold text-[#64748B] dark:text-slate-400 text-sm m-0">
                Bạn chưa hoàn thành bài thi nào.
              </p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Hãy chọn một đề thi và bắt đầu thử sức ngay để theo dõi tiến độ học tập!
              </p>
              <button
                onClick={() => setActiveCategory('topic')}
                className="btn-primary text-xs py-2 px-5 font-bold shadow-xs inline-flex items-center gap-1.5"
              >
                <BookOpen className="h-3.5 w-3.5" /> Bắt đầu luyện tập
              </button>
            </div>
          ) : (
            <div className="grid gap-3.5">
              {examResults
                .filter(res => {
                  if (!searchKeyword.trim()) return true;
                  const kw = searchKeyword.toLowerCase();
                  const title = (res.exams?.title || exams.find(e => e.id === res.exam_id)?.title || '').toLowerCase();
                  return title.includes(kw);
                })
                .map((res, idx) => {
                  const examItem = res.exams || exams.find(e => e.id === res.exam_id);
                  const examTitle = examItem?.title || 'Đề thi trắc nghiệm';
                  const subjectName = examItem?.subjects?.name || subjects.find(s => s.id === examItem?.subject_id)?.name;
                  const dateStr = new Date(res.created_at).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  });

                  return (
                    <div
                      key={res.id || idx}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0B1B55]/80 border border-[#E2E8F0] dark:border-[#1B317A] shadow-xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 border font-black ${
                          res.score >= 8
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                            : res.score >= 5
                            ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                        }`}>
                          <span className="text-base leading-none">{res.score}</span>
                          <span className="text-[9px] opacity-75">điểm</span>
                        </div>

                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-extrabold text-sm sm:text-base text-foreground m-0 truncate" title={examTitle}>
                              {examTitle}
                            </h4>
                            {subjectName && (
                              <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">
                                {subjectName}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-medium">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-muted-foreground" /> {dateStr}
                            </span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-1 font-semibold text-foreground">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Đúng {res.correct_answers}/{res.total_questions} câu
                            </span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-muted-foreground" /> {Math.floor((res.time_spent_seconds || 0) / 60)}p {(res.time_spent_seconds || 0) % 60}s
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectingSubmission({
                              ...res,
                              exams: examItem || { title: examTitle }
                            });
                          }}
                          className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Xem lại bài làm</span>
                        </button>

                        {res.exam_id && (
                          <Link
                            href={`/dashboard/student/exams/${res.exam_id}`}
                            className="px-3.5 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Làm lại</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      ) : (
        /* 3. CÁC PHÂN LOẠI ĐỀ THI KHÁC (THƯỜNG XUYÊN, GIỮA KỲ, CUỐI KỲ, THPTQG, VSAT, ĐGNL) */
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1B317A] pb-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold font-heading text-[#14213D] dark:text-white flex items-center gap-2 m-0">
                <span className="text-[#1746D1] dark:text-[#00DFFF]">{currentCategoryMeta.icon}</span>
                {currentCategoryMeta.label} ({selectedSubject?.name})
              </h3>
              <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium m-0 mt-0.5">
                {currentCategoryMeta.desc}
              </p>
            </div>
          </div>

          {filteredExams.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#0B1B55]/90 border border-dashed border-[#CBD5E1] dark:border-[#1B317A] rounded-2xl">
              <span className="inline-block p-3 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-[#1746D1] dark:text-[#00DFFF] mb-3">
                {currentCategoryMeta.icon}
              </span>
              <p className="font-bold text-[#64748B] dark:text-slate-400 text-sm m-0">
                Hiện chưa có đề thi thuộc mục &quot;{currentCategoryMeta.label}&quot; cho môn {selectedSubject?.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredExams.map((exam, idx) => renderExamCard(exam, idx))}
            </div>
          )}
        </div>
      )}
        </div>
      )}

      {/* MODAL XEM CHI TIẾT BÀI LÀM ĐÃ NỘP CỦA HỌC SINH */}
      <StudentSubmissionDetailModal
        isOpen={Boolean(inspectingSubmission)}
        onClose={() => setInspectingSubmission(null)}
        submission={inspectingSubmission}
      />

    </div>
  );
}
