import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { Stack } from 'expo-router';
import { useNotificationPreferences, useUpdatePreferences } from '../src/hooks/useNotificationPreferences';
import { useSubscriber } from '../src/hooks/useSubscriber';
import { registerForPushNotifications } from '../src/lib/notifications';
import { api } from '../src/api/adminOk';
import LoadingView from '../src/components/LoadingView';

const TYPE_LABELS: Record<string, string> = {
  notice: '공지사항',
  event: '이벤트',
  faq: 'FAQ',
  banner: '배너',
  terms: '약관',
  popup: '팝업',
  splash_image: '스플래시',
};

export default function SettingsScreen() {
  const { ensureSubscriber } = useSubscriber();
  const { data, isLoading } = useNotificationPreferences();
  const updateMutation = useUpdatePreferences();
  const [masterEnabled, setMasterEnabled] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (data?.success && data.data?.preferences) {
      const prefMap: Record<string, boolean> = {};
      let anyEnabled = false;
      for (const p of data.data.preferences) {
        prefMap[p.content_type_code] = p.push_enabled;
        if (p.push_enabled) anyEnabled = true;
      }
      setPrefs(prefMap);
      setMasterEnabled(anyEnabled);
    }
  }, [data]);

  const handleMasterToggle = async (value: boolean) => {
    setMasterEnabled(value);
    if (value) {
      try {
        await ensureSubscriber();
        const token = await registerForPushNotifications();
        if (!token) {
          Alert.alert('알림 권한', '알림 권한이 거부되었습니다. 설정에서 알림을 허용해주세요.');
          setMasterEnabled(false);
        }
      } catch {
        Alert.alert('오류', '알림 설정에 실패했습니다.');
        setMasterEnabled(false);
      }
    } else {
      try {
        const { getDevicePushTokenAsync } = await import('expo-notifications');
        const { data: token } = await getDevicePushTokenAsync();
        await api.deactivateToken(String(token));
      } catch {
        // Token deactivation is best-effort
      }
    }
  };

  const handleToggle = (code: string, enabled: boolean) => {
    setPrefs((prev) => ({ ...prev, [code]: enabled }));
    updateMutation.mutate([{ content_type_code: code, push_enabled: enabled }]);
  };

  if (isLoading) return <LoadingView />;

  return (
    <>
      <Stack.Screen options={{ title: '알림 설정' }} />
      <ScrollView style={styles.container}>
        {/* Master toggle */}
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>알림 받기</Text>
            <Text style={styles.description}>푸시 알림을 받습니다</Text>
          </View>
          <Switch value={masterEnabled} onValueChange={handleMasterToggle} />
        </View>

        <View style={styles.divider} />

        {/* Per-type toggles */}
        {Object.entries(prefs).map(([code, enabled]) => (
          <View key={code} style={styles.row}>
            <Text style={styles.label}>{TYPE_LABELS[code] || code}</Text>
            <Switch
              value={enabled && masterEnabled}
              onValueChange={(v) => handleToggle(code, v)}
              disabled={!masterEnabled}
            />
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  label: { fontSize: 15, fontWeight: '600', color: '#111827' },
  description: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  divider: { height: 8, backgroundColor: '#f9fafb' },
});
