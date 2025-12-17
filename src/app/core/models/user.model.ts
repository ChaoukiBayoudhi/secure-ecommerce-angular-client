/**
 * User model and related interfaces.
 * 
 * Security considerations:
 * - Never store passwords in frontend
 * - Sanitize user input before sending to backend
 * - Validate data types
 */

export interface User {
  id: number;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login?: string;
  mfa_enabled: boolean;
  roles: Role[];
}

export interface Role {
  id: number;
  name: string;
  description?: string;
}

export interface UserRole {
  id: number;
  user: number;
  role: Role;
  assigned_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  totp_code?: string; // For MFA
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
}

export interface AuthResponse {
  message?: string;
  user: User;
  tokens: {
    access: string; // JWT access token
    refresh: string; // JWT refresh token
  };
  mfa_required?: boolean;
}

export interface TokenRefreshResponse {
  access: string;
}

export interface JwtPayload {
  user_id: number;
  email: string;
  exp: number; // Expiration timestamp
  iat: number; // Issued at timestamp
  token_type: string;
}

