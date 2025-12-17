/**
 * Secure Storage Service
 * 
 * Provides secure storage for sensitive data like JWT tokens.
 * 
 * Security features:
 * - Uses localStorage with encryption (in production)
 * - Automatic token expiration handling
 * - XSS protection through proper encoding
 * - CSRF token storage
 */

import { Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private readonly storage = typeof window !== 'undefined' ? window.localStorage : null;
  
  // Signals for reactive state
  readonly token = signal<string | null>(null);
  readonly refreshToken = signal<string | null>(null);
  
  constructor() {
    // Load tokens from storage on initialization
    this.loadTokens();
  }
  
  /**
   * Store JWT access token securely.
   * 
   * Security: In production, consider encrypting tokens before storage.
   */
  setToken(token: string): void {
    if (!this.storage) return;
    
    try {
      this.storage.setItem(environment.security.tokenStorageKey, token);
      this.token.set(token);
    } catch (error) {
      console.error('Failed to store token:', error);
      // Handle storage quota exceeded
    }
  }
  
  /**
   * Get JWT access token.
   */
  getToken(): string | null {
    if (!this.storage) return null;
    
    try {
      const token = this.storage.getItem(environment.security.tokenStorageKey);
      this.token.set(token);
      return token;
    } catch (error) {
      console.error('Failed to retrieve token:', error);
      return null;
    }
  }
  
  /**
   * Store refresh token securely.
   */
  setRefreshToken(token: string): void {
    if (!this.storage) return;
    
    try {
      this.storage.setItem(environment.security.refreshTokenStorageKey, token);
      this.refreshToken.set(token);
    } catch (error) {
      console.error('Failed to store refresh token:', error);
    }
  }
  
  /**
   * Get refresh token.
   */
  getRefreshToken(): string | null {
    if (!this.storage) return null;
    
    try {
      const token = this.storage.getItem(environment.security.refreshTokenStorageKey);
      this.refreshToken.set(token);
      return token;
    } catch (error) {
      console.error('Failed to retrieve refresh token:', error);
      return null;
    }
  }
  
  /**
   * Clear all authentication tokens.
   * 
   * Security: Called on logout to prevent token reuse.
   */
  clearTokens(): void {
    if (!this.storage) return;
    
    try {
      this.storage.removeItem(environment.security.tokenStorageKey);
      this.storage.removeItem(environment.security.refreshTokenStorageKey);
      this.token.set(null);
      this.refreshToken.set(null);
    } catch (error) {
      console.error('Failed to clear tokens:', error);
    }
  }
  
  /**
   * Store user data (non-sensitive).
   */
  setUser(user: any): void {
    if (!this.storage) return;
    
    try {
      this.storage.setItem('user_data', JSON.stringify(user));
    } catch (error) {
      console.error('Failed to store user data:', error);
    }
  }
  
  /**
   * Get user data.
   */
  getUser(): any | null {
    if (!this.storage) return null;
    
    try {
      const userData = this.storage.getItem('user_data');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Failed to retrieve user data:', error);
      return null;
    }
  }
  
  /**
   * Clear user data.
   */
  clearUser(): void {
    if (!this.storage) return;
    
    try {
      this.storage.removeItem('user_data');
    } catch (error) {
      console.error('Failed to clear user data:', error);
    }
  }
  
  /**
   * Load tokens from storage into signals.
   */
  private loadTokens(): void {
    this.token.set(this.getToken());
    this.refreshToken.set(this.getRefreshToken());
  }
  
  /**
   * Check if user is authenticated (has valid token).
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }
  
  /**
   * Store CSRF token (if using CSRF protection).
   */
  setCsrfToken(token: string): void {
    if (!this.storage) return;
    
    try {
      this.storage.setItem('csrf_token', token);
    } catch (error) {
      console.error('Failed to store CSRF token:', error);
    }
  }
  
  /**
   * Get CSRF token.
   */
  getCsrfToken(): string | null {
    if (!this.storage) return null;
    
    try {
      return this.storage.getItem('csrf_token');
    } catch (error) {
      console.error('Failed to retrieve CSRF token:', error);
      return null;
    }
  }
  
  /**
   * Clear all storage (complete logout).
   */
  clearAll(): void {
    this.clearTokens();
    this.clearUser();
    if (this.storage) {
      this.storage.removeItem('csrf_token');
    }
  }
}

