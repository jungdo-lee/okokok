export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { generateApiKey } from '@/lib/api-key';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const search = searchParams.get('search') || '';
    const keyType = searchParams.get('key_type');
    const isActive = searchParams.get('is_active');
    const offset = (page - 1) * limit;

    const supabase = createAdminSupabaseClient();

    let query = supabase
      .from('api_key')
      .select('*, creator:admin!api_key_created_by_fkey(name)', { count: 'exact' });

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }
    if (keyType) query = query.eq('key_type', keyType);
    if (isActive === 'true') query = query.eq('is_active', true);
    if (isActive === 'false') query = query.eq('is_active', false);

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: data || [],
        total: count || 0,
        page,
        limit,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (err) {
    console.error('API keys list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, key_type, scopes, allowed_origins, rate_limit_per_minute, rate_limit_per_day, expires_at } = body;

    if (!name?.trim()) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key 이름을 입력해주세요.' }, { status: 400 });
    }
    if (!['LIVE', 'TEST'].includes(key_type)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '유효하지 않은 키 유형입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check name uniqueness
    const { data: existing } = await supabase
      .from('api_key')
      .select('id')
      .eq('name', name.trim())
      .single();

    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 이름입니다.' }, { status: 400 });
    }

    // Generate key
    const { fullKey, prefix, hash } = generateApiKey(key_type);

    const { data: created, error } = await supabase
      .from('api_key')
      .insert({
        name: name.trim(),
        description: description || null,
        key_prefix: prefix,
        key_hash: hash,
        key_type,
        scopes: scopes || [],
        allowed_origins: allowed_origins || [],
        rate_limit_per_minute: rate_limit_per_minute || 60,
        rate_limit_per_day: rate_limit_per_day || 10000,
        expires_at: expires_at || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_API_KEY,
      target_type: 'api_key',
      target_id: created.id,
      target_label: name.trim(),
    }).catch(console.error);

    // Return the full key only once
    return NextResponse.json<ApiResponse>({
      success: true,
      data: { ...created, full_key: fullKey },
    }, { status: 201 });
  } catch (err) {
    console.error('API key create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
