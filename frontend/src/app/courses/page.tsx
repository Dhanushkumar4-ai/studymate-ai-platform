'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, BookOpen, Users, ArrowRight, Search as SearchIcon, Loader2 } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { coursesAPI } from '@/lib/api';
import { useStore } from '@/store/useStore';
import Link from 'next/link';
import toast from 'react-hot-toast';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#14b8a6'];

interface Course {
  _id: string; title: string; subject: string; description?: string;
  color?: string; students?: unknown[]; faculty?: { name: string }; tags?: string[];
}

export default function CoursesPage() {
  const { user } = useStore();
  const [courses, setCourses] = useState<Course[]>([]);
  const [publicCourses, setPublicCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', subject: '', description: '', code: '', color: COLORS[0], isPublic: false });
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<'mine' | 'explore'>('mine');
  const [enrolling, setEnrolling] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [mine, pub] = await Promise.all([coursesAPI.getAll(), coursesAPI.getPublic()]);
      setCourses(mine.data.courses || []);
      setPublicCourses((pub.data.courses || []).filter((c: Course) =>
        !mine.data.courses?.some((m: Course) => m._id === c._id)));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await coursesAPI.create(form);
      toast.success('Course created!');
      setShowCreate(false);
      setForm({ title: '', subject: '', description: '', code: '', color: COLORS[0], isPublic: false });
      load();
    } catch { toast.error('Failed to create course'); }
    finally { setCreating(false); }
  };

  const enroll = async (courseId: string) => {
    setEnrolling(courseId);
    try {
      await coursesAPI.enroll(courseId);
      toast.success('Enrolled successfully! 🎉');
      load();
    } catch (e: unknown) {
      toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Enrollment failed');
    } finally { setEnrolling(null); }
  };

  const filtered = (tab === 'mine' ? courses : publicCourses).filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout title={user?.role === 'faculty' ? 'Manage Courses' : 'My Courses'} subtitle="Your learning hub">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-48">
            <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search courses..." className="input pl-10" />
          </div>
          {user?.role === 'faculty' && (
            <button onClick={() => setShowCreate(!showCreate)} className="btn-primary">
              <Plus size={16} /> New Course
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-hover)', width: 'fit-content' }}>
          {[{ value: 'mine', label: user?.role === 'faculty' ? 'My Courses' : 'Enrolled' }, { value: 'explore', label: 'Explore' }].map(t => (
            <button key={t.value} onClick={() => setTab(t.value as 'mine' | 'explore')}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t.value ? 'bg-purple-600 text-white shadow-sm' : ''}`}
              style={{ color: tab === t.value ? undefined : 'var(--text-secondary)' }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Create form (faculty) */}
        {showCreate && (
          <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={createCourse} className="card space-y-4">
            <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Create New Course</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course Title *</label>
                <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Introduction to Computer Science" className="input" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Subject *</label>
                <input value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} placeholder="Computer Science" className="input" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course Code</label>
                <input value={form.code} onChange={e => setForm({...form, code: e.target.value})} placeholder="CS101" className="input" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm({...form, color: c})}
                      className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-purple-600 scale-110' : ''}`}
                      style={{ background: c }} />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Description</label>
              <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Brief description of this course..." className="input min-h-[80px] resize-none" />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="isPublic" checked={form.isPublic} onChange={e => setForm({...form, isPublic: e.target.checked})} className="w-4 h-4 accent-purple-600" />
              <label htmlFor="isPublic" className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Make course publicly discoverable</label>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="submit" disabled={creating} className="btn-primary flex-1 justify-center">
                {creating ? <Loader2 size={16} className="animate-spin" /> : 'Create Course'}
              </button>
            </div>
          </motion.form>
        )}

        {/* Course grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton rounded-2xl h-44" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16">
            <BookOpen size={48} className="mx-auto mb-4 text-purple-300" />
            <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              {tab === 'mine' ? 'No courses yet' : 'No public courses found'}
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {tab === 'mine' ? user?.role === 'faculty' ? 'Create your first course!' : 'Explore and enroll in courses' : 'Check back later'}
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((c, i) => (
              <motion.div key={c._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <div className="card overflow-hidden group hover:shadow-lg transition-all">
                  {/* Color bar */}
                  <div className="h-2 -mx-6 -mt-6 mb-4" style={{ background: c.color || '#6366f1' }} />
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg flex-shrink-0"
                      style={{ background: c.color || '#6366f1' }}>
                      {c.title.charAt(0)}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="badge badge-purple text-xs">
                        <Users size={10} /> {c.students?.length || 0}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-bold mb-1 line-clamp-2" style={{ color: 'var(--text-primary)' }}>{c.title}</h3>
                  <p className="text-xs mb-1 font-medium" style={{ color: 'var(--accent-purple)' }}>{c.subject}</p>
                  {c.faculty && <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>by {c.faculty.name}</p>}
                  {c.description && (
                    <p className="text-xs mb-4 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{c.description}</p>
                  )}
                  {tab === 'mine' ? (
                    <Link href={`/courses/${c._id}`}>
                      <div className="btn-primary text-xs justify-center">
                        Open Course <ArrowRight size={12} />
                      </div>
                    </Link>
                  ) : (
                    <button onClick={() => enroll(c._id)} disabled={enrolling === c._id} className="btn-primary text-xs w-full justify-center">
                      {enrolling === c._id ? <Loader2 size={12} className="animate-spin" /> : '+ Enroll'}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
