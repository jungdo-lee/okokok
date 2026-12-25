import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  dismissedPopups: Record<string, string>; // popupId -> date string (YYYY-MM-DD)
  isPopupDismissedToday: (popupId: string) => boolean;
  dismissPopupToday: (popupId: string) => Promise<void>;
  loadDismissedPopups: () => Promise<void>;
}

const POPUP_STORAGE_KEY = 'dismissed_popups';

export const useAppStore = create<AppState>((set, get) => ({
  dismissedPopups: {},

  isPopupDismissedToday: (popupId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    return get().dismissedPopups[popupId] === today;
  },

  dismissPopupToday: async (popupId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const updated = { ...get().dismissedPopups, [popupId]: today };
    set({ dismissedPopups: updated });
    await AsyncStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify(updated));
  },

  loadDismissedPopups: async () => {
    try {
      const stored = await AsyncStorage.getItem(POPUP_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // 오늘 날짜가 아닌 항목 제거
        const today = new Date().toISOString().slice(0, 10);
        const filtered: Record<string, string> = {};
        Object.entries(parsed).forEach(([k, v]) => {
          if (v === today) filtered[k] = v as string;
        });
        set({ dismissedPopups: filtered });
        // 정리된 데이터 다시 저장
        await AsyncStorage.setItem(POPUP_STORAGE_KEY, JSON.stringify(filtered));
      }
    } catch {
      // ignore
    }
  },
}));
