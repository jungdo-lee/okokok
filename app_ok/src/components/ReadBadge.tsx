import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function ReadBadge({ isRead }: { isRead: boolean }) {
  if (isRead) return null;
  return <View style={styles.dot} />;
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
  },
});
