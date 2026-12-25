export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { applyCors } from '@/lib/public-api/cors';

interface Suggestion {
  title: string;
  content_type_code: string;
  content_id: string;
}

interface SuggestResponse {
  suggestions: Suggestion[];
}

export async function GET(request: NextRequest) {
  try {
    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();
    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q');
    const limit = Math.min(parseInt(searchParams.get('limit') || '5', 10), 10);

    // Validate query
    if (!q || q.trim().length < 2) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Query parameter "q" is required and must be at least 2 characters.' },
        { status: 400 }
      );
    }

    // Build query
    let query = supabase
      .from('content_search_index')
      .select('content_id, content_type_code, title')
      .eq('status', 'published')
      .ilike('title', `%${q}%`)
      .limit(limit);

    // Apply scopes if API key has scopes
    if (context.apiKey?.scopes && context.apiKey.scopes.length > 0) {
      query = query.in('content_type_code', context.apiKey.scopes);
    }

    const { data: results, error } = await query;

    if (error) throw error;

    const suggestions: Suggestion[] = (results || []).map(row => ({
      title: row.title || '',
      content_type_code: row.content_type_code,
      content_id: row.content_id,
    }));

    const res = NextResponse.json<ApiResponse<SuggestResponse>>({
      success: true,
      data: {
        suggestions,
      },
    });

    res.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
    applyCors(res, request, context.apiKey?.allowed_origins || []);

    return res;
  } catch (err) {
    console.error('Public search suggest error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
