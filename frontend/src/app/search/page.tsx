'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search, FileText, BookOpen, Loader2 } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { searchAPI, coursesAPI } from '@/lib/api';

interface SearchResult {
  snippet: string;
  source: string;
  page: number;
  materialId: string;
  courseId: string;
  relevanceScore: number;
}
interface Course { _id: string; title: string; }

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => { coursesAPI.getAll().then(r => setCourses(r.data.courses || [])); }, []);

  useEffect(() => {
    if (initialQuery) performSearch(initialQuery);
  }, [initialQuery]);

  const performSearch = async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const { data } = await searchAPI.semantic(q, selectedCourse || undefined);
      setResults(data.results || []);
    } catch { setResults([]); }
    finally { setLoading(false); }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  const getScoreColor = (score: number) => {
    if (score > 0.8) return 'badge-green';
    if (score > 0.6) return 'badge-orange';
    return 'badge-blue';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Search bar */}
      <form onSubmit={handleSubmit} className="card">
        <div className="flex items-center gap-2 mb-4">
          <Search size={20} className="text-purple-600" />
          <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Semantic Search</h2>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          Search by concept — e.g. &quot;inheritance&quot;, &quot;Dijkstra algorithm&quot;, &quot;Newton&apos;s laws&quot;
        </p>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search concepts, topics, formulas..."
              className="input pl-10"
              autoFocus
            />
          </div>
          <select
            value={selectedCourse}
            onChange={e => setSelectedCourse(e.target.value)}
            className="input w-48 hidden sm:block"
          >
            <option value="">All Courses</option>
            {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
          </select>
          <button type="submit" disabled={loading || !query.trim()} className="btn-primary px-6 disabled:opacity-50">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </div>

        {/* Suggestion chips */}
        <div className="flex flex-wrap gap-2 mt-4">
          {['Recursion', 'Binary Search', 'Polymorphism', 'Normalization', 'Sorting Algorithms', 'Linked List'].map(s => (
            <button key={s} type="button"
              onClick={() => { setQuery(s); performSearch(s); }}
              className="text-xs px-3 py-1.5 rounded-full font-medium transition-all"
              style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              {s}
            </button>
          ))}
        </div>
      </form>

      {/* Results */}
      {loading && (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="skeleton rounded-2xl h-28" />)}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="card text-center py-16">
          <BookOpen size={40} className="mx-auto mb-3 text-purple-300" />
          <h3 className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>No results found</h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Make sure materials are uploaded and indexed. Try different keywords.
          </p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
              {results.length} result{results.length > 1 ? 's' : ''} for &quot;<span style={{ color: 'var(--text-primary)' }}>{query}</span>&quot;
            </p>
          </div>

          {results.map((r, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--bg-hover)' }}>
                  <FileText size={18} className="text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{r.source}</span>
                    <span className="badge badge-purple text-xs">Page {r.page}</span>
                    <span className={`badge ${getScoreColor(r.relevanceScore)} text-xs`}>
                      {Math.round(r.relevanceScore * 100)}% match
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {r.snippet}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {!searched && !loading && (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Search Your Course Materials</h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Type any concept, formula, or topic — AI will find relevant content across all uploaded materials
          </p>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <DashboardLayout title="Smart Search" subtitle="Semantic concept search across all materials">
      <Suspense fallback={<div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>Loading...</div>}>
        <SearchContent />
      </Suspense>
    </DashboardLayout>
  );
}
