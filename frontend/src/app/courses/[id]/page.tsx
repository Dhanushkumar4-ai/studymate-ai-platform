'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BookOpen, FileText, FileQuestion, Upload, Bell, ClipboardList,
  Download, Trash2, Plus, Loader2, Brain, ChevronDown, X
} from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { coursesAPI, materialsAPI, assignmentsAPI, announcementsAPI } from '@/lib/api';
import { useStore } from '@/store/useStore';
import Link from 'next/link';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface Course {
  _id: string; title: string; subject: string; description?: string;
  color?: string; faculty?: { name: string; email: string }; students?: { name: string }[];
}
interface Material { _id: string; title: string; type: string; cloudinaryUrl: string; fileSize?: number; createdAt: string; chapter?: string; }
interface Assignment { _id: string; title: string; description: string; dueDate: string; maxMarks: number; }
interface Announcement { _id: string; title: string; message: string; priority: string; createdAt: string; createdBy?: { name: string }; }

const MATERIAL_TYPES = [
  { value: 'pdf', label: 'PDF', icon: '📄' },
  { value: 'ppt', label: 'PowerPoint', icon: '📊' },
  { value: 'docx', label: 'Word Doc', icon: '📝' },
  { value: 'notes', label: 'Notes', icon: '📓' },
  { value: 'question_paper', label: 'Question Paper', icon: '❓' },
  { value: 'assignment', label: 'Assignment File', icon: '📋' },
];

const PRIORITY_COLORS: Record<string, string> = {
  low: 'badge-green', medium: 'badge-blue', high: 'badge-orange', urgent: 'badge-red',
};

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useStore();
  const isFaculty = user?.role === 'faculty';

  const [course, setCourse] = useState<Course | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'materials' | 'assignments' | 'announcements'>('materials');

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', type: 'pdf', chapter: '', description: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  // Create states
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [showCreateAnnouncement, setShowCreateAnnouncement] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', description: '', dueDate: '', maxMarks: 100, course: id });
  const [announceForm, setAnnounceForm] = useState({ title: '', message: '', priority: 'medium', course: id });

  const load = async () => {
    setLoading(true);
    try {
      const [c, m, a, an] = await Promise.all([
        coursesAPI.getById(id),
        materialsAPI.getByCourse(id),
        assignmentsAPI.getByCourse(id),
        announcementsAPI.getByCourse(id),
      ]);
      setCourse(c.data.course);
      setMaterials(m.data.materials || []);
      setAssignments(a.data.assignments || []);
      setAnnouncements(an.data.announcements || []);
    } catch { toast.error('Failed to load course'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (id) load(); }, [id]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return toast.error('Select a file');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('title', uploadForm.title || uploadFile.name);
      fd.append('courseId', id);
      fd.append('type', uploadForm.type);
      fd.append('chapter', uploadForm.chapter);
      fd.append('description', uploadForm.description);
      await materialsAPI.upload(fd);
      toast.success('Material uploaded & indexed! 🎉');
      setShowUpload(false);
      setUploadFile(null);
      setUploadForm({ title: '', type: 'pdf', chapter: '', description: '' });
      const m = await materialsAPI.getByCourse(id);
      setMaterials(m.data.materials || []);
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const deleteMaterial = async (materialId: string) => {
    if (!confirm('Delete this material? This cannot be undone.')) return;
    await materialsAPI.delete(materialId);
    toast.success('Material deleted');
    setMaterials(prev => prev.filter(m => m._id !== materialId));
  };

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await assignmentsAPI.create(assignForm);
      toast.success('Assignment created!');
      setShowCreateAssignment(false);
      const a = await assignmentsAPI.getByCourse(id);
      setAssignments(a.data.assignments || []);
    } catch { toast.error('Failed'); }
  };

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await announcementsAPI.create(announceForm);
      toast.success('Announcement posted!');
      setShowCreateAnnouncement(false);
      const an = await announcementsAPI.getByCourse(id);
      setAnnouncements(an.data.announcements || []);
    } catch { toast.error('Failed'); }
  };

  const formatBytes = (b = 0) => b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${(b / 1e3).toFixed(0)} KB`;

  const tabs = [
    { value: 'materials', label: 'Materials', icon: BookOpen, count: materials.length },
    { value: 'assignments', label: 'Assignments', icon: ClipboardList, count: assignments.length },
    { value: 'announcements', label: 'Announcements', icon: Bell, count: announcements.length },
  ] as const;

  if (loading) return (
    <DashboardLayout>
      <div className="space-y-4 max-w-5xl mx-auto">
        <div className="skeleton rounded-2xl h-36" />
        <div className="skeleton rounded-2xl h-64" />
      </div>
    </DashboardLayout>
  );

  if (!course) return (
    <DashboardLayout>
      <div className="text-center py-24" style={{ color: 'var(--text-muted)' }}>Course not found.</div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout title={course.title} subtitle={course.subject}>
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Course Hero */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5" style={{ background: course.color || '#6366f1' }} />
          <div className="flex flex-wrap items-start justify-between gap-4 mt-2">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black shadow-lg"
                style={{ background: course.color || '#6366f1' }}>
                {course.title.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{course.title}</h1>
                <p className="font-medium" style={{ color: 'var(--accent-purple)' }}>{course.subject}</p>
                {course.faculty && <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Instructor: {course.faculty.name}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="badge badge-purple">{course.students?.length || 0} students</span>
              <Link href={`/ai-assistant?courseId=${id}`} className="btn-primary text-sm">
                <Brain size={14} /> Ask AI
              </Link>
            </div>
          </div>
          {course.description && (
            <p className="mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>{course.description}</p>
          )}
        </motion.div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-hover)', width: 'fit-content' }}>
          {tabs.map(t => (
            <button key={t.value} onClick={() => setActiveTab(t.value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === t.value ? 'bg-purple-600 text-white shadow-sm' : ''}`}
              style={{ color: activeTab === t.value ? undefined : 'var(--text-secondary)' }}>
              <t.icon size={15} /> {t.label}
              <span className={`badge text-xs ${activeTab === t.value ? 'bg-white/20 text-white' : 'badge-purple'}`}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* ── MATERIALS ── */}
        {activeTab === 'materials' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {isFaculty && (
              <button onClick={() => setShowUpload(!showUpload)} className="btn-primary">
                <Upload size={16} /> Upload Material
              </button>
            )}

            {/* Upload Form */}
            {showUpload && (
              <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleUpload} className="card space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Upload Study Material</h3>
                  <button type="button" onClick={() => setShowUpload(false)} className="btn-ghost p-1"><X size={16} /></button>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Title</label>
                    <input value={uploadForm.title} onChange={e => setUploadForm({...uploadForm, title: e.target.value})} placeholder="Leave blank to use filename" className="input" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Type</label>
                    <div className="relative">
                      <select value={uploadForm.type} onChange={e => setUploadForm({...uploadForm, type: e.target.value})} className="input appearance-none pr-8">
                        {MATERIAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.emoji || ''} {t.label}</option>)}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Chapter (optional)</label>
                    <input value={uploadForm.chapter} onChange={e => setUploadForm({...uploadForm, chapter: e.target.value})} placeholder="e.g. Chapter 3" className="input" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>File *</label>
                  <div className="border-2 border-dashed border-custom rounded-xl p-6 text-center cursor-pointer hover:border-purple-400 transition-colors"
                    onClick={() => document.getElementById('file-input')?.click()}>
                    <input id="file-input" type="file" className="hidden" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.png,.jpg" onChange={e => setUploadFile(e.target.files?.[0] || null)} />
                    {uploadFile ? (
                      <div>
                        <FileText size={24} className="mx-auto mb-2 text-purple-600" />
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{uploadFile.name}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatBytes(uploadFile.size)}</p>
                      </div>
                    ) : (
                      <div>
                        <Upload size={24} className="mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
                        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Click or drag to upload PDF, PPT, DOCX, TXT</p>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Max 50MB</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowUpload(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" disabled={uploading} className="btn-primary flex-1 justify-center">
                    {uploading ? <><Loader2 size={16} className="animate-spin" /> Uploading & Indexing...</> : <><Upload size={16} /> Upload</>}
                  </button>
                </div>
              </motion.form>
            )}

            {/* Materials list */}
            {materials.length === 0 ? (
              <div className="card text-center py-16">
                <BookOpen size={40} className="mx-auto mb-3 text-purple-300" />
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No materials yet</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{isFaculty ? 'Upload your first material above' : 'Materials will appear here when uploaded by your instructor'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {materials.map((m, i) => (
                  <motion.div key={m._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                    className="card flex items-center gap-4 py-4 group">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: 'var(--bg-hover)' }}>
                      {MATERIAL_TYPES.find(t => t.value === m.type)?.icon || '📄'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{m.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="badge badge-purple text-xs">{m.type.toUpperCase()}</span>
                        {m.chapter && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.chapter}</span>}
                        {m.fileSize && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatBytes(m.fileSize)}</span>}
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {(() => { try { return format(new Date(m.createdAt), 'MMM d, yyyy'); } catch { return ''; } })()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a href={m.cloudinaryUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost p-2" title="Download">
                        <Download size={16} />
                      </a>
                      {isFaculty && (
                        <button onClick={() => deleteMaterial(m._id)} className="p-2 rounded-xl hover:bg-red-50 text-red-400 hover:text-red-600 transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── ASSIGNMENTS ── */}
        {activeTab === 'assignments' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {isFaculty && (
              <button onClick={() => setShowCreateAssignment(!showCreateAssignment)} className="btn-primary">
                <Plus size={16} /> Create Assignment
              </button>
            )}

            {showCreateAssignment && (
              <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={createAssignment} className="card space-y-4">
                <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>New Assignment</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Title *</label>
                    <input value={assignForm.title} onChange={e => setAssignForm({...assignForm, title: e.target.value})} placeholder="Assignment title" className="input" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Due Date *</label>
                    <input type="datetime-local" value={assignForm.dueDate} onChange={e => setAssignForm({...assignForm, dueDate: e.target.value})} className="input" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Max Marks</label>
                    <input type="number" value={assignForm.maxMarks} onChange={e => setAssignForm({...assignForm, maxMarks: Number(e.target.value)})} className="input" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Description *</label>
                  <textarea value={assignForm.description} onChange={e => setAssignForm({...assignForm, description: e.target.value})} placeholder="Assignment instructions..." className="input min-h-[80px] resize-none" required />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowCreateAssignment(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" className="btn-primary flex-1 justify-center">Create Assignment</button>
                </div>
              </motion.form>
            )}

            {assignments.length === 0 ? (
              <div className="card text-center py-16">
                <ClipboardList size={40} className="mx-auto mb-3 text-purple-300" />
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No assignments yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {assignments.map((a, i) => {
                  const daysLeft = Math.ceil((new Date(a.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  return (
                    <motion.div key={a._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="card">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{a.title}</h3>
                          <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>{a.description}</p>
                          <div className="flex flex-wrap gap-2">
                            <span className={`badge ${daysLeft <= 0 ? 'badge-red' : daysLeft <= 2 ? 'badge-orange' : 'badge-green'}`}>
                              {daysLeft <= 0 ? '⚠️ Overdue' : `📅 ${daysLeft}d left`}
                            </span>
                            <span className="badge badge-purple">{a.maxMarks} marks</span>
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              Due: {(() => { try { return format(new Date(a.dueDate), 'MMM d, yyyy HH:mm'); } catch { return a.dueDate; } })()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ── ANNOUNCEMENTS ── */}
        {activeTab === 'announcements' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {isFaculty && (
              <button onClick={() => setShowCreateAnnouncement(!showCreateAnnouncement)} className="btn-primary">
                <Plus size={16} /> Post Announcement
              </button>
            )}

            {showCreateAnnouncement && (
              <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={createAnnouncement} className="card space-y-4">
                <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>New Announcement</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Title *</label>
                    <input value={announceForm.title} onChange={e => setAnnounceForm({...announceForm, title: e.target.value})} placeholder="Announcement title" className="input" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Priority</label>
                    <div className="relative">
                      <select value={announceForm.priority} onChange={e => setAnnounceForm({...announceForm, priority: e.target.value})} className="input appearance-none pr-8">
                        {['low','medium','high','urgent'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Message *</label>
                  <textarea value={announceForm.message} onChange={e => setAnnounceForm({...announceForm, message: e.target.value})} placeholder="Your announcement..." className="input min-h-[80px] resize-none" required />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowCreateAnnouncement(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                  <button type="submit" className="btn-primary flex-1 justify-center">Post</button>
                </div>
              </motion.form>
            )}

            {announcements.length === 0 ? (
              <div className="card text-center py-16">
                <Bell size={40} className="mx-auto mb-3 text-purple-300" />
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No announcements yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map((a, i) => (
                  <motion.div key={a._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{a.title}</h3>
                          <span className={`badge ${PRIORITY_COLORS[a.priority] || 'badge-blue'}`}>{a.priority}</span>
                        </div>
                        <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>{a.message}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {a.createdBy?.name} • {(() => { try { return format(new Date(a.createdAt), 'MMM d, yyyy'); } catch { return ''; } })()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
