'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, TrendingDown, Award, Target, Flame } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from 'recharts';
import DashboardLayout from '@/components/DashboardLayout';
import { performanceAPI } from '@/lib/api';
import { useStore } from '@/store/useStore';
import { format } from 'date-fns';

interface PerformanceData {
  quizTitle: string;
  course?: { title: string; color?: string };
  attempts: { score: number; percentage: number; completedAt: string }[];
  bestScore: number;
}

interface TopicData { topic: string; average: number; }

export default function PerformancePage() {
  const { user } = useStore();
  const [data, setData] = useState<{
    performanceData: PerformanceData[];
    weakTopics: TopicData[];
    strongTopics: TopicData[];
    totalQuizzes: number;
    avgScore: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?._id) {
      performanceAPI.get(user._id)
        .then(r => setData(r.data))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [user]);

  // Prepare chart data
  const scoreHistory = data?.performanceData?.flatMap(p =>
    p.attempts.map(a => ({
      date: (() => { try { return format(new Date(a.completedAt), 'MMM d'); } catch { return '?'; } })(),
      score: a.percentage,
      quiz: p.quizTitle,
    }))
  ) || [];

  const radarData = [
    ...(data?.strongTopics || []).map(t => ({ topic: t.topic.slice(0, 10), score: t.average })),
    ...(data?.weakTopics || []).map(t => ({ topic: t.topic.slice(0, 10), score: t.average })),
  ].slice(0, 6);

  const stats = [
    { label: 'Total Quizzes', value: data?.totalQuizzes || 0, icon: Target, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Average Score', value: `${Math.round(data?.avgScore || 0)}%`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Study Streak', value: `${user?.studyStreak || 0} 🔥`, icon: Flame, color: 'text-orange-600', bg: 'bg-orange-100' },
    { label: 'Strong Topics', value: data?.strongTopics?.length || 0, icon: Award, color: 'text-blue-600', bg: 'bg-blue-100' },
  ];

  if (loading) return (
    <DashboardLayout title="Performance" subtitle="Your learning analytics">
      <div className="space-y-4 max-w-5xl mx-auto">
        {[1,2,3].map(i => <div key={i} className="skeleton rounded-2xl h-48" />)}
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout title="Performance Dashboard" subtitle="Track your progress and learning analytics">
      <div className="space-y-6 max-w-5xl mx-auto">

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="stat-card">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg} mb-4`}>
                <s.icon size={18} className={s.color} />
              </div>
              <p className="text-2xl font-black gradient-text">{s.value}</p>
              <p className="text-xs font-medium mt-1" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Score History Chart */}
        {scoreHistory.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card">
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 size={18} className="text-purple-600" />
              <h2 className="font-bold" style={{ color: 'var(--text-primary)' }}>Score History</h2>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={scoreHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-card)', fontSize: '12px' }}
                  formatter={(v) => [`${v}%`, 'Score']}
                />
                <Line type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={2.5} dot={{ fill: '#7c3aed', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Weak Topics */}
          {data?.weakTopics && data.weakTopics.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card">
              <div className="flex items-center gap-2 mb-4">
                <TrendingDown size={18} className="text-red-500" />
                <h2 className="font-bold" style={{ color: 'var(--text-primary)' }}>Needs Improvement 📚</h2>
              </div>
              <div className="space-y-3">
                {data.weakTopics.map((t) => (
                  <div key={t.topic}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{t.topic}</span>
                      <span className="font-bold text-red-500">{Math.round(t.average)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${t.average}%`, background: 'var(--accent-red)' }} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Strong Topics */}
          {data?.strongTopics && data.strongTopics.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="card">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={18} className="text-green-500" />
                <h2 className="font-bold" style={{ color: 'var(--text-primary)' }}>Your Strengths 💪</h2>
              </div>
              <div className="space-y-3">
                {data.strongTopics.map((t) => (
                  <div key={t.topic}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{t.topic}</span>
                      <span className="font-bold text-green-500">{Math.round(t.average)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${t.average}%`, background: 'var(--accent-green)' }} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* Radar chart */}
        {radarData.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card">
            <h2 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>📊 Topic Radar</h2>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="topic" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Radar name="Score" dataKey="score" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.3} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} formatter={(v) => [`${v}%`, 'Score']} />
              </RadarChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {/* Recent Quiz Results */}
        {data?.performanceData && data.performanceData.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="card">
            <h2 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>📝 Recent Quiz Results</h2>
            <div className="space-y-3">
              {data.performanceData.slice(0, 5).map((p, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-xl" style={{ background: 'var(--bg-hover)' }}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white ${
                    p.bestScore >= 80 ? 'bg-green-500' : p.bestScore >= 60 ? 'bg-orange-400' : 'bg-red-400'
                  }`}>
                    {Math.round(p.bestScore)}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{p.quizTitle}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {p.course?.title} • {p.attempts.length} attempt{p.attempts.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {!data?.performanceData?.length && (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No Data Yet</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Take some quizzes to see your performance analytics here!</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
