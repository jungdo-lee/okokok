import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/adminOk';
import { useSubscriber } from './useSubscriber';

export function useContentStates(contentIds: string[]) {
  const { subscriberId } = useSubscriber();
  return useQuery({
    queryKey: ['contentStates', subscriberId, contentIds],
    queryFn: () => api.getContentStates(contentIds),
    enabled: !!subscriberId && contentIds.length > 0,
    staleTime: 30 * 1000,
  });
}

export function useToggleBookmark() {
  const queryClient = useQueryClient();
  const { ensureSubscriber } = useSubscriber();

  return useMutation({
    mutationFn: async ({ contentId, contentTypeCode, add }: { contentId: string; contentTypeCode: string; add: boolean }) => {
      await ensureSubscriber();
      return api.toggleBookmark(contentId, contentTypeCode, add);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contentStates'] });
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
    },
  });
}

export function useRecordView() {
  const { ensureSubscriber } = useSubscriber();
  return useMutation({
    mutationFn: async ({ contentId, contentTypeCode }: { contentId: string; contentTypeCode: string }) => {
      await ensureSubscriber();
      return api.recordView(contentId, contentTypeCode);
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();
  const { ensureSubscriber } = useSubscriber();
  return useMutation({
    mutationFn: async ({ contentId, contentTypeCode }: { contentId: string; contentTypeCode: string }) => {
      await ensureSubscriber();
      return api.markAsRead(contentId, contentTypeCode);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contentStates'] });
    },
  });
}

export function useBookmarks(page = 1) {
  const { subscriberId } = useSubscriber();
  return useQuery({
    queryKey: ['bookmarks', subscriberId, page],
    queryFn: () => api.getBookmarks(page),
    enabled: !!subscriberId,
    staleTime: 30 * 1000,
  });
}

export function useRecents(page = 1) {
  const { subscriberId } = useSubscriber();
  return useQuery({
    queryKey: ['recents', subscriberId, page],
    queryFn: () => api.getRecents(page),
    enabled: !!subscriberId,
    staleTime: 30 * 1000,
  });
}
