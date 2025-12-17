/**
 * Rate Limiting Interceptor
 * 
 * Client-side rate limiting to prevent abuse.
 * 
 * Security features:
 * - Tracks request count per time window
 * - Prevents excessive API calls
 * - Works in conjunction with server-side rate limiting
 */

import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

interface RequestRecord {
  count: number;
  resetTime: number;
}

const requestMap = new Map<string, RequestRecord>();

export const rateLimitInterceptor: HttpInterceptorFn = (req, next) => {
  // Skip rate limiting if disabled
  if (!environment.rateLimiting.enabled) {
    return next(req);
  }
  
  // Skip rate limiting for certain endpoints
  const skipRateLimit = req.url.includes('/auth/token/refresh/');
  
  if (skipRateLimit) {
    return next(req);
  }
  
  // Get or create request record for this endpoint
  const key = getRequestKey(req);
  const now = Date.now();
  let record = requestMap.get(key);
  
  if (!record || now > record.resetTime) {
    // Create new record or reset expired one
    record = {
      count: 0,
      resetTime: now + environment.rateLimiting.windowMs,
    };
    requestMap.set(key, record);
  }
  
  // Check if rate limit exceeded
  if (record.count >= environment.rateLimiting.maxRequests) {
    return throwError(() => new Error('Rate limit exceeded. Please wait before making more requests.'));
  }
  
  // Increment count
  record.count++;
  
  // Clean up old records periodically
  if (Math.random() < 0.01) { // 1% chance
    cleanupOldRecords();
  }
  
  return next(req);
};

/**
 * Generate a key for rate limiting based on request.
 */
function getRequestKey(req: HttpRequest<any>): string {
  // Use URL and method as key
  return `${req.method}:${req.url}`;
}

/**
 * Clean up expired rate limit records.
 */
function cleanupOldRecords(): void {
  const now = Date.now();
  for (const [key, record] of requestMap.entries()) {
    if (now > record.resetTime) {
      requestMap.delete(key);
    }
  }
}

