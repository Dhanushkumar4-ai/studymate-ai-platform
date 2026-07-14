'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Code2, Loader2, Send, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import toast from 'react-hot-toast';

const ACTIONS = [
  { value: 'explain', label: '📖 Explain', desc: 'Understand the code' },
  { value: 'debug', label: '🐛 Debug', desc: 'Find and fix bugs' },
  { value: 'practice', label: '🎯 Practice', desc: 'Get practice problems' },
  { value: 'hint', label: '💡 Hint', desc: 'Guided hints only' },
  { value: 'algorithm', label: '📊 Algorithm', desc: 'Complexity analysis' },
];

interface Course { _id: string; title: string; }

export default function CodingAssistantPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [code, setCode] = useState('');
  const [question, setQuestion] = useState('');
  const [action, setAction] = useState('explain');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { coursesAPI.getAll().then(r => setCourses(r.data.courses || [])); }, []);

  const submit = async () => {
    if (!question.trim()) return toast.error('Enter a question');
    setLoading(true);
    setResponse('');
    try {
      const { data } = await aiAPI.codeAssist({
        code: code.trim() || undefined,
        question,
        courseId: selectedCourse || undefined,
        action,
      });
      setResponse(data.response);
    } catch { toast.error('Request failed'); }
    finally { setLoading(false); }
  };

  return (
    <DashboardLayout title="Coding Assistant" subtitle="AI-powered code help grounded in your course materials">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Action selector */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Code2 size={20} className="text-purple-600" />
            <h2 className="font-bold" style={{ color: 'var(--text-primary)' }}>What do you need help with?</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
            {ACTIONS.map(a => (
              <button key={a.value} onClick={() => setAction(a.value)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${action === a.value ? 'border-purple-500 bg-purple-50' : 'border-custom bg-hover'}`}>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{a.label}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{a.desc}</p>
              </button>
            ))}
          </div>

          {/* Course context */}
          <div className="relative">
            <select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} className="input appearance-none pr-8 text-sm">
              <option value="">No course context (general AI)</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>

        {/* Input area */}
        <div className="card space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Your Question *
            </label>
            <textarea
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="e.g. Why does this code throw a NullPointerException? / Explain how binary search works / Give me practice problems for recursion"
              className="input min-h-[80px] resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Code (optional)
            </label>
            <div className="relative">
              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Paste your code here..."
                className="input min-h-[160px] resize-y font-mono text-xs"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              />
            </div>
          </div>

          <button onClick={submit} disabled={loading || !question.trim()} className="btn-primary py-3 px-8 disabled:opacity-50">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Processing...</> : <><Send size={16} /> Get AI Help</>}
          </button>
        </div>

        {/* Response */}
        {(loading || response) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                <Code2 size={14} className="text-white" />
              </div>
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>
                {ACTIONS.find(a => a.value === action)?.label} Response
              </h3>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1,2,3,4].map(i => <div key={i} className="skeleton h-4 rounded" style={{ width: `${50 + i * 12}%` }} />)}
              </div>
            ) : (
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown
                  components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '');
                      const isBlock = className?.includes('language-');
                      return isBlock ? (
                        <SyntaxHighlighter
                          style={oneDark as Record<string, React.CSSProperties>}
                          language={match ? match[1] : 'text'}
                          PreTag="div"
                          className="rounded-xl !text-xs !mt-2 !mb-4"
                        >
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      ) : (
                        <code className="bg-purple-100 dark:bg-purple-900/30 px-1.5 py-0.5 rounded text-xs font-mono" {...props}>
                          {children}
                        </code>
                      );
                    },
                    p: ({children}) => <p className="mb-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{children}</p>,
                    h1: ({children}) => <h1 className="text-xl font-bold mb-3 gradient-text">{children}</h1>,
                    h2: ({children}) => <h2 className="text-base font-bold mb-2 mt-4" style={{ color: 'var(--text-primary)' }}>{children}</h2>,
                    h3: ({children}) => <h3 className="text-sm font-bold mb-2 mt-3 text-purple-600">{children}</h3>,
                    ul: ({children}) => <ul className="list-disc ml-5 space-y-1.5 mb-3">{children}</ul>,
                    li: ({children}) => <li className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{children}</li>,
                    strong: ({children}) => <strong className="font-bold" style={{ color: 'var(--text-primary)' }}>{children}</strong>,
                  }}
                >
                  {response}
                </ReactMarkdown>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
