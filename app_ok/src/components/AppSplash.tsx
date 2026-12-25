import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  Linking,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSplash } from '../hooks/useContents';
import { ContentItem } from '../types/content';

export default function AppSplash() {
  const { data } = useSplash();
  const [visible, setVisible] = useState(true);
  const [splash, setSplash] = useState<ContentItem | null>(null);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!data?.data?.length) {
      setVisible(false);
      return;
    }

    // 플랫폼 필터링
    const platformName = Platform.OS === 'ios' ? 'iOS' : 'Android';
    const matched = data.data.find(
      (s) => s.data.platform === '전체' || s.data.platform === platformName,
    );

    if (!matched) {
      setVisible(false);
      return;
    }

    setSplash(matched);

    const duration = (matched.data.display_duration ?? 2) * 1000;
    const timer = setTimeout(() => fadeOut(), duration);
    return () => clearTimeout(timer);
  }, [data]);

  function fadeOut() {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start(() => setVisible(false));
  }

  function handleSkip() {
    fadeOut();
  }

  function handlePress() {
    if (splash?.data.link_url) {
      Linking.openURL(splash.data.link_url);
    }
  }

  if (!visible || !splash) return null;

  const isSkippable = splash.data.is_skippable !== false;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <TouchableOpacity
        style={styles.imageWrap}
        activeOpacity={splash.data.link_url ? 0.9 : 1}
        onPress={handlePress}
      >
        <Image
          source={{ uri: splash.data.image }}
          style={styles.image}
          contentFit="cover"
        />
      </TouchableOpacity>

      {isSkippable && (
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipText}>건너뛰기</Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageWrap: {
    flex: 1,
    width: '100%',
  },
  image: {
    flex: 1,
    width: '100%',
  },
  skipBtn: {
    position: 'absolute',
    top: 60,
    right: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
  },
  skipText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
});
