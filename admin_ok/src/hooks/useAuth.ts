'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';

export function useAuth() {
  const { user, isLoading, isAuthenticated, fetchMe, login, logout } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated && isLoading) {
      fetchMe();
    }
  }, [isAuthenticated, isLoading, fetchMe]);

  return { user, isLoading, isAuthenticated, login, logout };
}
