import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Linking,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { usePopups } from '../hooks/useContents';
import { useAppStore } from '../store/appStore';
import { ContentItem } from '../types/content';
import HtmlContent from './HtmlContent';

export default function AppPopup() {
  const { width } = useWindowDimensions();
  const { data } = usePopups();
  const { isPopupDismissedToday, dismissPopupToday, loadDismissedPopups } =
    useAppStore();
  const [visible, setVisible] = useState(false);
  const [activePopup, setActivePopup] = useState<ContentItem | null>(null);

  useEffect(() => {
    loadDismissedPopups();
  }, []);

  useEffect(() => {
    if (!data?.data?.length) return;

    const popups = data.data;
    // 오늘 안 보기 처리된 팝업 제외
    const available = popups.find((p) => !isPopupDismissedToday(p.id));
    if (available) {
      setActivePopup(available);
      setVisible(true);
    }
  }, [data]);

  const handleDismissToday = async () => {
    if (activePopup) {
      await dismissPopupToday(activePopup.id);
    }
    setVisible(false);
  };

  if (!activePopup) return null;

  const popupWidth = Math.min(activePopup.data.width || 300, width - 40);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.modal, { width: popupWidth }]}>
          {activePopup.data.image && (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() =>
                activePopup.data.link_url &&
                Linking.openURL(activePopup.data.link_url)
              }
            >
              <Image
                source={{ uri: activePopup.data.image }}
                style={[styles.image, { width: popupWidth }]}
                contentFit="cover"
              />
            </TouchableOpacity>
          )}

          {activePopup.data.content && (
            <View style={styles.content}>
              <HtmlContent
                html={activePopup.data.content}
                paddingHorizontal={16}
              />
            </View>
          )}

          <View style={styles.buttons}>
            {activePopup.data.show_today_close && (
              <TouchableOpacity
                onPress={handleDismissToday}
                style={styles.todayBtn}
              >
                <Text style={styles.todayText}>오늘 하루 안 보기</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setVisible(false)}
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    maxHeight: '80%',
  },
  image: {
    height: 200,
  },
  content: {
    padding: 16,
  },
  buttons: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  todayBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#f3f4f6',
  },
  todayText: {
    fontSize: 14,
    color: '#6b7280',
  },
  closeBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
  },
  closeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});
