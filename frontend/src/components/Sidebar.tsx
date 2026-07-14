'use client';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, BookOpen, Brain, FileQuestion, Layers, Calendar,
  Code2, BarChart3, Search, Bell, Settings, LogOut, ChevronLeft,
  Zap, GraduationCap, Menu,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import ThemeToggle from './ThemeToggle';

const studentNav = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/courses', icon: BookOpen, label: 'My Courses' },
  { href: '/ai-assistant', icon: Brain, label: 'AI Assistant' },
  { href: '/ai-quiz', icon: FileQuestion, label: 'Quiz Generator' },
  { href: '/ai-summarizer', icon: Layers, label: 'Summarizer' },
  { href: '/flashcards', icon: Zap, label: 'Flashcards' },
  { href: '/study-planner', icon: Calendar, label: 'Study Planner' },
  { href: '/coding-assistant', icon: Code2, label: 'Coding Assistant' },
  { href: '/performance', icon: BarChart3, label: 'Performance' },
  { href: '/search', icon: Search, label: 'Smart Search' },
];

const facultyNav = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/courses', icon: BookOpen, label: 'Manage Courses' },
  { href: '/performance', icon: BarChart3, label: 'Analytics' },
  { href: '/search', icon: Search, label: 'Smart Search' },
];

export default function Sidebar() {
  const { user, sidebarOpen, toggleSidebar, logout } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  const nav = user?.role === 'faculty' ? facultyNav : studentNav;

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleSidebar}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        className="sidebar fixed left-0 top-0 h-full z-40 flex flex-col overflow-hidden"
        initial={false}
        animate={{ width: sidebarOpen ? 260 : 0 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
      >
        <div className="flex flex-col h-full w-[260px]">
          {/* Logo */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-lg">
                <GraduationCap size={18} className="text-white" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">StudyMate AI</span>
            </Link>
            <button onClick={toggleSidebar} className="text-white/50 hover:text-white transition-colors">
              <ChevronLeft size={18} />
            </button>
          </div>

          {/* User pill */}
          <div className="mx-3 mt-4 p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">{user?.name || 'Student'}</p>
              <p className="text-purple-300 text-xs capitalize">{user?.role || 'student'}</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4 space-y-0.5">
            <p className="text-white/30 text-[10px] font-semibold uppercase tracking-widest px-6 mb-2">
              {user?.role === 'faculty' ? 'Faculty Tools' : 'Learning Tools'}
            </p>
            {nav.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`sidebar-link ${isActive ? 'active' : ''}`}>
                    <item.icon size={18} className="flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {isActive && (
                      <motion.div
                        className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-300"
                        layoutId="activeIndicator"
                      />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* Bottom actions */}
          <div className="border-t border-white/10 p-3 space-y-1">
            <div className="flex items-center justify-between px-4 py-2">
              <span className="text-white/50 text-xs font-medium">Theme</span>
              <ThemeToggle />
            </div>
            <Link href="/settings">
              <div className="sidebar-link">
                <Settings size={16} />
                <span>Settings</span>
              </div>
            </Link>
            <button onClick={logout} className="sidebar-link w-full text-red-400 hover:text-red-300">
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </motion.aside>
    </>
  );
}

// Floating toggle button when sidebar is closed
export function SidebarToggle() {
  const { toggleSidebar, sidebarOpen } = useStore();
  return (
    <button
      onClick={toggleSidebar}
      className="p-2 rounded-xl btn-ghost"
      aria-label="Toggle sidebar"
    >
      <Menu size={20} />
    </button>
  );
}
