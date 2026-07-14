'use client';
import { useStore, type Theme } from '@/store/useStore';
import { Sun, Moon, Monitor, Palette } from 'lucide-react';
import { useState } from 'react';

const themes: { value: Theme; label: string; emoji: string }[] = [
  { value: 'light', label: 'Light', emoji: '☀️' },
  { value: 'dark', label: 'Dark', emoji: '🌙' },
  { value: 'system', label: 'System', emoji: '💻' },
  { value: 'vibrant', label: 'Vibrant', emoji: '🎨' },
  { value: 'ocean', label: 'Ocean', emoji: '🌊' },
  { value: 'forest', label: 'Forest', emoji: '🌿' },
];

export default function ThemeToggle() {
  const { theme, setTheme } = useStore();
  const [open, setOpen] = useState(false);

  const currentIcon = {
    light: <Sun size={14} />,
    dark: <Moon size={14} />,
    system: <Monitor size={14} />,
    vibrant: <Palette size={14} />,
    ocean: <Palette size={14} />,
    forest: <Palette size={14} />,
  }[theme] || <Monitor size={14} />;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors text-xs font-medium"
      >
        {currentIcon}
        <span className="capitalize">{theme}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute bottom-8 right-0 z-50 rounded-2xl p-2 w-40 shadow-2xl"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
          >
            {themes.map((t) => (
              <button
                key={t.value}
                onClick={() => { setTheme(t.value); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  theme === t.value ? 'bg-purple-600 text-white' : 'text-secondary hover:bg-hover'
                }`}
              >
                <span>{t.emoji}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
