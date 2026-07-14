'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Loader2, ChevronLeft, ChevronRight, RotateCcw, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI } from '@/lib/api';
import toast from 'react-hot-toast';

interface Card { front: string; back: string; topic: string; difficulty: string; }
interface Deck { _id: string; title: string; cards: Card[]; }
interface Course { _id: string; title: string; }

export default function FlashcardsPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [decks, setDecks] = useState<Deck[]>([]);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mastery, setMastery] = useState<Record<number, 'new' | 'learning' | 'mastered'>>({});

  useEffect(() => { coursesAPI.getAll().then(r => setCourses(r.data.courses || [])); }, []);

  const loadDecks = async (courseId: string) => {
    setLoading(true);
    try {
      const { data } = await aiAPI.getFlashcards(courseId);
      setDecks(data.decks || []);
    } finally { setLoading(false); }
  };

  const generateDeck = async () => {
    if (!selectedCourse) return toast.error('Select a course');
    setGenerating(true);
    try {
      const { data } = await aiAPI.generateFlashcards({ courseId: selectedCourse, count: 20 });
      setActiveDeck(data.deck);
      setCardIndex(0);
      setFlipped(false);
      setMastery({});
      loadDecks(selectedCourse);
    } catch { toast.error('Generation failed'); }
    finally { setGenerating(false); }
  };

  const next = () => { setCardIndex(p => Math.min(p + 1, (activeDeck?.cards.length || 1) - 1)); setFlipped(false); };
  const prev = () => { setCardIndex(p => Math.max(0, p - 1)); setFlipped(false); };

  const markMastery = (status: 'learning' | 'mastered') => {
    setMastery(p => ({ ...p, [cardIndex]: status }));
    if (cardIndex < (activeDeck?.cards.length || 1) - 1) next();
  };

  const card = activeDeck?.cards[cardIndex];
  const masteredCount = Object.values(mastery).filter(m => m === 'mastered').length;
  const total = activeDeck?.cards.length || 0;
  const diffColors = { easy: 'badge-green', medium: 'badge-orange', hard: 'badge-red' };

  return (
    <DashboardLayout title="AI Flashcards" subtitle="Rapid revision with smart flashcard decks">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Controls */}
        <div className="card">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-48">
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Course</label>
              <div className="relative">
                <select
                  value={selectedCourse}
                  onChange={e => { setSelectedCourse(e.target.value); loadDecks(e.target.value); setActiveDeck(null); }}
                  className="input appearance-none pr-8"
                >
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>
            <button onClick={generateDeck} disabled={generating || !selectedCourse} className="btn-primary disabled:opacity-50">
              {generating ? <><Loader2 size={16} className="animate-spin" /> Generating...</> : <><Zap size={16} /> Generate Deck</>}
            </button>
          </div>

          {/* Existing decks */}
          {!loading && decks.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>YOUR DECKS</p>
              <div className="flex flex-wrap gap-2">
                {decks.map(d => (
                  <button key={d._id} onClick={() => { setActiveDeck(d); setCardIndex(0); setFlipped(false); setMastery({}); }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all ${activeDeck?._id === d._id ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-custom bg-hover'}`}
                    style={{ color: activeDeck?._id === d._id ? undefined : 'var(--text-secondary)' }}>
                    {d.title} ({d.cards.length} cards)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Flashcard Deck */}
        {activeDeck && card && (
          <div className="space-y-4">
            {/* Progress */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {cardIndex + 1} / {total}
                </span>
                <span className={`badge ${diffColors[card.difficulty as keyof typeof diffColors] || 'badge-purple'}`}>
                  {card.difficulty}
                </span>
                <span className="badge badge-cyan">{card.topic}</span>
              </div>
              {masteredCount > 0 && (
                <span className="badge badge-green">✓ {masteredCount} mastered</span>
              )}
            </div>

            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${((cardIndex + 1) / total) * 100}%` }} />
            </div>

            {/* Card */}
            <div className="flashcard-container" style={{ height: '320px' }} onClick={() => setFlipped(p => !p)}>
              <motion.div
                className="flashcard-inner w-full h-full cursor-pointer"
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ duration: 0.5, ease: 'easeInOut' }}
                style={{ transformStyle: 'preserve-3d', position: 'relative' }}
              >
                {/* Front */}
                <div
                  className="flashcard-face"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '1rem',
                  }}
                >
                  <div className="text-center">
                    <p className="text-purple-200 text-xs font-semibold uppercase tracking-widest mb-4">Question</p>
                    <p className="text-white text-xl font-bold leading-relaxed">{card.front}</p>
                    <p className="text-purple-300 text-xs mt-6">Click to reveal answer</p>
                  </div>
                </div>

                {/* Back */}
                <div
                  className="flashcard-face"
                  style={{
                    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '1rem',
                  }}
                >
                  <div className="text-center">
                    <p className="text-emerald-800 text-xs font-semibold uppercase tracking-widest mb-4">Answer</p>
                    <p className="text-white text-lg font-semibold leading-relaxed">{card.back}</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Mastery buttons (shown after flip) */}
            <AnimatePresence>
              {flipped && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex gap-3">
                  <button onClick={() => markMastery('learning')} className="flex-1 py-3 rounded-xl font-semibold text-sm text-orange-600 border-2 border-orange-200 bg-orange-50 hover:bg-orange-100 transition-colors">
                    😅 Still Learning
                  </button>
                  <button onClick={() => markMastery('mastered')} className="flex-1 py-3 rounded-xl font-semibold text-sm text-green-600 border-2 border-green-200 bg-green-50 hover:bg-green-100 transition-colors">
                    ✅ Got It!
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button onClick={prev} disabled={cardIndex === 0} className="btn-secondary disabled:opacity-40">
                <ChevronLeft size={16} /> Previous
              </button>
              <button onClick={() => { setCardIndex(0); setFlipped(false); setMastery({}); }} className="btn-ghost text-xs">
                <RotateCcw size={14} /> Restart
              </button>
              <button onClick={next} disabled={cardIndex === total - 1} className="btn-primary disabled:opacity-40">
                Next <ChevronRight size={16} />
              </button>
            </div>

            {/* All done */}
            {cardIndex === total - 1 && masteredCount === total && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="card text-center bg-gradient-to-br from-green-50 to-teal-50 border-green-200">
                <div className="text-4xl mb-2">🎉</div>
                <h3 className="font-bold text-green-700 mb-1">Deck Complete!</h3>
                <p className="text-sm text-green-600">You mastered all {total} cards!</p>
              </motion.div>
            )}
          </div>
        )}

        {!activeDeck && !generating && (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">⚡</div>
            <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>No Flashcards Yet</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select a course and generate a deck from your uploaded materials</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
