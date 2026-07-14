'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, BookOpen, Loader2, FileText, ChevronDown } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { aiAPI, coursesAPI } from '@/lib/api';
import { useStore } from '@/store/useStore';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  citations?: { source: string; page: number; snippet: string }[];
  timestamp: Date;
}

interface Course {
  _id: string;
  title: string;
  color?: string;
}

export default function AIAssistantPage() {
  const { user } = useStore();
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: "👋 Hi! I'm **StudyMate AI**, your intelligent study assistant.\n\nI can answer questions directly from your uploaded course materials. Select a course and ask me anything — I'll cite the exact document and page for every answer!\n\n**Try asking:**\n- 'Explain the concept of inheritance in OOP'\n- 'What are the main topics in Chapter 3?'\n- 'Summarize the key points from the uploaded PDF'",
    citations: [],
    timestamp: new Date(),
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    coursesAPI.getAll().then((r) => setCourses(r.data.courses || []));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    if (!selectedCourse) { toast.error('Please select a course first'); return; }

    const userMsg: Message = { role: 'user', content: input.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const { data } = await aiAPI.chat({
        question: userMsg.content,
        courseId: selectedCourse,
        conversationHistory: history,
        userId: user?._id,
      });
      const aiMsg: Message = {
        role: 'assistant',
        content: data.answer,
        citations: data.citations || [],
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: '❌ Sorry, I encountered an error. Please ensure the AI service is running.',
        citations: [],
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const suggestions = [
    'Explain this chapter in simple terms',
    'What are the key formulas I need to know?',
    'Give me 5 important points for the exam',
    'What is the difference between X and Y?',
  ];

  return (
    <DashboardLayout title="AI Assistant" subtitle="Ask anything from your course materials">
      <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">

        {/* Course selector */}
        <div className="card mb-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Bot size={18} className="text-purple-600" />
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Course Context:</span>
            </div>
            <div className="relative">
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="input py-2 pr-8 appearance-none cursor-pointer text-sm"
                style={{ minWidth: '220px' }}
              >
                <option value="">Select a course...</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>{c.title}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
            </div>
            {selectedCourse && <span className="badge badge-green">✓ Context loaded</span>}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-purple-500 to-indigo-500'
                    : 'bg-gradient-to-br from-cyan-500 to-blue-500'
                }`}>
                  {msg.role === 'user'
                    ? <User size={16} className="text-white" />
                    : <Bot size={16} className="text-white" />}
                </div>

                {/* Bubble */}
                <div className={`max-w-[80%] space-y-2 ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        className="prose prose-sm max-w-none"
                        components={{
                          p: ({children}) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                          strong: ({children}) => <strong className="font-bold text-purple-700 dark:text-purple-300">{children}</strong>,
                          code: ({children}) => <code className="bg-purple-100 dark:bg-purple-900/30 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>,
                          ul: ({children}) => <ul className="list-disc ml-4 space-y-1">{children}</ul>,
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <p className="leading-relaxed">{msg.content}</p>
                    )}
                  </div>

                  {/* Citations */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="space-y-1.5">
                      {msg.citations.map((c, ci) => (
                        <div key={ci} className="flex items-start gap-2 px-3 py-2 rounded-xl text-xs" style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)' }}>
                          <FileText size={12} className="text-purple-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {c.source}
                            </span>
                            <span className="ml-1" style={{ color: 'var(--text-muted)' }}>• Page {c.page}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                <Bot size={16} className="text-white" />
              </div>
              <div className="chat-bubble-ai flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-purple-600" />
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Searching your materials...</span>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestion chips */}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => { setInput(s); inputRef.current?.focus(); }}
                className="text-xs px-3 py-1.5 rounded-full font-medium transition-all"
                style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input area */}
        <div className="card py-3 px-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your course materials..."
                className="w-full resize-none text-sm outline-none bg-transparent leading-relaxed"
                style={{ color: 'var(--text-primary)', minHeight: '44px', maxHeight: '120px' }}
                rows={1}
              />
            </div>
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading || !selectedCourse}
              className="btn-primary px-4 py-2.5 flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send size={16} />
            </button>
          </div>
          <p className="text-[10px] mt-2" style={{ color: 'var(--text-muted)' }}>
            Press Enter to send • Shift+Enter for new line • Answers are grounded in your uploaded materials
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
