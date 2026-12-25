import React from 'react';
import { useWindowDimensions } from 'react-native';
import RenderHtml from 'react-native-render-html';

interface Props {
  html: string;
  paddingHorizontal?: number;
}

export default function HtmlContent({ html, paddingHorizontal = 0 }: Props) {
  const { width } = useWindowDimensions();

  if (!html) return null;

  return (
    <RenderHtml
      contentWidth={width - paddingHorizontal * 2}
      source={{ html }}
      tagsStyles={{
        body: { fontSize: 15, lineHeight: 24, color: '#1f2937' },
        a: { color: '#3b82f6' },
        img: { maxWidth: width - paddingHorizontal * 2 },
      }}
    />
  );
}
