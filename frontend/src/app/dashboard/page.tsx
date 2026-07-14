'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen, Brain, Zap, BarChart3, Calendar, Flame,
  TrendingUp, Clock, Target, Award, ArrowRight, Plus,
} from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { useStore } from '@/store/useStore';
import { coursesAPI, assignmentsAPI, performanceAPI } from '@/lib/api';
import Link from 'next/link';

const greetings = ['Good morning', 'Good afternoon', 'Good evening'];
const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return greetings[0];
  if (h < 17) return greetings[1];
  return greetings[2];
};

const aiFeatures = [
  { href: '/ai-assistant', icon: Brain, label: 'AI Assistant', desc: 'Ask anything from your notes', gradient: 'from-purple-500 to-indigo-500', emoji: '🤖' },
  { href: '/ai-quiz', icon: Zap, label: 'Quiz Generator', desc: 'Create smart quizzes', gradient: 'from-orange-400 to-pink-500', emoji: '📝' },
  { href: '/ai-summarizer', icon: BookOpen, label: 'Summarizer', desc: 'Get quick summaries', gradient: 'from-cyan-400 to-blue-500', emoji: '📖' },
  { href: '/flashcards', icon: Target, label: 'Flashcards', desc: 'Rapid revision cards', gradient: 'from-green-400 to-teal-500', emoji: '⚡' },
  { href: '/study-planner', icon: Calendar, label: 'Study Planner', desc: 'AI timetable builder', gradient: 'from-yellow-400 to-orange-500', emoji: '📅' },
  { href: '/performance', icon: BarChart3, label: 'Analytics', desc: 'Track your progress', gradient: 'from-pink-400 to-red-500', emoji: '📊' },
];

export default function DashboardPage() {
  const { user } = useStore();
  const [courses, setCourses] = useState<unknown[]>([]);
  const [assignments, setAssignments] = useState<unknown[]>([]);
  const [performance, setPerformance] = useState<{ avgScore?: number; totalQuizzes?: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [cRes, pRes] = await Promise.all([
          coursesAPI.getAll(),
          user?._id ? performanceAPI.get(user._id) : Promise.resolve({ data: {} }),
        ]);
        setCourses(cRes.data.courses || []);
        setPerformance(pRes.data || {});

        // Load assignments for first 3 courses
        const courseList = cRes.data.courses?.slice(0, 3) || [];
        const aPromises = courseList.map((c: { _id: string }) => assignmentsAPI.getByCourse(c._id));
        const aResults = await Promise.allSettled(aPromises);
        const allAssignments = aResults
          .filter((r) => r.status === 'fulfilled')
          .flatMap((r) => (r as PromiseFulfilledResult<{ data: { assignments: unknown[] } }>).value.data.assignments || []);
        setAssignments(allAssignments.slice(0, 5));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const stats = [
    { label: 'Enrolled Courses', value: courses.length, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-100', gradient: 'from-purple-500 to-indigo-500' },
    { label: 'Study Streak', value: `${user?.studyStreak || 0} 🔥`, icon: Flame, color: 'text-orange-600', bg: 'bg-orange-100', gradient: 'from-orange-400 to-red-400' },
    { label: 'Avg Quiz Score', value: `${Math.round(performance?.avgScore || 0)}%`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100', gradient: 'from-green-400 to-teal-400' },
    { label: 'Quizzes Taken', value: performance?.totalQuizzes || 0, icon: Award, color: 'text-blue-600', bg: 'bg-blue-100', gradient: 'from-blue-400 to-cyan-400' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <DashboardLayout>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8 max-w-7xl mx-auto"
      >
        {/* Hero greeting */}
        <motion.div variants={itemVariants} className="card relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-indigo-600/10 pointer-events-none" />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                {getGreeting()}, {user?.name?.split(' ')[0]} 👋
              </p>
              <h1 className="text-3xl font-bold gradient-text">Ready to learn today?</h1>
              <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {courses.length > 0
                  ? `You have ${courses.length} course${courses.length > 1 ? 's' : ''} enrolled. Keep it up!`
                  : 'Enroll in courses to start your AI-powered learning journey.'}
              </p>
            </div>
            <Link href="/courses" className="btn-primary flex-shrink-0">
              {user?.role === 'faculty' ? <><Plus size={16} /> New Course</> : <><BookOpen size={16} /> Browse Courses</>}
            </Link>
          </div>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <motion.div key={s.label} variants={itemVariants} className="stat-card">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg}`}>
                  <s.icon size={18} className={s.color} />
                </div>
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${s.gradient} opacity-10`} />
              </div>
              <p className="text-2xl font-bold mb-0.5" style={{ color: 'var(--text-primary)' }}>
                {loading ? <span className="skeleton inline-block w-12 h-7 rounded" /> : s.value}
              </p>
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* AI Features Grid */}
        <motion.div variants={itemVariants}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              🚀 AI Learning Tools
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {aiFeatures.map((f) => (
              <Link key={f.href} href={f.href}>
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="card cursor-pointer group"
                >
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                    <span className="text-2xl">{f.emoji}</span>
                  </div>
                  <h3 className="font-bold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>{f.label}</h3>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{f.desc}</p>
                  <div className="flex items-center gap-1 mt-3 text-xs font-semibold text-purple-600 group-hover:gap-2 transition-all">
                    <span>Open</span>
                    <ArrowRight size={12} />
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Recent Courses + Upcoming Assignments */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Courses */}
          <motion.div variants={itemVariants} className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>📚 My Courses</h2>
              <Link href="/courses" className="btn-ghost text-xs">View all <ArrowRight size={12} /></Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
              </div>
            ) : courses.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen size={32} className="mx-auto mb-2 text-purple-400" />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No courses yet. Browse and enroll!</p>
                <Link href="/courses" className="btn-primary mt-3 inline-flex">Browse Courses</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {(courses as Array<{ _id: string; color?: string; title: string; subject: string; faculty?: { name: string }; students?: unknown[] }>).slice(0, 4).map((c) => (
                  <Link key={c._id} href={`/courses/${c._id}`}>
                    <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-hover transition-colors cursor-pointer">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                        style={{ background: c.color || 'var(--gradient-hero)' }}>
                        {c.title.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{c.title}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {c.subject} {c.faculty ? `• ${c.faculty.name}` : ''}
                        </p>
                      </div>
                      <ArrowRight size={14} className="ml-auto flex-shrink-0" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>

          {/* Upcoming Assignments */}
          <motion.div variants={itemVariants} className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>⏰ Upcoming Deadlines</h2>
              <span className="badge badge-red">{assignments.length} due</span>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
              </div>
            ) : assignments.length === 0 ? (
              <div className="text-center py-8">
                <Clock size={32} className="mx-auto mb-2 text-green-400" />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No upcoming deadlines. You&apos;re all caught up! 🎉</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(assignments as Array<{ _id: string; title: string; dueDate: string; maxMarks?: number }>).map((a) => {
                  const daysLeft = Math.ceil((new Date(a.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  return (
                    <div key={a._id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-hover)' }}>
                      <div className={`w-2 h-12 rounded-full flex-shrink-0 ${daysLeft <= 1 ? 'bg-red-500' : daysLeft <= 3 ? 'bg-orange-400' : 'bg-green-400'}`} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{a.title}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {daysLeft <= 0 ? '⚠️ Overdue!' : daysLeft === 1 ? '🔴 Due tomorrow' : `📅 ${daysLeft} days left`}
                        </p>
                      </div>
                      <span className="badge badge-purple">{a.maxMarks || 100}pts</span>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
