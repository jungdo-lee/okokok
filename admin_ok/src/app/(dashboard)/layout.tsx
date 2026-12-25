'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('sidebar_open');
    if (saved !== null) setSidebarOpen(JSON.parse(saved));
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      localStorage.setItem('sidebar_open', JSON.stringify(!prev));
      return !prev;
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onToggleSidebar={toggleSidebar} />
      <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
      <main
        className={cn(
          'min-h-[calc(100vh-3.5rem)] transition-all duration-300 pt-4 pb-8 px-6',
          sidebarOpen ? 'ml-60' : 'ml-16'
        )}
      >
        <div className="mb-4">
          <Breadcrumb />
        </div>
        {children}
      </main>
    </div>
  );
}
