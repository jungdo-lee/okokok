import { create } from 'zustand';
import { AuthUser, LoginRequest, ApiResponse, LoginResponse } from '@/types/auth';
import { API } from '@/constants';

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<ApiResponse<LoginResponse>>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (credentials: LoginRequest) => {
    const res = await fetch(API.AUTH.LOGIN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data: ApiResponse<LoginResponse> = await res.json();

    if (data.success && data.data) {
      set({ user: data.data.user, isAuthenticated: true, isLoading: false });
    }
    return data;
  },

  logout: async () => {
    await fetch(API.AUTH.LOGOUT, { method: 'POST' });
    set({ user: null, isAuthenticated: false });
    // Reset menu store cache on logout
    const { useMenuStore } = await import('@/stores/menuStore');
    useMenuStore.getState().reset();
  },

  fetchMe: async () => {
    try {
      set({ isLoading: true });
      const res = await fetch(API.AUTH.ME);
      const data: ApiResponse<AuthUser> = await res.json();

      if (data.success && data.data) {
        set({ user: data.data, isAuthenticated: true, isLoading: false });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user) => set({ user, isAuthenticated: !!user }),
}));
