'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileQuestion, Loader2, CheckCircle, XCircle, Trophy, RotateCcw, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI } from '@/lib/api';
import toast from 'react-hot-toast';

interface Question {
  type: string;
  question: string;
  options: string[];
  correctAnswer: number | string;
  explanation: string;
  difficulty: string;
  topic: string;
  points: number;
}

interface QuizResult {
  score: number;
  total: number;
  percentage: number;
  results: { isCorrect: boolean; correctAnswer: number | string; explanation: string }[];
  topicBreakdown: Record<string, number>;
}

type Stage = 'config' | 'playing' | 'results';

const TYPES = [
  { value: 'mixed', label: '🎲 Mixed' },
  { value: 'mcq', label: '🔤 MCQ' },
  { value: 'true_false', label: '✅ True/False' },
  { value: 'fill_blank', label: '✏️ Fill Blank' },
  { value: 'short_answer', label: '💬 Short Answer' },
  { value: 'coding', label: '💻 Coding' },
];
const DIFFS = [
  { value: 'mixed', label: '🎯 Mixed' },
  { value: 'easy', label: '🟢 Easy' },
  { value: 'medium', label: '🟡 Medium' },
  { value: 'hard', label: '🔴 Hard' },
];

export default function QuizPage() {
  const [stage, setStage] = useState<Stage>('config');
  const [courses, setCourses] = useState<{ _id: string; title: string }[]>([]);
  const [config, setConfig] = useState({ courseId: '', type: 'mixed', difficulty: 'mixed', count: 10, topic: '' });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizId, setQuizId] = useState('');
  const [answers, setAnswers] = useState<(number | string | null)[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);

  useEffect(() => { coursesAPI.getAll().then(r => setCourses(r.data.courses || [])); }, []);

  // Timer
  useEffect(() => {
    if (stage !== 'playing' || timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft(p => { if (p <= 1) { clearInterval(t); submitQuiz(); return 0; } return p - 1; }), 1000);
    return () => clearInterval(t);
  }, [stage, timeLeft]);

  const generateQuiz = async () => {
    if (!config.courseId) return toast.error('Select a course');
    setGenerating(true);
    try {
      const { data } = await aiAPI.generateQuiz(config);
      setQuestions(data.quiz?.questions || []);
      setQuizId(data.quiz?._id || '');
      setAnswers(new Array(data.quiz?.questions?.length || 0).fill(null));
      setTimeLeft((config.count * 90));
      setStartTime(Date.now());
      setCurrentQ(0);
      setStage('playing');
    } catch { toast.error('Failed to generate quiz'); }
    finally { setGenerating(false); }
  };

  const submitQuiz = async () => {
    if (!quizId) {
      toast.error('No quiz ID');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await aiAPI.submitQuiz({ quizId, answers, timeTaken: Math.round((Date.now() - startTime) / 1000) });
      setResult(data);
      setStage('results');
    } catch { toast.error('Submission failed'); }
    finally { setSubmitting(false); }
  };

  const reset = () => { setStage('config'); setQuestions([]); setResult(null); setAnswers([]); };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const q = questions[currentQ];

  return (
    <DashboardLayout title="AI Quiz Generator" subtitle="Test your knowledge with AI-powered quizzes">
      <div className="max-w-3xl mx-auto">
        <AnimatePresence mode="wait">

          {/* Config Stage */}
          {stage === 'config' && (
            <motion.div key="config" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card space-y-5">
              <div className="flex items-center gap-2">
                <FileQuestion size={22} className="text-purple-600" />
                <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Create a Quiz</h2>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course</label>
                <div className="relative">
                  <select value={config.courseId} onChange={e => setConfig({...config, courseId: e.target.value})} className="input appearance-none pr-8">
                    <option value="">Select course...</option>
                    {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Topic (optional)</label>
                <input value={config.topic} onChange={e => setConfig({...config, topic: e.target.value})} placeholder="e.g. Inheritance, Sorting Algorithms..." className="input" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Question Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {TYPES.map(t => (
                      <button key={t.value} onClick={() => setConfig({...config, type: t.value})}
                        className={`p-2 rounded-xl text-xs font-semibold border-2 transition-all ${config.type === t.value ? 'border-purple-500 bg-purple-50' : 'border-custom bg-hover'}`}
                        style={{ color: 'var(--text-primary)' }}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Difficulty</label>
                  <div className="grid grid-cols-2 gap-2">
                    {DIFFS.map(d => (
                      <button key={d.value} onClick={() => setConfig({...config, difficulty: d.value})}
                        className={`p-2 rounded-xl text-xs font-semibold border-2 transition-all ${config.difficulty === d.value ? 'border-purple-500 bg-purple-50' : 'border-custom bg-hover'}`}
                        style={{ color: 'var(--text-primary)' }}>
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Number of Questions: {config.count}</label>
                <input type="range" min="5" max="30" step="5" value={config.count} onChange={e => setConfig({...config, count: Number(e.target.value)})} className="w-full accent-purple-600" />
                <div className="flex justify-between text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {[5,10,15,20,25,30].map(n => <span key={n}>{n}</span>)}
                </div>
              </div>

              <button onClick={generateQuiz} disabled={generating || !config.courseId} className="btn-primary w-full justify-center py-3 text-base">
                {generating ? <><Loader2 size={18} className="animate-spin" /> Generating Quiz...</> : '🚀 Generate Quiz'}
              </button>
            </motion.div>
          )}

          {/* Playing Stage */}
          {stage === 'playing' && q && (
            <motion.div key="playing" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Progress bar */}
              <div className="card py-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Question {currentQ + 1} of {questions.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${timeLeft < 60 ? 'badge-red' : 'badge-green'}`}>
                      ⏱ {formatTime(timeLeft)}
                    </span>
                    <span className="badge badge-purple">{q.difficulty}</span>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
                </div>
              </div>

              {/* Question card */}
              <motion.div key={currentQ} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card">
                <div className="flex items-start gap-3 mb-6">
                  <span className="badge badge-purple text-sm font-bold px-3 py-1">{currentQ + 1}</span>
                  <div>
                    <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                      {q.type.replace('_', ' ').toUpperCase()} • {q.topic}
                    </p>
                    <p className="text-base font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>{q.question}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {q.type === 'mcq' || q.type === 'true_false' ? (
                    (q.options.length > 0 ? q.options : ['True', 'False']).map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => { const a = [...answers]; a[currentQ] = i; setAnswers(a); }}
                        className={`quiz-option ${answers[currentQ] === i ? 'selected' : ''}`}
                      >
                        <span className="font-bold mr-3 text-purple-600">{String.fromCharCode(65 + i)}.</span>
                        {opt}
                      </button>
                    ))
                  ) : (
                    <textarea
                      value={(answers[currentQ] as string) || ''}
                      onChange={e => { const a = [...answers]; a[currentQ] = e.target.value; setAnswers(a); }}
                      placeholder={q.type === 'fill_blank' ? 'Type the missing word...' : q.type === 'coding' ? 'Write your code here...' : 'Type your answer...'}
                      className="input min-h-[100px] resize-none"
                    />
                  )}
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0} className="btn-secondary flex-1 justify-center disabled:opacity-40">← Previous</button>
                  {currentQ < questions.length - 1 ? (
                    <button onClick={() => setCurrentQ(p => p + 1)} className="btn-primary flex-1 justify-center">Next →</button>
                  ) : (
                    <button onClick={submitQuiz} disabled={submitting} className="btn-primary flex-1 justify-center">
                      {submitting ? <Loader2 size={16} className="animate-spin" /> : '🏁 Submit Quiz'}
                    </button>
                  )}
                </div>
              </motion.div>

              {/* Question dots */}
              <div className="card py-3">
                <div className="flex flex-wrap gap-2 justify-center">
                  {questions.map((_, i) => (
                    <button key={i} onClick={() => setCurrentQ(i)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                        i === currentQ ? 'bg-purple-600 text-white' : answers[i] !== null ? 'bg-green-100 text-green-700' : 'bg-hover text-muted'
                      }`}>
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Results Stage */}
          {stage === 'results' && result && (
            <motion.div key="results" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
              {/* Score card */}
              <div className="card text-center relative overflow-hidden">
                <div className={`absolute inset-0 opacity-5 ${result.percentage >= 80 ? 'bg-green-500' : result.percentage >= 60 ? 'bg-yellow-400' : 'bg-red-500'}`} />
                <Trophy size={48} className={`mx-auto mb-4 ${result.percentage >= 80 ? 'text-yellow-400' : result.percentage >= 60 ? 'text-orange-400' : 'text-gray-400'}`} />
                <div className="text-6xl font-black gradient-text mb-2">{result.percentage}%</div>
                <p className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                  {result.percentage >= 80 ? '🎉 Excellent!' : result.percentage >= 60 ? '👍 Good Job!' : '📚 Keep Studying!'}
                </p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {result.score} / {result.total} points
                </p>
              </div>

              {/* Topic breakdown */}
              {result.topicBreakdown && Object.keys(result.topicBreakdown).length > 0 && (
                <div className="card">
                  <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>📊 Topic Breakdown</h3>
                  <div className="space-y-3">
                    {Object.entries(result.topicBreakdown).map(([topic, score]) => (
                      <div key={topic}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{topic}</span>
                          <span className={`font-bold ${(score as number) >= 70 ? 'text-green-600' : 'text-orange-500'}`}>{score as number}%</span>
                        </div>
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{ width: `${score}%`, background: (score as number) >= 70 ? 'var(--accent-green)' : (score as number) >= 50 ? 'var(--accent-orange)' : 'var(--accent-red)' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Per-question review */}
              <div className="card">
                <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>📝 Review Answers</h3>
                <div className="space-y-4">
                  {questions.map((q, i) => {
                    const r = result.results[i];
                    return (
                      <div key={i} className={`p-4 rounded-xl border-2 ${r?.isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                        <div className="flex items-start gap-2 mb-2">
                          {r?.isCorrect ? <CheckCircle size={16} className="text-green-600 mt-0.5 flex-shrink-0" /> : <XCircle size={16} className="text-red-600 mt-0.5 flex-shrink-0" />}
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{q.question}</p>
                        </div>
                        {!r?.isCorrect && (
                          <p className="text-xs ml-6 mb-1 text-green-700 font-medium">✓ Correct: {String(r?.correctAnswer)}</p>
                        )}
                        {r?.explanation && (
                          <p className="text-xs ml-6" style={{ color: 'var(--text-secondary)' }}>💡 {r.explanation}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={reset} className="btn-secondary flex-1 justify-center">
                  <RotateCcw size={16} /> Try Again
                </button>
                <button onClick={generateQuiz} className="btn-primary flex-1 justify-center">
                  🎲 New Quiz
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
