'use client';
import { Bell, Search } from 'lucide-react';
import { SidebarToggle } from './Sidebar';
import { useStore } from '@/store/useStore';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface TopbarProps {
  title?: string;
  subtitle?: string;
}

export default function Topbar({ title, subtitle }: TopbarProps) {
  const { user } = useStore();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) router.push(`/search?q=${encodeURIComponent(search.trim())}`);
  };

  return (
    <header className="topbar sticky top-0 z-20 flex items-center gap-4 px-6 py-4">
      <SidebarToggle />

      {/* Title */}
      {title && (
        <div className="hidden md:block">
          <h1 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>{title}</h1>
          {subtitle && <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
        </div>
      )}

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md mx-auto">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search concepts, topics, notes..."
            className="input pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
      </form>

      <div className="flex items-center gap-2 ml-auto">
        {/* Notifications */}
        <button className="relative p-2 btn-ghost rounded-xl" aria-label="Notifications">
          <Bell size={18} />
          <span className="notif-dot" />
        </button>

        {/* Avatar */}
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm cursor-pointer">
          {user?.name?.charAt(0).toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  );
}
