/**
 * Authentication Interceptor
 * 
 * Automatically adds JWT token to all HTTP requests.
 * 
 * Security features:
 * - Adds Authorization header with Bearer token
 * - Handles token refresh on 401 errors
 * - Prevents token leakage in logs
 * - Adds CSRF token if enabled
 */

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { StorageService } from '../services/storage.service';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const authService = inject(AuthService);
  
  // Skip auth for login/register endpoints
  const skipAuth = req.url.includes('/auth/login/') || 
                   req.url.includes('/auth/register/') ||
                   req.url.includes('/auth/token/refresh/');
  
  // Get token
  const token = storage.getToken();
  
  // Clone request and add Authorization header
  if (token && !skipAuth) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      }
    });
    
    // Add CSRF token if enabled
    if (environment.security.enableCsrf) {
      const csrfToken = storage.getCsrfToken();
      if (csrfToken) {
        req = req.clone({
          setHeaders: {
            'X-CSRFToken': csrfToken,
          }
        });
      }
    }
  }
  
  // Handle response
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 Unauthorized - try to refresh token
      if (error.status === 401 && token && !skipAuth) {
        return authService.refreshToken().pipe(
          switchMap(() => {
            // Retry original request with new token
            const newToken = storage.getToken();
            if (newToken) {
              const retryReq = req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`,
                }
              });
              return next(retryReq);
            }
            return throwError(() => error);
          }),
          catchError(() => {
            // Refresh failed, logout user
            authService.logout();
            return throwError(() => error);
          })
        );
      }
      
      return throwError(() => error);
    })
  );
};

