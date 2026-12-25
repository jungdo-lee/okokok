import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUBSCRIBER_KEY = 'subscriber_id';
const DEVICE_KEY = 'device_id';

interface SubscriberState {
  subscriberId: string | null;
  deviceId: string | null;
  isLoading: boolean;
  loadSubscriber: () => Promise<void>;
  setSubscriberId: (id: string) => Promise<void>;
  getOrCreateDeviceId: () => Promise<string>;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const useSubscriberStore = create<SubscriberState>((set, get) => ({
  subscriberId: null,
  deviceId: null,
  isLoading: true,

  loadSubscriber: async () => {
    try {
      const [sid, did] = await Promise.all([
        AsyncStorage.getItem(SUBSCRIBER_KEY),
        AsyncStorage.getItem(DEVICE_KEY),
      ]);
      set({ subscriberId: sid, deviceId: did, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setSubscriberId: async (id: string) => {
    await AsyncStorage.setItem(SUBSCRIBER_KEY, id);
    set({ subscriberId: id });
  },

  getOrCreateDeviceId: async () => {
    const existing = get().deviceId;
    if (existing) return existing;
    let did = await AsyncStorage.getItem(DEVICE_KEY);
    if (!did) {
      did = generateUUID();
      await AsyncStorage.setItem(DEVICE_KEY, did);
    }
    set({ deviceId: did });
    return did;
  },
}));
