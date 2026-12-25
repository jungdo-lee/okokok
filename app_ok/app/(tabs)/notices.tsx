import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useNotices } from '../../src/hooks/useContents';
import { ContentItem } from '../../src/types/content';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';

export default function NoticesScreen() {
  const router = useRouter();
  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useNotices();

  const notices = data?.pages.flatMap((page) => page.data) ?? [];

  const renderItem = useCallback(
    ({ item }: { item: ContentItem }) => (
      <TouchableOpacity
        style={styles.item}
        onPress={() => router.push(`/notice/${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.row}>
          {item.data.is_pinned && (
            <View style={styles.pinBadge}>
              <Text style={styles.pinText}>고정</Text>
            </View>
          )}
          {item.data.category && (
            <Text style={styles.category}>{item.data.category}</Text>
          )}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {item.data.title}
        </Text>
        <Text style={styles.date}>
          {new Date(item.created_at).toLocaleDateString('ko-KR')}
        </Text>
      </TouchableOpacity>
    ),
    [router],
  );

  if (isLoading) return <LoadingView />;
  if (isError) return <ErrorView onRetry={refetch} />;

  return (
    <FlatList
      style={styles.container}
      data={notices}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshing={false}
      onRefresh={refetch}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        isFetchingNextPage ? (
          <ActivityIndicator style={styles.footer} color="#3b82f6" />
        ) : null
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyText}>등록된 공지사항이 없습니다.</Text>
        </View>
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  item: {
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  pinBadge: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pinText: {
    fontSize: 11,
    color: '#dc2626',
    fontWeight: '600',
  },
  category: {
    fontSize: 12,
    color: '#6b7280',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 22,
  },
  date: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 6,
  },
  separator: {
    height: 1,
    backgroundColor: '#f3f4f6',
  },
  footer: {
    paddingVertical: 20,
  },
  empty: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
  },
});
