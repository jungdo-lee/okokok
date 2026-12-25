import { RoleName } from './index';

export interface JWTPayload {
  sub: string;
  login_id: string;
  name: string;
  role: RoleName;
  role_id: string;
  iat: number;
  exp: number;
}

export interface AuthUser {
  id: string;
  login_id: string;
  name: string;
  role: RoleName;
  role_id: string;
}

export interface LoginRequest {
  login_id: string;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
