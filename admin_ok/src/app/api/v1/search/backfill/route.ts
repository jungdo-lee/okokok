export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { backfillSearchIndex } from '@/lib/search/indexer';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

export async function POST() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const result = await backfillSearchIndex();

    return NextResponse.json<ApiResponse>({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error('Backfill error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
