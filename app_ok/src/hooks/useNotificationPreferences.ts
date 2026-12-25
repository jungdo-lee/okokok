import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/adminOk';
import { useSubscriber } from './useSubscriber';

export function useNotificationPreferences() {
  const { subscriberId } = useSubscriber();
  return useQuery({
    queryKey: ['preferences', subscriberId],
    queryFn: () => api.getPreferences(),
    enabled: !!subscriberId,
    staleTime: 60 * 1000,
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: { content_type_code: string; push_enabled: boolean }[]) =>
      api.updatePreferences(preferences),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
    },
  });
}
