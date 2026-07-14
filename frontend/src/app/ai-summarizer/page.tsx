'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, FileText, Loader2, Copy, Check, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI, materialsAPI } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

const MODES = [
  { value: 'chapter', label: '📖 Chapter Summary', desc: 'Full topic overview with headings' },
  { value: 'bullet', label: '📌 Bullet Points', desc: 'Key facts as quick bullets' },
  { value: 'revision', label: '🗒️ One-Page Revision', desc: 'Everything on one page' },
  { value: 'exam', label: '⚡ Exam Ready', desc: 'Last-minute critical points' },
];

interface Course { _id: string; title: string; }
interface Material { _id: string; title: string; type: string; }

export default function SummarizerPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [mode, setMode] = useState('chapter');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    coursesAPI.getAll().then((r) => setCourses(r.data.courses || []));
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      materialsAPI.getByCourse(selectedCourse).then((r) => setMaterials(r.data.materials || []));
    } else {
      setMaterials([]);
    }
  }, [selectedCourse]);

  const generate = async () => {
    if (!selectedCourse) return toast.error('Select a course');
    setLoading(true);
    setSummary('');
    try {
      const { data } = await aiAPI.summarize({
        courseId: selectedCourse,
        materialId: selectedMaterial || undefined,
        mode,
      });
      setSummary(data.summary);
    } catch {
      toast.error('Generation failed. Check AI service.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Copied to clipboard!');
  };

  return (
    <DashboardLayout title="AI Summarizer" subtitle="Generate instant summaries from your materials">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Config card */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2 mb-2">
            <Layers size={20} className="text-purple-600" />
            <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Configure Summary</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course</label>
              <div className="relative">
                <select value={selectedCourse} onChange={(e) => { setSelectedCourse(e.target.value); setSelectedMaterial(''); }} className="input appearance-none pr-8">
                  <option value="">Select course...</option>
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Material (optional)</label>
              <div className="relative">
                <select value={selectedMaterial} onChange={(e) => setSelectedMaterial(e.target.value)} className="input appearance-none pr-8" disabled={!selectedCourse}>
                  <option value="">All course materials</option>
                  {materials.map((m) => <option key={m._id} value={m._id}>{m.title}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
          </div>

          {/* Mode selection */}
          <div>
            <label className="block text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Summary Type</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setMode(m.value)}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    mode === m.value ? 'border-purple-500 bg-purple-50' : 'border-custom bg-hover'
                  }`}
                >
                  <p className="text-sm font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>{m.label}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button onClick={generate} disabled={loading || !selectedCourse} className="btn-primary py-3 px-8 disabled:opacity-50">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Generating...</> : <><Layers size={16} /> Generate Summary</>}
          </button>
        </div>

        {/* Summary output */}
        <AnimatePresence>
          {(loading || summary) && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText size={18} className="text-purple-600" />
                  <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>
                    {MODES.find(m => m.value === mode)?.label}
                  </h3>
                </div>
                {summary && (
                  <button onClick={copyToClipboard} className="btn-ghost text-xs">
                    {copied ? <><Check size={14} className="text-green-500" /> Copied!</> : <><Copy size={14} /> Copy</>}
                  </button>
                )}
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="skeleton rounded" style={{ height: '16px', width: `${60 + i * 8}%` }} />
                  ))}
                </div>
              ) : (
                <div className="prose prose-sm max-w-none" style={{ color: 'var(--text-primary)' }}>
                  <ReactMarkdown
                    components={{
                      h1: ({children}) => <h1 className="text-2xl font-bold mb-4 gradient-text">{children}</h1>,
                      h2: ({children}) => <h2 className="text-lg font-bold mb-3 mt-5" style={{ color: 'var(--text-primary)' }}>{children}</h2>,
                      h3: ({children}) => <h3 className="text-base font-semibold mb-2 mt-4" style={{ color: 'var(--accent-purple)' }}>{children}</h3>,
                      p: ({children}) => <p className="mb-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{children}</p>,
                      ul: ({children}) => <ul className="list-disc ml-5 space-y-1.5 mb-3">{children}</ul>,
                      li: ({children}) => <li className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{children}</li>,
                      strong: ({children}) => <strong className="font-bold" style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                      code: ({children}) => <code className="px-1.5 py-0.5 rounded text-xs font-mono bg-purple-100">{children}</code>,
                    }}
                  >
                    {summary}
                  </ReactMarkdown>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!summary && !loading && (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📄</div>
            <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Ready to Summarize</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select a course and summary type above, then click Generate</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
