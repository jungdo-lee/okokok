import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFAQs } from '../../src/hooks/useContents';
import FAQAccordion from '../../src/components/FAQAccordion';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';

export default function SupportScreen() {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useFAQs();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const faqs = data?.data ?? [];

  const categories = useMemo(() => {
    const cats = [...new Set(faqs.map((f) => f.data.category).filter(Boolean))];
    return cats;
  }, [faqs]);

  const filtered = selectedCategory
    ? faqs.filter((f) => f.data.category === selectedCategory)
    : faqs;

  if (isLoading) return <LoadingView />;
  if (isError) return <ErrorView onRetry={refetch} />;

  return (
    <ScrollView style={styles.container}>
      {/* 카테고리 탭 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        <TouchableOpacity
          style={[styles.tab, !selectedCategory && styles.tabActive]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text
            style={[styles.tabText, !selectedCategory && styles.tabTextActive]}
          >
            전체
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.tab,
              selectedCategory === cat && styles.tabActive,
            ]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text
              style={[
                styles.tabText,
                selectedCategory === cat && styles.tabTextActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* FAQ 목록 */}
      {filtered.length > 0 ? (
        <FAQAccordion items={filtered} />
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>등록된 FAQ가 없습니다.</Text>
        </View>
      )}

      {/* 알림 설정 링크 */}
      <TouchableOpacity
        style={styles.settingsLink}
        onPress={() => router.push('/settings')}
      >
        <Ionicons name="notifications-outline" size={20} color="#6b7280" />
        <Text style={styles.settingsText}>알림 설정</Text>
        <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  tabs: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  tabActive: {
    backgroundColor: '#111827',
  },
  tabText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#fff',
  },
  empty: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  settingsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    gap: 8,
  },
  settingsText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
});
