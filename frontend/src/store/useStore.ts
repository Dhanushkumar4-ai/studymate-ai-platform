'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'vibrant' | 'ocean' | 'forest' | 'system';

interface User {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'faculty' | 'admin';
  avatar?: string;
  studyStreak?: number;
  theme?: Theme;
  enrolledCourses?: string[];
}

interface AppState {
  user: User | null;
  token: string | null;
  theme: Theme;
  sidebarOpen: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
  logout: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      theme: 'system',
      sidebarOpen: true,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setTheme: (theme) => {
        set({ theme });
        if (typeof document !== 'undefined') {
          if (theme === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
          } else {
            document.documentElement.setAttribute('data-theme', theme);
          }
        }
      },
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      logout: () => {
        set({ user: null, token: null });
        if (typeof window !== 'undefined') {
          localStorage.removeItem('studymate_token');
          localStorage.removeItem('studymate_user');
          window.location.href = '/login';
        }
      },
    }),
    {
      name: 'studymate-store',
      partialize: (state) => ({ user: state.user, token: state.token, theme: state.theme }),
    }
  )
);
