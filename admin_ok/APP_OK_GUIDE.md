# App OK - Admin OK Public API Mobile App Integration Guide

Admin OK CMS의 Public API를 활용하여 모바일 앱을 구축하는 가이드입니다.

---

## 1. API 기본 정보

| 항목 | 값 |
|------|------|
| **Base URL** | `https://your-admin-ok.example.com/api/public/v1` |
| **인증 헤더** | `X-Api-Key` |
| **API Key** | `YOUR_API_KEY` |
| **응답 형식** | JSON |
| **Rate Limit** | 60회/분, 10,000회/일 |

---

## 2. 사용 가능한 컨텐츠 유형

| code | 이름 | 앱 활용 예시 |
|------|------|-------------|
| `notice` | 공지사항 | 앱 공지, 푸시 알림 연동 |
| `faq` | FAQ | 고객센터, 도움말 |
| `banner` | 배너 | 홈 슬라이더, 광고 배너 |
| `event` | 이벤트 | 프로모션, 이벤트 페이지 |
| `terms` | 약관/정책 | 회원가입 약관 동의, 정책 페이지 |
| `popup` | 팝업 | 앱 실행 시 공지 팝업 |

---

## 3. API 엔드포인트 요약

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/content-types` | 컨텐츠 유형 목록 |
| GET | `/contents/{typeCode}` | 컨텐츠 목록 (페이지네이션) |
| GET | `/contents/{typeCode}/{id}` | 컨텐츠 상세 |
| GET | `/contents/{typeCode}/slug/{slug}` | Slug로 조회 |
| GET | `/media/{id}` | 미디어 메타데이터 |
| GET | `/media/{id}/resize?w=&h=&format=&q=` | 이미지 리사이즈 |

### 주요 Query Parameters

```
?page=1&limit=20                     # 페이지네이션
?sort=-created_at                    # 정렬 (- = 내림차순)
?fields=title,content               # 필드 선택
?filter[category]=일반               # 필터링
?filter[title_contains]=안내         # 포함 검색
?filter[is_pinned]=true              # boolean 필터
?locale=en                           # 다국어
```

---

## 4. React Native 구현

### 4.1 API 클라이언트

```typescript
// src/api/adminOk.ts
const BASE_URL = 'https://your-admin-ok.example.com/api/public/v1';
const API_KEY = 'YOUR_API_KEY';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ContentItem {
  id: string;
  data: Record<string, any>;
  status: string;
  created_at: string;
  updated_at: string;
}

class AdminOkAPI {
  private async request<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const res = await fetch(url.toString(), {
      headers: { 'X-Api-Key': API_KEY },
    });

    if (res.status === 429) {
      const retryAfter = res.headers.get('Retry-After');
      throw new Error(`Rate limit exceeded. Retry after ${retryAfter}s`);
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json: ApiResponse<T> = await res.json();
    if (!json.success) throw new Error(json.error || 'API Error');
    return json.data!;
  }

  // 공지사항
  async getNotices(page = 1, limit = 20) {
    return this.request<Paginated<ContentItem>>('/contents/notice', {
      page: String(page), limit: String(limit),
      sort: '-is_pinned,-created_at',
    });
  }

  async getNotice(id: string) {
    return this.request<ContentItem>(`/contents/notice/${id}`);
  }

  // FAQ
  async getFAQs(category?: string) {
    const params: Record<string, string> = { sort: 'sort_order', limit: '100' };
    if (category) params['filter[category]'] = category;
    return this.request<Paginated<ContentItem>>('/contents/faq', params);
  }

  // 배너
  async getBanners(position?: string) {
    const params: Record<string, string> = { sort: 'sort_order', limit: '20' };
    if (position) params['filter[position]'] = position;
    return this.request<Paginated<ContentItem>>('/contents/banner', params);
  }

  // 이벤트
  async getEvents(page = 1) {
    return this.request<Paginated<ContentItem>>('/contents/event', {
      page: String(page), limit: '12', sort: '-start_date',
    });
  }

  // 약관
  async getTerms(type: string) {
    return this.request<Paginated<ContentItem>>('/contents/terms', {
      'filter[terms_type]': type, sort: '-effective_date', limit: '1',
    });
  }

  // 팝업
  async getPopups() {
    return this.request<Paginated<ContentItem>>('/contents/popup', {
      sort: '-created_at', limit: '10',
    });
  }

  // 이미지 리사이즈 URL 생성
  imageUrl(mediaId: string, width: number, format = 'webp') {
    return `${BASE_URL}/media/${mediaId}/resize?w=${width}&format=${format}&q=80`;
  }
}

export const api = new AdminOkAPI();
```

### 4.2 공지사항 목록

```tsx
// src/screens/NoticesScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { api, ContentItem } from '../api/adminOk';

export default function NoticesScreen({ navigation }: any) {
  const [notices, setNotices] = useState<ContentItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (p: number, refresh = false) => {
    try {
      if (refresh) setRefreshing(true); else setLoading(true);
      const res = await api.getNotices(p);
      setNotices(prev => p === 1 ? res.data : [...prev, ...res.data]);
      setTotalPages(res.total_pages);
      setPage(p);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const renderItem = ({ item }: { item: ContentItem }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigation.navigate('NoticeDetail', { id: item.id })}
    >
      <View style={styles.row}>
        {item.data.is_pinned && <Text style={styles.pinBadge}>고정</Text>}
        <Text style={styles.category}>{item.data.category}</Text>
      </View>
      <Text style={styles.title}>{item.data.title}</Text>
      <Text style={styles.date}>
        {new Date(item.created_at).toLocaleDateString('ko-KR')}
      </Text>
    </TouchableOpacity>
  );

  return (
    <FlatList
      data={notices}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshing={refreshing}
      onRefresh={() => load(1, true)}
      onEndReached={() => page < totalPages && load(page + 1)}
      onEndReachedThreshold={0.5}
      ListFooterComponent={loading && page > 1 ? <ActivityIndicator /> : null}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  item: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  pinBadge: { fontSize: 11, color: '#dc2626', backgroundColor: '#fef2f2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  category: { fontSize: 12, color: '#6b7280' },
  title: { fontSize: 16, fontWeight: '600' },
  date: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  separator: { height: 1, backgroundColor: '#f3f4f6' },
});
```

### 4.3 공지사항 상세

```tsx
// src/screens/NoticeDetailScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, useWindowDimensions } from 'react-native';
import RenderHtml from 'react-native-render-html';
import { api, ContentItem } from '../api/adminOk';

export default function NoticeDetailScreen({ route }: any) {
  const { id } = route.params;
  const { width } = useWindowDimensions();
  const [notice, setNotice] = useState<ContentItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getNotice(id).then(setNotice).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!notice) return <Text style={styles.error}>공지를 찾을 수 없습니다.</Text>;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.category}>{notice.data.category}</Text>
      <Text style={styles.title}>{notice.data.title}</Text>
      <Text style={styles.date}>
        {new Date(notice.created_at).toLocaleDateString('ko-KR')}
      </Text>

      <View style={styles.content}>
        <RenderHtml
          contentWidth={width - 32}
          source={{ html: notice.data.content || '' }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  category: { fontSize: 13, color: '#6b7280' },
  title: { fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  date: { fontSize: 13, color: '#9ca3af', marginTop: 8 },
  content: { marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  error: { flex: 1, textAlign: 'center', marginTop: 40, color: '#6b7280' },
});
```

### 4.4 배너 슬라이더

```tsx
// src/components/BannerCarousel.tsx
import React, { useEffect, useState, useRef } from 'react';
import { View, FlatList, Image, Dimensions, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { api, ContentItem } from '../api/adminOk';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function BannerCarousel({ position }: { position?: string }) {
  const [banners, setBanners] = useState<ContentItem[]>([]);
  const [current, setCurrent] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    api.getBanners(position).then(res => setBanners(res.data));
  }, [position]);

  // 자동 슬라이드
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      const next = (current + 1) % banners.length;
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrent(next);
    }, 4000);
    return () => clearInterval(timer);
  }, [current, banners.length]);

  if (banners.length === 0) return null;

  return (
    <View>
      <FlatList
        ref={flatListRef}
        data={banners}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onMomentumScrollEnd={(e) => {
          setCurrent(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH));
        }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => item.data.link_url && Linking.openURL(item.data.link_url)}
          >
            <Image
              source={{ uri: item.data.image_mobile || item.data.image_desktop }}
              style={styles.image}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}
      />
      {/* 인디케이터 */}
      <View style={styles.dots}>
        {banners.map((_, i) => (
          <View key={i} style={[styles.dot, i === current && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.5 },
  dots: { flexDirection: 'row', justifyContent: 'center', marginTop: 8, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#d1d5db' },
  dotActive: { backgroundColor: '#111827', width: 18 },
});
```

### 4.5 FAQ 아코디언

```tsx
// src/screens/FAQScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import RenderHtml from 'react-native-render-html';
import { api, ContentItem } from '../api/adminOk';

export default function FAQScreen() {
  const { width } = useWindowDimensions();
  const [faqs, setFaqs] = useState<ContentItem[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    api.getFAQs().then(res => setFaqs(res.data));
  }, []);

  const categories = [...new Set(faqs.map(f => f.data.category))];
  const filtered = selectedCategory
    ? faqs.filter(f => f.data.category === selectedCategory)
    : faqs;

  return (
    <ScrollView style={styles.container}>
      {/* 카테고리 탭 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, !selectedCategory && styles.tabActive]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.tabText, !selectedCategory && styles.tabTextActive]}>전체</Text>
        </TouchableOpacity>
        {categories.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.tab, selectedCategory === cat && styles.tabActive]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text style={[styles.tabText, selectedCategory === cat && styles.tabTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* FAQ 목록 */}
      {filtered.map(item => (
        <View key={item.id} style={styles.faqItem}>
          <TouchableOpacity
            style={styles.question}
            onPress={() => setExpanded(expanded === item.id ? null : item.id)}
          >
            <Text style={styles.questionMark}>Q</Text>
            <Text style={styles.questionText}>{item.data.question}</Text>
            <Text style={styles.arrow}>{expanded === item.id ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {expanded === item.id && (
            <View style={styles.answer}>
              <RenderHtml contentWidth={width - 64} source={{ html: item.data.answer }} />
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  tabs: { flexDirection: 'row', padding: 16, gap: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f3f4f6' },
  tabActive: { backgroundColor: '#111827' },
  tabText: { fontSize: 14, color: '#6b7280' },
  tabTextActive: { color: '#fff' },
  faqItem: { borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  question: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  questionMark: { fontSize: 16, fontWeight: 'bold', color: '#3b82f6', width: 24 },
  questionText: { flex: 1, fontSize: 15, fontWeight: '500' },
  arrow: { fontSize: 12, color: '#9ca3af' },
  answer: { paddingHorizontal: 16, paddingBottom: 16, paddingLeft: 48 },
});
```

### 4.6 앱 실행 시 팝업

```tsx
// src/components/AppPopup.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Modal, Image, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RenderHtml from 'react-native-render-html';
import { api, ContentItem } from '../api/adminOk';

export default function AppPopup() {
  const [popup, setPopup] = useState<ContentItem | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await api.getPopups();
      if (res.data.length === 0) return;

      const latest = res.data[0];

      // 오늘 하루 안 보기 체크
      if (latest.data.show_today_close) {
        const key = `popup_dismissed_${latest.id}`;
        const dismissed = await AsyncStorage.getItem(key);
        if (dismissed === new Date().toISOString().slice(0, 10)) return;
      }

      setPopup(latest);
      setVisible(true);
    })();
  }, []);

  const dismissToday = async () => {
    if (popup) {
      const key = `popup_dismissed_${popup.id}`;
      await AsyncStorage.setItem(key, new Date().toISOString().slice(0, 10));
    }
    setVisible(false);
  };

  if (!popup) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.modal, { width: popup.data.width || 300, maxHeight: popup.data.height || 500 }]}>
          {popup.data.image && (
            <TouchableOpacity onPress={() => popup.data.link_url && Linking.openURL(popup.data.link_url)}>
              <Image source={{ uri: popup.data.image }} style={styles.image} resizeMode="cover" />
            </TouchableOpacity>
          )}

          {popup.data.content && (
            <View style={styles.content}>
              <RenderHtml contentWidth={280} source={{ html: popup.data.content }} />
            </View>
          )}

          <View style={styles.buttons}>
            {popup.data.show_today_close && (
              <TouchableOpacity onPress={dismissToday} style={styles.todayBtn}>
                <Text style={styles.todayText}>오늘 하루 안 보기</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modal: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden' },
  image: { width: '100%', height: 200 },
  content: { padding: 16 },
  buttons: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  todayBtn: { flex: 1, padding: 14, alignItems: 'center', borderRightWidth: 1, borderRightColor: '#f3f4f6' },
  todayText: { fontSize: 14, color: '#6b7280' },
  closeBtn: { flex: 1, padding: 14, alignItems: 'center' },
  closeText: { fontSize: 14, fontWeight: '600' },
});
```

---

## 5. Flutter 구현

### 5.1 API 클라이언트

```dart
// lib/api/admin_ok.dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class AdminOkAPI {
  static const _baseUrl = 'https://your-admin-ok.example.com/api/public/v1';
  static const _apiKey = 'YOUR_API_KEY';

  Future<Map<String, dynamic>> _get(String path, [Map<String, String>? params]) async {
    final uri = Uri.parse('$_baseUrl$path').replace(queryParameters: params);
    final res = await http.get(uri, headers: {'X-Api-Key': _apiKey});

    if (res.statusCode == 429) {
      throw Exception('Rate limit exceeded');
    }

    final json = jsonDecode(res.body);
    if (json['success'] != true) {
      throw Exception(json['error'] ?? 'API Error');
    }
    return json['data'];
  }

  Future<Map<String, dynamic>> getNotices({int page = 1, int limit = 20}) =>
    _get('/contents/notice', {'page': '$page', 'limit': '$limit', 'sort': '-is_pinned,-created_at'});

  Future<Map<String, dynamic>> getNotice(String id) =>
    _get('/contents/notice/$id');

  Future<Map<String, dynamic>> getFAQs({String? category}) =>
    _get('/contents/faq', {
      'sort': 'sort_order', 'limit': '100',
      if (category != null) 'filter[category]': category,
    });

  Future<Map<String, dynamic>> getBanners({String? position}) =>
    _get('/contents/banner', {
      'sort': 'sort_order', 'limit': '20',
      if (position != null) 'filter[position]': position,
    });

  Future<Map<String, dynamic>> getEvents({int page = 1}) =>
    _get('/contents/event', {'page': '$page', 'limit': '12', 'sort': '-start_date'});

  Future<Map<String, dynamic>> getTerms(String type) =>
    _get('/contents/terms', {'filter[terms_type]': type, 'sort': '-effective_date', 'limit': '1'});

  Future<Map<String, dynamic>> getPopups() =>
    _get('/contents/popup', {'sort': '-created_at', 'limit': '10'});

  String imageUrl(String mediaId, {int width = 400, String format = 'webp'}) =>
    '$_baseUrl/media/$mediaId/resize?w=$width&format=$format&q=80';
}

final api = AdminOkAPI();
```

### 5.2 공지사항 화면

```dart
// lib/screens/notices_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_html/flutter_html.dart';
import '../api/admin_ok.dart';

class NoticesScreen extends StatefulWidget {
  @override
  _NoticesScreenState createState() => _NoticesScreenState();
}

class _NoticesScreenState extends State<NoticesScreen> {
  List<dynamic> notices = [];
  int page = 1;
  int totalPages = 1;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool refresh = false}) async {
    if (refresh) setState(() { page = 1; });
    final res = await api.getNotices(page: refresh ? 1 : page);
    setState(() {
      notices = refresh ? res['data'] : [...notices, ...res['data']];
      totalPages = res['total_pages'];
      loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('공지사항')),
      body: RefreshIndicator(
        onRefresh: () => _load(refresh: true),
        child: ListView.separated(
          itemCount: notices.length,
          separatorBuilder: (_, __) => Divider(height: 1),
          itemBuilder: (context, index) {
            final item = notices[index];
            final data = item['data'];
            return ListTile(
              title: Row(
                children: [
                  if (data['is_pinned'] == true)
                    Container(
                      margin: EdgeInsets.only(right: 8),
                      padding: EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: Colors.red.shade50,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text('고정', style: TextStyle(fontSize: 11, color: Colors.red)),
                    ),
                  Expanded(child: Text(data['title'], maxLines: 1, overflow: TextOverflow.ellipsis)),
                ],
              ),
              subtitle: Text(
                '${data['category']} · ${item['created_at'].toString().substring(0, 10)}',
                style: TextStyle(fontSize: 12),
              ),
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => NoticeDetailScreen(id: item['id'])),
              ),
            );
          },
        ),
      ),
    );
  }
}

class NoticeDetailScreen extends StatefulWidget {
  final String id;
  NoticeDetailScreen({required this.id});

  @override
  _NoticeDetailScreenState createState() => _NoticeDetailScreenState();
}

class _NoticeDetailScreenState extends State<NoticeDetailScreen> {
  Map<String, dynamic>? notice;

  @override
  void initState() {
    super.initState();
    api.getNotice(widget.id).then((data) => setState(() => notice = data));
  }

  @override
  Widget build(BuildContext context) {
    if (notice == null) return Scaffold(body: Center(child: CircularProgressIndicator()));
    final data = notice!['data'];

    return Scaffold(
      appBar: AppBar(title: Text('공지사항')),
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(data['category'], style: TextStyle(color: Colors.grey, fontSize: 13)),
            SizedBox(height: 4),
            Text(data['title'], style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            SizedBox(height: 8),
            Text(notice!['created_at'].toString().substring(0, 10), style: TextStyle(color: Colors.grey)),
            Divider(height: 32),
            Html(data: data['content'] ?? ''),
          ],
        ),
      ),
    );
  }
}
```

---

## 6. Swift (iOS) 구현

### 6.1 API 클라이언트

```swift
// AdminOkAPI.swift
import Foundation

struct ContentItem: Codable {
    let id: String
    let data: [String: AnyCodable]
    let status: String
    let created_at: String
    let updated_at: String
}

struct PaginatedResponse: Codable {
    let data: [ContentItem]
    let total: Int
    let page: Int
    let limit: Int
    let total_pages: Int
}

struct ApiResponse<T: Codable>: Codable {
    let success: Bool
    let data: T?
    let error: String?
}

class AdminOkAPI {
    static let shared = AdminOkAPI()
    private let baseURL = "https://your-admin-ok.example.com/api/public/v1"
    private let apiKey = "YOUR_API_KEY"

    func getNotices(page: Int = 1, limit: Int = 20) async throws -> PaginatedResponse {
        return try await request("/contents/notice?page=\(page)&limit=\(limit)&sort=-is_pinned,-created_at")
    }

    func getNotice(id: String) async throws -> ContentItem {
        return try await request("/contents/notice/\(id)")
    }

    func getFAQs(category: String? = nil) async throws -> PaginatedResponse {
        var path = "/contents/faq?sort=sort_order&limit=100"
        if let cat = category { path += "&filter[category]=\(cat)" }
        return try await request(path)
    }

    func getBanners(position: String? = nil) async throws -> PaginatedResponse {
        var path = "/contents/banner?sort=sort_order&limit=20"
        if let pos = position { path += "&filter[position]=\(pos.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? pos)" }
        return try await request(path)
    }

    private func request<T: Codable>(_ path: String) async throws -> T {
        let url = URL(string: "\(baseURL)\(path)")!
        var req = URLRequest(url: url)
        req.setValue(apiKey, forHTTPHeaderField: "X-Api-Key")

        let (data, response) = try await URLSession.shared.data(for: req)
        let httpRes = response as! HTTPURLResponse

        if httpRes.statusCode == 429 {
            throw NSError(domain: "RateLimit", code: 429)
        }

        let apiRes = try JSONDecoder().decode(ApiResponse<T>.self, from: data)
        guard apiRes.success, let result = apiRes.data else {
            throw NSError(domain: "API", code: 0, userInfo: [NSLocalizedDescriptionKey: apiRes.error ?? "Unknown"])
        }
        return result
    }
}
```

---

## 7. Kotlin (Android) 구현

### 7.1 API 클라이언트

```kotlin
// AdminOkAPI.kt
import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.request.*
import kotlinx.serialization.*

@Serializable
data class ContentItem(
    val id: String,
    val data: Map<String, kotlinx.serialization.json.JsonElement>,
    val status: String,
    val created_at: String,
    val updated_at: String
)

@Serializable
data class PaginatedData(
    val data: List<ContentItem>,
    val total: Int,
    val page: Int,
    val limit: Int,
    val total_pages: Int
)

object AdminOkAPI {
    private const val BASE_URL = "https://your-admin-ok.example.com/api/public/v1"
    private const val API_KEY = "YOUR_API_KEY"

    private val client = HttpClient { /* configure serialization */ }

    suspend fun getNotices(page: Int = 1, limit: Int = 20): PaginatedData {
        return request("/contents/notice?page=$page&limit=$limit&sort=-is_pinned,-created_at")
    }

    suspend fun getNotice(id: String): ContentItem {
        return request("/contents/notice/$id")
    }

    suspend fun getFAQs(category: String? = null): PaginatedData {
        var path = "/contents/faq?sort=sort_order&limit=100"
        category?.let { path += "&filter[category]=$it" }
        return request(path)
    }

    suspend fun getBanners(position: String? = null): PaginatedData {
        var path = "/contents/banner?sort=sort_order&limit=20"
        position?.let { path += "&filter[position]=$it" }
        return request(path)
    }

    private suspend inline fun <reified T> request(path: String): T {
        val response = client.get("$BASE_URL$path") {
            header("X-Api-Key", API_KEY)
        }
        return response.body()
    }
}
```

---

## 8. 앱 화면 구성 추천

```
App OK/
├── 홈 (Home)
│   ├── 배너 슬라이더 (banner - 메인 상단)
│   ├── 공지사항 최신 3건 (notice - is_pinned 우선)
│   └── 진행중 이벤트 (event)
│
├── 공지사항 (Notices)
│   ├── 목록 (무한 스크롤)
│   └── 상세 (HTML 렌더링)
│
├── 이벤트 (Events)
│   ├── 그리드 목록
│   └── 외부 링크 연결
│
├── 고객센터 (Support)
│   └── FAQ 아코디언 (카테고리 탭)
│
├── 약관 (Terms)
│   ├── 이용약관
│   ├── 개인정보처리방침
│   └── 마케팅 수신 동의
│
└── 앱 실행 시
    └── 팝업 (오늘 하루 안 보기)
```

---

## 9. 주의사항

| 항목 | 권장 사항 |
|------|-----------|
| **API Key 보관** | 앱 빌드에 하드코딩 금지. 환경변수 또는 서버 프록시 사용 |
| **HTML 렌더링** | `react-native-render-html` (RN) / `flutter_html` (Flutter) / `WKWebView` (iOS) |
| **이미지 최적화** | `/media/{id}/resize?w=400&format=webp` 활용하여 모바일 대역폭 절약 |
| **캐싱** | 목록 60초, 상세 300초 캐시 권장. ETag 활용 시 트래픽 추가 절약 |
| **Rate Limit** | 429 응답 시 `Retry-After` 헤더 확인. 지수 백오프 재시도 |
| **오프라인** | 주요 데이터 로컬 캐시 저장 (AsyncStorage / SharedPreferences) |
| **다국어** | `?locale=en` 파라미터로 다국어 컨텐츠 조회 가능 |
| **페이지네이션** | 무한 스크롤 시 `page` + `total_pages` 체크로 중복 요청 방지 |

---

## 10. cURL 테스트

```bash
# 공지사항 (고정글 우선)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/notice?sort=-is_pinned,-created_at&limit=5"

# FAQ (카테고리별)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/faq?filter[category]=회원&sort=sort_order"

# 배너
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/banner?sort=sort_order"

# 이벤트
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/event?sort=-start_date"

# 약관 (이용약관 최신)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/terms?filter[terms_type]=이용약관&sort=-effective_date&limit=1"

# 팝업
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/popup?sort=-created_at"
```
