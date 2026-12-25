import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import BannerCarousel from '../../src/components/BannerCarousel';
import AppPopup from '../../src/components/AppPopup';
import Skeleton from '../../src/components/Skeleton';
import { useNotices, useEvents } from '../../src/hooks/useContents';
import { ContentItem } from '../../src/types/content';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

function HomeSkeleton() {
  return (
    <View style={styles.container}>
      <Skeleton width={SCREEN_WIDTH} height={SCREEN_WIDTH * 0.48} />
      <View style={styles.section}>
        <Skeleton width={80} height={20} borderRadius={4} />
        <View style={{ marginTop: 16, gap: 14 }}>
          <Skeleton width="100%" height={16} borderRadius={4} />
          <Skeleton width="85%" height={16} borderRadius={4} />
          <Skeleton width="70%" height={16} borderRadius={4} />
        </View>
      </View>
      <View style={styles.section}>
        <Skeleton width={100} height={20} borderRadius={4} />
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 16 }}>
          <Skeleton width={CARD_WIDTH} height={CARD_WIDTH * 0.9} borderRadius={10} />
          <Skeleton width={CARD_WIDTH} height={CARD_WIDTH * 0.9} borderRadius={10} />
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { data: noticesData, isLoading: noticesLoading } = useNotices();
  const { data: eventsData, isLoading: eventsLoading } = useEvents();

  const isInitialLoading = noticesLoading && eventsLoading;

  // 최신 공지 3건 (is_pinned 우선)
  const notices = noticesData?.pages?.[0]?.data?.slice(0, 3) ?? [];
  const events = eventsData?.data ?? [];

  if (isInitialLoading) {
    return <HomeSkeleton />;
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 배너 슬라이더 */}
        <BannerCarousel />

        {/* 공지사항 섹션 */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>공지사항</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/notices')}>
              <Text style={styles.moreText}>더보기</Text>
            </TouchableOpacity>
          </View>
          {notices.map((item: ContentItem) => (
            <TouchableOpacity
              key={item.id}
              style={styles.noticeItem}
              onPress={() => router.push(`/notice/${item.id}`)}
            >
              <View style={styles.noticeRow}>
                {item.data.is_pinned && (
                  <View style={styles.pinBadge}>
                    <Text style={styles.pinText}>고정</Text>
                  </View>
                )}
                <Text style={styles.noticeTitle} numberOfLines={1}>
                  {item.data.title}
                </Text>
              </View>
              <Text style={styles.noticeDate}>
                {new Date(item.created_at).toLocaleDateString('ko-KR')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 이벤트 섹션 */}
        {events.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>진행중 이벤트</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/events')}>
                <Text style={styles.moreText}>더보기</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.eventGrid}>
              {events.slice(0, 4).map((item: ContentItem) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.eventCard}
                  onPress={() =>
                    item.data.link_url && Linking.openURL(item.data.link_url)
                  }
                >
                  {item.data.thumbnail && (
                    <Image
                      source={{ uri: item.data.thumbnail }}
                      style={styles.eventImage}
                      contentFit="cover"
                      transition={200}
                    />
                  )}
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventTitle} numberOfLines={2}>
                      {item.data.title}
                    </Text>
                    {item.data.end_date && (
                      <Text style={styles.eventDate}>
                        ~{' '}
                        {new Date(item.data.end_date).toLocaleDateString(
                          'ko-KR',
                        )}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* 하단 링크 */}
        <TouchableOpacity
          style={styles.termsLink}
          onPress={() => router.push('/terms')}
        >
          <Text style={styles.termsLinkText}>약관 및 정책</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* 팝업 오버레이 */}
      <AppPopup />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  moreText: {
    fontSize: 14,
    color: '#6b7280',
  },
  noticeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
    gap: 8,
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
  noticeTitle: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
  },
  noticeDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
  eventGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  eventCard: {
    width: CARD_WIDTH,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    overflow: 'hidden',
  },
  eventImage: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 0.65,
  },
  eventInfo: {
    padding: 10,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  eventDate: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  termsLink: {
    marginTop: 32,
    alignItems: 'center',
    paddingVertical: 12,
  },
  termsLinkText: {
    fontSize: 13,
    color: '#9ca3af',
    textDecorationLine: 'underline',
  },
});
