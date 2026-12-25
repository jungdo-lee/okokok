export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { applyCors } from '@/lib/public-api/cors';

interface SearchResult {
  content_id: string;
  content_type_code: string;
  title: string;
  snippet: string;
  category: string | null;
  score: number;
  published_at: string;
}

interface SearchResponse {
  data: SearchResult[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  query: string;
}

function generateSnippet(body: string, query: string, maxLength = 200): string {
  const lowerBody = body.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerBody.indexOf(lowerQuery);

  if (idx === -1) {
    return body.slice(0, maxLength) + (body.length > maxLength ? '...' : '');
  }

  const start = Math.max(0, idx - 60);
  const end = Math.min(body.length, idx + query.length + 140);
  let snippet = (start > 0 ? '...' : '') + body.slice(start, end) + (end < body.length ? '...' : '');

  // Wrap matching text with <mark> tags
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  snippet = snippet.replace(regex, '<mark>$1</mark>');

  return snippet;
}

export async function GET(request: NextRequest) {
  try {
    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();
    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q');
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const sort = searchParams.get('sort') || 'relevance';

    // Validate query
    if (!q || q.trim().length < 2) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Query parameter "q" is required and must be at least 2 characters.' },
        { status: 400 }
      );
    }

    const offset = (page - 1) * limit;
    const typeCodes = type ? type.split(',').map(t => t.trim()) : null;
    const scopes = context.apiKey?.scopes?.length ? context.apiKey.scopes : null;

    // 1) Try full-text search first (exact token match)
    let ftsQuery = supabase
      .from('content_search_index')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .textSearch('search_vector', q, { type: 'websearch', config: 'simple' });
    if (typeCodes) ftsQuery = ftsQuery.in('content_type_code', typeCodes);
    if (scopes) ftsQuery = ftsQuery.in('content_type_code', scopes);
    if (sort === 'date') ftsQuery = ftsQuery.order('published_at', { ascending: false });
    ftsQuery = ftsQuery.range(offset, offset + limit - 1);

    const ftsResult = await ftsQuery;
    if (ftsResult.error) throw ftsResult.error;
    let { data: results, count } = ftsResult;

    // 2) Fallback to ILIKE if full-text returns nothing (handles Korean compound words)
    if (!results || results.length === 0) {
      // Flexible pattern: "정기점검" → "%정%기%점%검%" to match "정기 점검" with spaces
      const flexPattern = `%${q.split('').join('%')}%`;
      let likeQuery = supabase
        .from('content_search_index')
        .select('*', { count: 'exact' })
        .eq('status', 'published')
        .or(`title.ilike.${flexPattern},body.ilike.${flexPattern}`);
      if (typeCodes) likeQuery = likeQuery.in('content_type_code', typeCodes);
      if (scopes) likeQuery = likeQuery.in('content_type_code', scopes);
      if (sort === 'date') likeQuery = likeQuery.order('published_at', { ascending: false });
      likeQuery = likeQuery.range(offset, offset + limit - 1);

      const likeResult = await likeQuery;
      if (likeResult.error) throw likeResult.error;
      results = likeResult.data;
      count = likeResult.count;
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    // Generate snippets
    const searchResults: SearchResult[] = (results || []).map(row => ({
      content_id: row.content_id,
      content_type_code: row.content_type_code,
      title: row.title || '',
      snippet: generateSnippet(row.body || '', q),
      category: row.category,
      score: 1, // Supabase JS doesn't expose ts_rank directly, use placeholder
      published_at: row.published_at || '',
    }));

    const res = NextResponse.json<ApiResponse<SearchResponse>>({
      success: true,
      data: {
        data: searchResults,
        total,
        page,
        limit,
        total_pages: totalPages,
        query: q,
      },
    });

    res.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
    applyCors(res, request, context.apiKey?.allowed_origins || []);

    return res;
  } catch (err) {
    console.error('Public search error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
