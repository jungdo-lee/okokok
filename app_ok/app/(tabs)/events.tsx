import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { useEvents } from '../../src/hooks/useContents';
import { ContentItem } from '../../src/types/content';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function EventsScreen() {
  const { data, isLoading, isError, refetch } = useEvents();
  const events = data?.data ?? [];

  const renderItem = ({ item }: { item: ContentItem }) => {
    const isOngoing =
      item.data.end_date && new Date(item.data.end_date) >= new Date();

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          item.data.link_url && Linking.openURL(item.data.link_url)
        }
        activeOpacity={0.8}
      >
        {item.data.thumbnail ? (
          <Image
            source={{ uri: item.data.thumbnail }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.placeholderText}>EVENT</Text>
          </View>
        )}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {item.data.title}
          </Text>
          <View style={styles.meta}>
            {isOngoing && (
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>진행중</Text>
              </View>
            )}
            {item.data.end_date && (
              <Text style={styles.dateText}>
                ~ {new Date(item.data.end_date).toLocaleDateString('ko-KR')}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) return <LoadingView />;
  if (isError) return <ErrorView onRetry={refetch} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      numColumns={2}
      columnWrapperStyle={styles.row}
      refreshing={false}
      onRefresh={refetch}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyText}>진행중인 이벤트가 없습니다.</Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  list: {
    padding: 16,
  },
  row: {
    gap: 16,
    marginBottom: 16,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    overflow: 'hidden',
  },
  image: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 0.65,
  },
  imagePlaceholder: {
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9ca3af',
  },
  info: {
    padding: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 20,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    color: '#16a34a',
    fontWeight: '600',
  },
  dateText: {
    fontSize: 12,
    color: '#6b7280',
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
