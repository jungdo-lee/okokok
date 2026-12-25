import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/auth';

/**
 * Custom API error class with status code and optional error code
 */
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Global error handler for API routes
 * Converts various error types to standardized API responses
 */
export function handleApiError(error: unknown): NextResponse<ApiResponse> {
  if (error instanceof ApiError) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: error.message },
      { status: error.statusCode }
    );
  }

  console.error('Unexpected API error:', error);
  return NextResponse.json<ApiResponse>(
    { success: false, error: '서버 오류가 발생했습니다.' },
    { status: 500 }
  );
}
