export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { dispatchPushNotification } from '@/lib/notification/push-dispatcher';

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { content_id, title, body: notifBody, content_type_code } = body;

    if (!title || !content_type_code) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'title and content_type_code are required' },
        { status: 400 }
      );
    }

    const result = await dispatchPushNotification({
      content_id,
      content_type_code,
      title,
      body: notifBody,
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        target_count: result.target_count,
        queued: result.sent,
        failed: result.failed,
        skipped: result.skipped,
      },
    });
  } catch (err) {
    console.error('Notification dispatch error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
