export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { applyCors } from '@/lib/public-api/cors';

export async function GET(request: NextRequest) {
  try {
    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();

    const { data: contentTypes, error } = await supabase
      .from('content_type')
      .select('code, name, description, field_schema')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;

    // Filter by scopes if API key has scopes
    let filtered = contentTypes || [];
    if (context.apiKey && context.apiKey.scopes.length > 0) {
      filtered = filtered.filter(ct => context.apiKey!.scopes.includes(ct.code));
    }

    const res = NextResponse.json<ApiResponse>({ success: true, data: filtered });
    res.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    applyCors(res, request, context.apiKey?.allowed_origins || []);

    return res;
  } catch (err) {
    console.error('Public content types error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
