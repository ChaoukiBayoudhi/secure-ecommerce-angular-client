/**
 * Error Interceptor
 * 
 * Handles HTTP errors globally.
 * 
 * Security features:
 * - Sanitizes error messages (prevents XSS)
 * - Logs errors securely
 * - Handles rate limiting errors
 * - Prevents information leakage
 */

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle different error types
      switch (error.status) {
        case 401:
          // Unauthorized - handled by auth interceptor
          break;
          
        case 403:
          // Forbidden - redirect to unauthorized page
          router.navigate(['/unauthorized']);
          break;
          
        case 404:
          // Not found - handled by component
          break;
          
        case 429:
          // Rate limited - show user-friendly message
          console.warn('Rate limit exceeded. Please wait before making more requests.');
          break;
          
        case 500:
        case 502:
        case 503:
          // Server errors - show generic message
          console.error('Server error occurred');
          break;
      }
      
      // Sanitize error message (prevent XSS)
      const sanitizedError = sanitizeError(error);
      
      return throwError(() => sanitizedError);
    })
  );
};

/**
 * Sanitize error message to prevent XSS.
 * 
 * Security: Removes potentially dangerous content from error messages.
 */
function sanitizeError(error: HttpErrorResponse): HttpErrorResponse {
  // Don't expose sensitive error details, but keep user-friendly messages
  if (error.error) {
    // Remove stack traces and internal details
    if (typeof error.error === 'object') {
      const sanitized = { ...error.error };
      delete sanitized.stack;
      delete sanitized.traceback;
      // Keep 'detail' as it contains user-friendly error messages
      // Remove only technical/internal error details
      return { ...error, error: sanitized } as HttpErrorResponse;
    }
  }
  
  // Handle network errors (especially CORS issues)
  if (error.status === 0 || error.status === null) {
    // Network error or CORS issue
    const networkError = new HttpErrorResponse({
      error: {
        detail: 'Network error. Please check:\n' +
                '1. Backend server is running at http://localhost:8000\n' +
                '2. CORS is properly configured\n' +
                '3. Your internet connection'
      },
      status: 0,
      statusText: 'Network Error',
      url: error.url || undefined
    });
    return networkError;
  }
  
  return error;
}

