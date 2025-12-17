/**
 * Production environment configuration.
 * 
 * IMPORTANT SECURITY NOTES:
 * - Use HTTPS in production
 * - Configure proper CORS origins
 * - Enable all security features
 * - Use secure token storage
 */

export const environment = {
  production: true,
  apiUrl: 'https://your-api-domain.com/api',
  apiBaseUrl: 'https://your-api-domain.com',
  
  security: {
    tokenStorageKey: 'auth_token',
    refreshTokenStorageKey: 'refresh_token',
    tokenRefreshInterval: 14 * 60 * 1000,
    autoLogoutOnExpiry: true,
    enableCsrf: true,
    csp: {
      enabled: true,
      reportOnly: false,
    },
  },
  
  features: {
    mfa: true,
    webauthn: true,
    fileUpload: true,
    monitoring: true,
  },
  
  rateLimiting: {
    enabled: true,
    maxRequests: 100,
    windowMs: 60000,
  },
};

