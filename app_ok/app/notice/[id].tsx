import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useNoticeDetail } from '../../src/hooks/useContents';
import { useRecordView, useMarkAsRead } from '../../src/hooks/useContentState';
import HtmlContent from '../../src/components/HtmlContent';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import BookmarkButton from '../../src/components/BookmarkButton';

export default function NoticeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: notice, isLoading, isError, refetch } = useNoticeDetail(id!);
  const recordViewMutation = useRecordView();
  const markAsReadMutation = useMarkAsRead();

  useEffect(() => {
    if (notice?.id) {
      recordViewMutation.mutate({ contentId: notice.id, contentTypeCode: 'notice' });
      markAsReadMutation.mutate({ contentId: notice.id, contentTypeCode: 'notice' });
    }
  }, [notice?.id]);

  if (isLoading) return <LoadingView />;
  if (isError || !notice) return <ErrorView onRetry={refetch} />;

  return (
    <ScrollView style={styles.container}>
      {notice.data.category && (
        <Text style={styles.category}>{notice.data.category}</Text>
      )}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{notice.data.title}</Text>
        <BookmarkButton contentId={notice.id} contentTypeCode="notice" />
      </View>
      <Text style={styles.date}>
        {new Date(notice.created_at).toLocaleDateString('ko-KR')}
      </Text>

      <View style={styles.divider} />

      <View style={styles.content}>
        <HtmlContent html={notice.data.content || ''} paddingHorizontal={16} />
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  category: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
    lineHeight: 30,
  },
  date: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 20,
  },
  content: {
    minHeight: 200,
  },
});
