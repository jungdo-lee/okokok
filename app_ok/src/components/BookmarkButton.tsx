import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useToggleBookmark, useContentStates } from '../hooks/useContentState';

interface BookmarkButtonProps {
  contentId: string;
  contentTypeCode: string;
}

export default function BookmarkButton({ contentId, contentTypeCode }: BookmarkButtonProps) {
  const { data: states } = useContentStates([contentId]);
  const toggleMutation = useToggleBookmark();

  const isBookmarked = states?.states?.[contentId]?.is_bookmarked ?? false;

  const handlePress = () => {
    toggleMutation.mutate({
      contentId,
      contentTypeCode,
      add: !isBookmarked,
    });
  };

  return (
    <TouchableOpacity onPress={handlePress} style={styles.button} disabled={toggleMutation.isPending}>
      <Ionicons
        name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
        size={22}
        color={isBookmarked ? '#111827' : '#9ca3af'}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 8,
  },
});
