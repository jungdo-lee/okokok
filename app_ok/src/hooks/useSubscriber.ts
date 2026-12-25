import { useCallback } from 'react';
import { useSubscriberStore } from '../store/subscriberStore';
import { api } from '../api/adminOk';

export function useSubscriber() {
  const { subscriberId, setSubscriberId, getOrCreateDeviceId, isLoading } = useSubscriberStore();

  const ensureSubscriber = useCallback(async (): Promise<string> => {
    if (subscriberId) return subscriberId;
    const deviceId = await getOrCreateDeviceId();
    const result = await api.registerSubscriber(deviceId);
    await setSubscriberId(result.subscriber_id);
    return result.subscriber_id;
  }, [subscriberId, setSubscriberId, getOrCreateDeviceId]);

  return { subscriberId, ensureSubscriber, isLoading };
}
