'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { GraduationCap, Eye, EyeOff, Zap, Brain, BookOpen, Loader2 } from 'lucide-react';
import { authAPI } from '@/lib/api';
import { useStore } from '@/store/useStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'student' | 'faculty' | null>(null);
  const { setUser, setToken } = useStore();
  const router = useRouter();

  const doLogin = async (loginEmail: string, loginPassword: string) => {
    const { data } = await authAPI.login({ email: loginEmail, password: loginPassword });
    if (!data.token || !data.user) throw new Error('Invalid response from server');
    // Save to store and localStorage
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('studymate_token', data.token);
    toast.success(`Welcome, ${data.user.name}! 🎉`);
    // Hard redirect ensures we leave the login page completely
    window.location.href = '/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return toast.error('Please fill all fields');
    setLoading(true);
    try {
      await doLogin(email, password);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Login failed. Check credentials.';
      toast.error(msg);
      setLoading(false);
    }
  };

  const handleDemo = async (role: 'student' | 'faculty') => {
    setDemoLoading(role);
    const creds = {
      student: { email: 'student@demo.com', password: 'demo1234' },
      faculty: { email: 'faculty@demo.com', password: 'demo1234' },
    };
    try {
      await doLogin(creds[role].email, creds[role].password);
    } catch {
      // Demo user might not exist, try to register then login
      try {
        await authAPI.register({
          name: role === 'student' ? 'Demo Student' : 'Demo Faculty',
          email: creds[role].email,
          password: creds[role].password,
          role,
        });
        await doLogin(creds[role].email, creds[role].password);
      } catch (err2: unknown) {
        const msg = (err2 as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Demo login failed';
        toast.error(msg);
        setDemoLoading(null);
      }
    }
  };

  const features = [
    { icon: Brain, label: 'AI-Powered Q&A from your notes', color: 'text-purple-400' },
    { icon: Zap, label: 'Smart Flashcards & Quizzes', color: 'text-yellow-400' },
    { icon: BookOpen, label: 'Auto Chapter Summaries', color: 'text-green-400' },
  ];

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden" style={{ background: 'var(--bg-sidebar)' }}>
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/80 to-indigo-900/60" />
        <div className="relative z-10 flex flex-col justify-center px-16 py-12 w-full">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <GraduationCap size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">StudyMate AI</h1>
              <p className="text-purple-300 text-sm">Intelligent Learning Platform</p>
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              Your AI Study<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-cyan-300">
                Partner
              </span>
            </h2>
            <p className="text-purple-200 text-lg mb-12">
              Learn smarter with AI that understands your course materials
            </p>
          </motion.div>

          <div className="space-y-4">
            {features.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-center gap-4 bg-white/5 backdrop-blur rounded-2xl px-5 py-4 border border-white/10"
              >
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <f.icon size={20} className={f.color} />
                </div>
                <span className="text-white font-medium">{f.label}</span>
              </motion.div>
            ))}
          </div>

          <div className="absolute top-20 right-10 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl" />
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
              <GraduationCap size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>StudyMate AI</span>
          </div>

          <h2 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Welcome back! 👋</h2>
          <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>Sign in to continue your learning journey</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="input"
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pr-12"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !!demoLoading}
              className="btn-primary w-full justify-center py-3 text-base disabled:opacity-60"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Signing in...</> : 'Sign In →'}
            </button>
          </form>

          <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-semibold text-purple-600 hover:text-purple-500">
              Create one free
            </Link>
          </p>

          {/* Demo Login Buttons */}
          <div className="mt-6 p-4 rounded-xl space-y-3" style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)' }}>
            <p className="text-xs font-semibold text-center" style={{ color: 'var(--text-muted)' }}>🎓 Try Demo — No signup needed</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDemo('student')}
                disabled={loading || !!demoLoading}
                className="btn-secondary justify-center py-2.5 text-sm disabled:opacity-60"
              >
                {demoLoading === 'student' ? <Loader2 size={14} className="animate-spin" /> : '🎒'} Student Demo
              </button>
              <button
                onClick={() => handleDemo('faculty')}
                disabled={loading || !!demoLoading}
                className="btn-primary justify-center py-2.5 text-sm disabled:opacity-60"
              >
                {demoLoading === 'faculty' ? <Loader2 size={14} className="animate-spin" /> : '👨‍🏫'} Faculty Demo
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
