import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { ContentItem } from '../types/content';
import HtmlContent from './HtmlContent';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  items: ContentItem[];
}

export default function FAQAccordion({ items }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <View>
      {items.map((item) => (
        <View key={item.id} style={styles.item}>
          <TouchableOpacity
            style={styles.question}
            onPress={() => toggle(item.id)}
            activeOpacity={0.7}
          >
            <View style={styles.qBadge}>
              <Text style={styles.qText}>Q</Text>
            </View>
            <Text style={styles.questionText} numberOfLines={2}>
              {item.data.question}
            </Text>
            <Text style={styles.arrow}>
              {expandedId === item.id ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>

          {expandedId === item.id && (
            <View style={styles.answer}>
              <View style={styles.aBadge}>
                <Text style={styles.aText}>A</Text>
              </View>
              <View style={styles.answerContent}>
                <HtmlContent
                  html={item.data.answer}
                  paddingHorizontal={64}
                />
              </View>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 10,
  },
  qBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  arrow: {
    fontSize: 12,
    color: '#9ca3af',
  },
  answer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  aBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fef3c7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#d97706',
  },
  answerContent: {
    flex: 1,
  },
});
