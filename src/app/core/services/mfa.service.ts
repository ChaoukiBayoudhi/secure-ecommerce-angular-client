/**
 * MFA/TOTP Service
 * 
 * Handles Multi-Factor Authentication using TOTP (Time-based One-Time Password).
 * 
 * Security features:
 * - QR code generation for TOTP setup
 * - Secure TOTP code verification
 * - MFA status management
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TOTPSetupResponse {
  message?: string;
  secret: string;
  qr_code: string; // Base64 encoded QR code image data URL
  uri?: string; // TOTP URI
  instructions?: string;
}

export interface TOTPVerifyRequest {
  code: string;
}

export interface TOTPVerifyResponse {
  message: string;
  mfa_enabled?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class MfaService {
  private readonly http = inject(HttpClient);
  
  /**
   * Setup TOTP for user.
   * Returns secret and QR code URL.
   */
  setupTOTP(): Observable<TOTPSetupResponse> {
    return this.http.post<TOTPSetupResponse>(
      `${environment.apiUrl}/auth/totp/setup/`,
      {}
    );
  }
  
  /**
   * Verify TOTP code during setup.
   */
  verifyTOTPSetup(code: string): Observable<TOTPVerifyResponse> {
    return this.http.post<TOTPVerifyResponse>(
      `${environment.apiUrl}/auth/totp/verify/`,
      { code }
    );
  }
  
  /**
   * Verify TOTP code during login.
   * Note: This uses the same endpoint as setup verification.
   */
  verifyTOTPLogin(code: string): Observable<TOTPVerifyResponse> {
    return this.http.post<TOTPVerifyResponse>(
      `${environment.apiUrl}/auth/totp/verify/`,
      { code }
    );
  }
  
  /**
   * Disable TOTP for user.
   * 
   * Security: Requires TOTP code verification before disabling.
   */
  disableTOTP(code: string): Observable<{ message: string; mfa_enabled: boolean }> {
    return this.http.post<{ message: string; mfa_enabled: boolean }>(
      `${environment.apiUrl}/auth/totp/disable/`,
      { code }
    );
  }
}

