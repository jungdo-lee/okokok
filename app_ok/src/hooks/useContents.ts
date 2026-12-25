import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../api/adminOk';

// 배너 목록
export function useBanners(position?: string) {
  return useQuery({
    queryKey: ['banners', position],
    queryFn: () => api.getBanners(position),
    staleTime: 60 * 1000,
  });
}

// 공지사항 무한스크롤
export function useNotices() {
  return useInfiniteQuery({
    queryKey: ['notices'],
    queryFn: ({ pageParam = 1 }) => api.getNotices(pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.total_pages ? lastPage.page + 1 : undefined,
    initialPageParam: 1,
    staleTime: 30 * 1000,
  });
}

// 공지사항 상세
export function useNoticeDetail(id: string) {
  return useQuery({
    queryKey: ['notice', id],
    queryFn: () => api.getNotice(id),
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  });
}

// FAQ 목록
export function useFAQs(category?: string) {
  return useQuery({
    queryKey: ['faqs', category],
    queryFn: () => api.getFAQs(category),
    staleTime: 10 * 60 * 1000,
  });
}

// 이벤트 목록
export function useEvents() {
  return useQuery({
    queryKey: ['events'],
    queryFn: () => api.getEvents(),
    staleTime: 2 * 60 * 1000,
  });
}

// 약관
export function useTerms(termsType: string) {
  return useQuery({
    queryKey: ['terms', termsType],
    queryFn: () => api.getTerms(termsType),
    staleTime: 60 * 60 * 1000,
    enabled: !!termsType,
  });
}

// 팝업
export function usePopups() {
  return useQuery({
    queryKey: ['popups'],
    queryFn: () => api.getPopups(),
    staleTime: 60 * 1000,
  });
}

// 스플래시
export function useSplash() {
  return useQuery({
    queryKey: ['splash'],
    queryFn: () => api.getSplash(),
    staleTime: 5 * 60 * 1000,
  });
}
