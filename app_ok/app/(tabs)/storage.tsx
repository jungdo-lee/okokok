import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useBookmarks, useRecents } from '../../src/hooks/useContentState';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';

type Tab = 'bookmarks' | 'recents';

export default function StorageScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('bookmarks');
  const router = useRouter();

  const { data: bookmarkData, isLoading: bLoading, isError: bError, refetch: bRefetch } = useBookmarks();
  const { data: recentData, isLoading: rLoading, isError: rError, refetch: rRefetch } = useRecents();

  const isLoading = activeTab === 'bookmarks' ? bLoading : rLoading;
  const isError = activeTab === 'bookmarks' ? bError : rError;
  const refetch = activeTab === 'bookmarks' ? bRefetch : rRefetch;
  const items = activeTab === 'bookmarks'
    ? (bookmarkData?.data ?? [])
    : (recentData?.data ?? []);

  if (isLoading) return <LoadingView />;
  if (isError) return <ErrorView onRetry={refetch} />;

  return (
    <View style={styles.container}>
      {/* Segment control */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segment, activeTab === 'bookmarks' && styles.segmentActive]}
          onPress={() => setActiveTab('bookmarks')}
        >
          <Text style={[styles.segmentText, activeTab === 'bookmarks' && styles.segmentTextActive]}>
            북마크
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segment, activeTab === 'recents' && styles.segmentActive]}
          onPress={() => setActiveTab('recents')}
        >
          <Text style={[styles.segmentText, activeTab === 'recents' && styles.segmentTextActive]}>
            최근 본 글
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item: any) => item.content_id}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} />}
        renderItem={({ item }: { item: any }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => {
              if (item.content_type_code === 'notice') {
                router.push(`/notice/${item.content_id}`);
              }
            }}
          >
            <Text style={styles.typeLabel}>{item.content_type_code}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {item.content?.data?.title || item.content?.data?.question || '제목 없음'}
            </Text>
            <Text style={styles.date}>
              {activeTab === 'bookmarks'
                ? new Date(item.bookmarked_at).toLocaleDateString('ko-KR')
                : new Date(item.last_viewed_at).toLocaleDateString('ko-KR')}
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {activeTab === 'bookmarks' ? '북마크한 글이 없습니다.' : '최근 본 글이 없습니다.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  segmentContainer: {
    flexDirection: 'row',
    margin: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    padding: 2,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: { fontSize: 14, fontWeight: '500', color: '#6b7280' },
  segmentTextActive: { color: '#111827', fontWeight: '600' },
  item: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  typeLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 2 },
  title: { fontSize: 15, fontWeight: '600', color: '#111827', lineHeight: 22 },
  date: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#9ca3af' },
});
