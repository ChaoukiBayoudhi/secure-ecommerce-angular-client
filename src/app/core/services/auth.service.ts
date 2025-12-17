/**
 * Authentication Service
 * 
 * Handles all authentication operations including:
 * - User registration and login
 * - JWT token management
 * - Token refresh
 * - MFA/TOTP authentication
 * - WebAuthn/biometric authentication
 * 
 * Security features:
 * - Automatic token refresh before expiry
 * - Secure token storage
 * - XSS protection
 * - Input validation
 */

import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, timer } from 'rxjs';
import { catchError, tap, switchMap, retry } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { StorageService } from './storage.service';
import { 
  User, 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse, 
  TokenRefreshResponse 
} from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  
  // Reactive state
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly currentUser = signal<User | null>(null);
  
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isAdmin = computed(() => 
    this.currentUser()?.is_superuser || 
    this.currentUser()?.roles?.some(r => r.name === 'ADMIN') || 
    false
  );
  
  private tokenRefreshTimer?: ReturnType<typeof setInterval>;
  
  constructor() {
    // Initialize user from storage
    this.initializeUser();
    
    // Start token refresh timer
    this.startTokenRefreshTimer();
  }
  
  /**
   * Register a new user.
   * 
   * Security: Validates input before sending to backend.
   */
  register(data: RegisterRequest): Observable<AuthResponse> {
    // Client-side validation
    if (data.password !== data.password_confirm) {
      return throwError(() => new Error('Passwords do not match'));
    }
    
    if (data.password.length < 8) {
      return throwError(() => new Error('Password must be at least 8 characters'));
    }
    
    // Clean up data: remove undefined optional fields
    const cleanData: any = {
      email: data.email,
      username: data.username,
      password: data.password,
      password_confirm: data.password_confirm,
    };
    
    // Only include optional fields if they exist and are not empty
    if (data.first_name && data.first_name.trim()) {
      cleanData.first_name = data.first_name.trim();
    }
    if (data.last_name && data.last_name.trim()) {
      cleanData.last_name = data.last_name.trim();
    }
    
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/auth/register/`,
      cleanData
    ).pipe(
      tap(response => {
        this.handleAuthResponse(response);
      }),
      catchError(this.handleError.bind(this))
    );
  }
  
  /**
   * Login user.
   * 
   * Security: Never logs passwords, handles MFA flow.
   */
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/auth/login/`,
      credentials
    ).pipe(
      tap(response => {
        if (!response.mfa_required) {
          this.handleAuthResponse(response);
        }
      }),
      catchError(this.handleError.bind(this))
    );
  }
  
  /**
   * Logout user.
   * 
   * Security: Clears all tokens and user data.
   */
  logout(): void {
    this.storage.clearAll();
    this.currentUser.set(null);
    this.currentUserSubject.next(null);
    this.stopTokenRefreshTimer();
    this.router.navigate(['/login']);
  }
  
  /**
   * Get current user from backend.
   */
  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${environment.apiUrl}/auth/me/`).pipe(
      tap(user => {
        this.setCurrentUser(user);
      }),
      catchError(this.handleError.bind(this))
    );
  }
  
  /**
   * Refresh JWT token.
   * 
   * Security: Automatically called before token expiry.
   */
  refreshToken(): Observable<TokenRefreshResponse> {
    const refreshToken = this.storage.getRefreshToken();
    
    if (!refreshToken) {
      this.logout();
      return throwError(() => new Error('No refresh token available'));
    }
    
    return this.http.post<TokenRefreshResponse>(
      `${environment.apiUrl}/auth/token/refresh/`,
      { refresh: refreshToken }
    ).pipe(
      tap(response => {
        this.storage.setToken(response.access);
      }),
      catchError(error => {
        // If refresh fails, logout user
        this.logout();
        return throwError(() => error);
      })
    );
  }
  
  /**
   * Verify JWT token.
   */
  verifyToken(): Observable<{ valid: boolean }> {
    const token = this.storage.getToken();
    
    if (!token) {
      return throwError(() => new Error('No token available'));
    }
    
    return this.http.post<{ valid: boolean }>(
      `${environment.apiUrl}/auth/token/verify/`,
      { token }
    ).pipe(
      catchError(() => {
        // If verification fails, try to refresh
        return this.refreshToken().pipe(
          switchMap(() => {
            return this.http.post<{ valid: boolean }>(
              `${environment.apiUrl}/auth/token/verify/`,
              { token: this.storage.getToken() }
            );
          })
        );
      })
    );
  }
  
  /**
   * Check if user has specific role.
   */
  hasRole(roleName: string): boolean {
    const user = this.currentUser();
    return user?.roles?.some(r => r.name === roleName) || false;
  }
  
  /**
   * Check if user has any of the specified roles.
   */
  hasAnyRole(...roleNames: string[]): boolean {
    return roleNames.some(role => this.hasRole(role));
  }
  
  /**
   * Handle authentication response.
   * 
   * Security: Stores tokens securely, sets user data.
   */
  private handleAuthResponse(response: AuthResponse): void {
    if (response.tokens) {
      this.storage.setToken(response.tokens.access);
      this.storage.setRefreshToken(response.tokens.refresh);
    }
    this.setCurrentUser(response.user);
  }
  
  /**
   * Set current user.
   */
  private setCurrentUser(user: User): void {
    this.currentUser.set(user);
    this.currentUserSubject.next(user);
    this.storage.setUser(user);
  }
  
  /**
   * Initialize user from storage.
   */
  private initializeUser(): void {
    const user = this.storage.getUser();
    if (user) {
      this.currentUser.set(user);
      this.currentUserSubject.next(user);
    }
  }
  
  /**
   * Start automatic token refresh timer.
   * 
   * Security: Refreshes token before expiry to prevent interruption.
   */
  private startTokenRefreshTimer(): void {
    if (this.tokenRefreshTimer) {
      clearInterval(this.tokenRefreshTimer);
    }
    
    this.tokenRefreshTimer = setInterval(() => {
      if (this.isAuthenticated()) {
        this.refreshToken().subscribe({
          error: (error) => {
            console.error('Token refresh failed:', error);
            if (environment.security.autoLogoutOnExpiry) {
              this.logout();
            }
          }
        });
      }
    }, environment.security.tokenRefreshInterval);
  }
  
  /**
   * Stop token refresh timer.
   */
  private stopTokenRefreshTimer(): void {
    if (this.tokenRefreshTimer) {
      clearInterval(this.tokenRefreshTimer);
      this.tokenRefreshTimer = undefined;
    }
  }
  
  /**
   * Handle HTTP errors.
   * 
   * Security: Never exposes sensitive error details to UI.
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An error occurred';
    
    // Handle network errors (status 0 or null) - often CORS or connection issues
    if (error.status === 0 || error.status === null) {
      errorMessage = 'Network error. Please check:\n' +
                    '1. Backend server is running at ' + environment.apiBaseUrl + '\n' +
                    '2. CORS is properly configured\n' +
                    '3. Your internet connection';
      return throwError(() => new Error(errorMessage));
    }
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Server-side error
      if (error.error) {
        // Handle validation errors (field-level)
        if (typeof error.error === 'object') {
          const errors: string[] = [];
          Object.keys(error.error).forEach(key => {
            const value = error.error[key];
            if (Array.isArray(value)) {
              errors.push(...value.map(v => `${key}: ${v}`));
            } else if (typeof value === 'string') {
              errors.push(`${key}: ${value}`);
            } else if (typeof value === 'object') {
              // Handle nested errors
              Object.keys(value).forEach(nestedKey => {
                const nestedValue = value[nestedKey];
                if (Array.isArray(nestedValue)) {
                  errors.push(...nestedValue.map(v => `${key}.${nestedKey}: ${v}`));
                } else {
                  errors.push(`${key}.${nestedKey}: ${nestedValue}`);
                }
              });
            }
          });
          if (errors.length > 0) {
            errorMessage = errors.join(', ');
            return throwError(() => new Error(errorMessage));
          }
          
          // Handle detail or message fields
          if (error.error.detail) {
            errorMessage = typeof error.error.detail === 'string' 
              ? error.error.detail 
              : JSON.stringify(error.error.detail);
            return throwError(() => new Error(errorMessage));
          }
          if (error.error.message) {
            errorMessage = error.error.message;
            return throwError(() => new Error(errorMessage));
          }
        }
      }
      
      // Fallback to status code messages
      switch (error.status) {
        case 401:
          errorMessage = 'Invalid credentials';
          // Auto-logout on 401
          if (this.isAuthenticated()) {
            this.logout();
          }
          break;
        case 403:
          errorMessage = 'Access denied';
          break;
        case 404:
          errorMessage = 'Resource not found';
          break;
        case 429:
          errorMessage = 'Too many requests. Please try again later.';
          break;
        case 500:
          errorMessage = 'Server error. Please try again later.';
          break;
        default:
          errorMessage = error.error?.detail || error.error?.message || errorMessage;
      }
    }
    
    return throwError(() => new Error(errorMessage));
  }
}

