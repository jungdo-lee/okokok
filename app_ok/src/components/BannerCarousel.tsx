import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  FlatList,
  Dimensions,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Text,
} from 'react-native';
import { Image } from 'expo-image';
import { useBanners } from '../hooks/useContents';
import { ContentItem } from '../types/content';
import Skeleton from './Skeleton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_HEIGHT = SCREEN_WIDTH * 0.48;

export default function BannerCarousel() {
  const { data, isLoading } = useBanners();
  const banners = data?.data ?? [];
  const [current, setCurrent] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  // 자동 슬라이드 (4초)
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      const next = (current + 1) % banners.length;
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrent(next);
    }, 4000);
    return () => clearInterval(timer);
  }, [current, banners.length]);

  const onMomentumScrollEnd = useCallback(
    (e: any) => {
      const index = Math.round(
        e.nativeEvent.contentOffset.x / SCREEN_WIDTH,
      );
      setCurrent(index);
    },
    [],
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Skeleton width={SCREEN_WIDTH} height={BANNER_HEIGHT} />
      </View>
    );
  }

  if (banners.length === 0) return null;

  const renderItem = ({ item }: { item: ContentItem }) => (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => item.data.link_url && Linking.openURL(item.data.link_url)}
    >
      <Image
        source={{ uri: item.data.image_mobile || item.data.image_desktop }}
        style={styles.image}
        contentFit="cover"
        transition={300}
        placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={banners}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />
      {banners.length > 1 && (
        <View style={styles.indicator}>
          <Text style={styles.indicatorText}>
            {current + 1} / {banners.length}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  image: {
    width: SCREEN_WIDTH,
    height: BANNER_HEIGHT,
  },
  indicator: {
    position: 'absolute',
    bottom: 12,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  indicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
