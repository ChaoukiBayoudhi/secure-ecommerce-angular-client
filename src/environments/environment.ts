/**
 * Environment configuration for the secure e-commerce Angular client.
 * 
 * Security considerations:
 * - API URL should be configured per environment
 * - Never expose sensitive keys in frontend code
 * - Use environment variables for configuration
 */

export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
  apiBaseUrl: 'http://localhost:8000',
  
  // Security settings
  security: {
    // JWT token storage key (use secure storage in production)
    tokenStorageKey: 'auth_token',
    refreshTokenStorageKey: 'refresh_token',
    
    // Token refresh interval (milliseconds)
    tokenRefreshInterval: 14 * 60 * 1000, // 14 minutes (before 15min expiry)
    
    // Auto-logout on token expiry
    autoLogoutOnExpiry: true,
    
    // Enable CSRF protection
    enableCsrf: true,
    
    // Content Security Policy
    csp: {
      enabled: true,
      reportOnly: false,
    },
  },
  
  // Feature flags
  features: {
    mfa: true,
    webauthn: true,
    fileUpload: true,
    monitoring: true,
  },
  
  // Rate limiting (client-side)
  rateLimiting: {
    enabled: true,
    maxRequests: 100,
    windowMs: 60000, // 1 minute
  },
};

