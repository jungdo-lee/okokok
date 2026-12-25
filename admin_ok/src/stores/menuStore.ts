import { create } from 'zustand';
import { MenuTreeItem } from '@/types/menu';
import { ApiResponse } from '@/types/auth';
import { API } from '@/constants';

interface MenuState {
  menus: MenuTreeItem[];
  isLoaded: boolean;
  isLoading: boolean;
  fetchMyMenus: () => Promise<void>;
  refreshMenus: () => Promise<void>;
  reset: () => void;
}

export const useMenuStore = create<MenuState>((set, get) => ({
  menus: [],
  isLoaded: false,
  isLoading: false,

  fetchMyMenus: async () => {
    if (get().isLoaded || get().isLoading) return;

    set({ isLoading: true });
    try {
      const res = await fetch(API.MENU_MY);
      const data: ApiResponse<MenuTreeItem[]> = await res.json();

      if (data.success && data.data) {
        set({ menus: data.data, isLoaded: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  refreshMenus: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch(API.MENU_MY);
      const data: ApiResponse<MenuTreeItem[]> = await res.json();

      if (data.success && data.data) {
        set({ menus: data.data, isLoaded: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  reset: () => set({ menus: [], isLoaded: false, isLoading: false }),
}));
