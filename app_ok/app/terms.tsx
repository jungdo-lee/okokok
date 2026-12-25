import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTerms } from '../src/hooks/useContents';
import HtmlContent from '../src/components/HtmlContent';
import LoadingView from '../src/components/LoadingView';

const TERMS_TABS = [
  { key: '이용약관', label: '이용약관' },
  { key: '개인정보처리방침', label: '개인정보처리방침' },
  { key: '마케팅수신동의', label: '마케팅 동의' },
];

export default function TermsScreen() {
  const [activeTab, setActiveTab] = useState(TERMS_TABS[0].key);
  const { data, isLoading } = useTerms(activeTab);

  const termsItem = data?.data?.[0];

  return (
    <View style={styles.container}>
      {/* 탭 헤더 */}
      <View style={styles.tabHeader}>
        {TERMS_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 콘텐츠 */}
      {isLoading ? (
        <LoadingView />
      ) : (
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
        >
          {termsItem ? (
            <>
              <Text style={styles.title}>{termsItem.data.title}</Text>
              {termsItem.data.version && (
                <Text style={styles.version}>
                  버전 {termsItem.data.version}
                  {termsItem.data.effective_date &&
                    ` | 시행일: ${new Date(termsItem.data.effective_date).toLocaleDateString('ko-KR')}`}
                </Text>
              )}
              <View style={styles.divider} />
              <HtmlContent
                html={termsItem.data.content || ''}
                paddingHorizontal={16}
              />
            </>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                해당 약관 정보가 없습니다.
              </Text>
            </View>
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  tabHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#3b82f6',
  },
  tabText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  version: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 16,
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
