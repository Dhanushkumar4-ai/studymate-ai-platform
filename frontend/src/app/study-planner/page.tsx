'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Loader2, CheckCircle, Clock, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI } from '@/lib/api';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

interface ScheduleItem {
  date: string;
  topic: string;
  duration: number;
  completed: boolean;
  notes: string;
}
interface Course { _id: string; title: string; }

export default function StudyPlannerPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [form, setForm] = useState({ courseId: '', examDate: '', dailyHours: 2, weakTopics: '' });
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(0);

  useEffect(() => { coursesAPI.getAll().then(r => setCourses(r.data.courses || [])); }, []);

  const generate = async () => {
    if (!form.courseId || !form.examDate) return toast.error('Fill all fields');
    setLoading(true);
    try {
      const { data } = await aiAPI.generateStudyPlan({
        courseId: form.courseId,
        examDate: new Date(form.examDate).toISOString(),
        dailyHours: form.dailyHours,
        weakTopics: form.weakTopics.split(',').map(t => t.trim()).filter(Boolean),
      });
      setSchedule(data.plan?.schedule || []);
      setDaysRemaining(data.daysRemaining || 0);
      toast.success('Study plan generated! 🎉');
    } catch { toast.error('Generation failed'); }
    finally { setLoading(false); }
  };

  const toggleComplete = (i: number) => {
    setSchedule(prev => prev.map((s, idx) => idx === i ? { ...s, completed: !s.completed } : s));
  };

  const completed = schedule.filter(s => s.completed).length;
  const progress = schedule.length > 0 ? Math.round((completed / schedule.length) * 100) : 0;

  return (
    <DashboardLayout title="AI Study Planner" subtitle="Personalized revision timetable based on your exam date">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Form */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2">
            <Calendar size={20} className="text-purple-600" />
            <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Create Study Plan</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course</label>
              <div className="relative">
                <select value={form.courseId} onChange={e => setForm({...form, courseId: e.target.value})} className="input appearance-none pr-8">
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Exam Date</label>
              <input type="date" value={form.examDate} onChange={e => setForm({...form, examDate: e.target.value})} className="input" min={new Date().toISOString().split('T')[0]} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Daily Study Hours: {form.dailyHours}h
            </label>
            <input type="range" min="1" max="12" value={form.dailyHours} onChange={e => setForm({...form, dailyHours: Number(e.target.value)})} className="w-full accent-purple-600" />
            <div className="flex justify-between text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {[1,2,3,4,5,6,7,8,9,10,11,12].map(h => h % 3 === 0 || h === 1 ? <span key={h}>{h}h</span> : <span key={h} />)}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Weak Topics <span className="font-normal text-xs" style={{ color: 'var(--text-muted)' }}>(comma-separated, gets more time)</span>
            </label>
            <input value={form.weakTopics} onChange={e => setForm({...form, weakTopics: e.target.value})} placeholder="e.g. Pointers, Recursion, Database Normalization" className="input" />
          </div>

          <button onClick={generate} disabled={loading} className="btn-primary py-3 px-8 disabled:opacity-50">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Generating Plan...</> : <><Calendar size={16} /> Generate Study Plan</>}
          </button>
        </div>

        {/* Plan */}
        {schedule.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Summary */}
            <div className="card">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1">
                  <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>📅 Your Study Plan</h3>
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    {daysRemaining} days • {schedule.length} sessions • {form.dailyHours}h/day
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black gradient-text">{progress}%</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{completed}/{schedule.length} done</p>
                </div>
              </div>
              <div className="progress-bar mt-4">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-3">
              {schedule.map((item, i) => {
                let dateLabel = item.date;
                try { dateLabel = format(parseISO(item.date), 'EEE, MMM d'); } catch { /* use raw */ }
                const isPast = new Date(item.date) < new Date();
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`card flex items-start gap-4 py-4 ${item.completed ? 'opacity-60' : ''}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                      item.completed ? 'bg-green-100 text-green-700' : isPast ? 'bg-red-100 text-red-600' : 'bg-purple-100 text-purple-700'
                    }`}>
                      {item.completed ? '✓' : i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)', textDecoration: item.completed ? 'line-through' : 'none' }}>
                          {item.topic}
                        </p>
                        <span className="badge badge-purple flex-shrink-0">
                          <Clock size={10} /> {item.duration}h
                        </span>
                      </div>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{dateLabel}</p>
                      {item.notes && (
                        <p className="text-xs mt-1.5 italic" style={{ color: 'var(--text-secondary)' }}>💡 {item.notes}</p>
                      )}
                    </div>

                    <button onClick={() => toggleComplete(i)} className="flex-shrink-0">
                      <CheckCircle size={20} className={item.completed ? 'text-green-500' : ''} style={{ color: item.completed ? undefined : 'var(--border)' }} />
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {!schedule.length && !loading && (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📅</div>
            <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No Study Plan Yet</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Fill in your exam details above to generate a personalized revision schedule</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
