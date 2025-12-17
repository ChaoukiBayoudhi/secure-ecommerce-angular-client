# Secure E-Commerce Angular Client

A secure, production-ready Angular 21 web application client for a Django REST API-based e-commerce platform. This application implements industry-standard security practices including JWT authentication, Multi-Factor Authentication (MFA), WebAuthn/biometric authentication, and comprehensive security measures.

## 🎯 Overview

This Angular application serves as the web client for a secure e-commerce backend system. It demonstrates best practices in secure web application development, including secure token management, route guards, HTTP interceptors, and protection against common security vulnerabilities.

## ✨ Features

### Authentication & Security
- **JWT-based Authentication**: Secure token-based authentication with automatic refresh
- **Multi-Factor Authentication (MFA/TOTP)**: Time-based One-Time Password support
- **WebAuthn/Biometric Authentication**: Face ID, Touch ID, and Windows Hello support
- **Secure Storage**: Secure storage of tokens using browser storage APIs
- **Token Management**: Automatic token refresh and secure token storage
- **CSRF Protection**: Cross-Site Request Forgery protection
- **Input Validation**: Client-side validation for all user inputs
- **Rate Limiting**: Client-side rate limiting to prevent abuse
- **Security Headers**: Content Security Policy (CSP) and security headers

### User Features
- **User Registration**: Secure user registration with validation
- **User Login**: Secure login with MFA support
- **Dashboard**: User dashboard with role-based access
- **Monitoring Dashboard**: Security monitoring and audit logs (admin only)
- **Role-Based Access Control (RBAC)**: Fine-grained access control

### Technical Features
- **Angular 21**: Latest Angular framework with standalone components
- **TypeScript**: Type-safe development
- **RxJS**: Reactive programming for async operations
- **Route Guards**: Authentication and role-based route protection
- **HTTP Interceptors**: Authentication, error handling, and rate limiting
- **Error Handling**: Comprehensive error handling and user feedback
- **Environment Configuration**: Environment-based configuration management
- **Tailwind CSS**: Modern utility-first CSS framework

## 🏗️ Technology Stack

- **Angular**: 21.0.0
- **TypeScript**: 5.9.2
- **RxJS**: 7.8.0
- **Tailwind CSS**: 4.1.12
- **Angular Router**: 21.0.0
- **Angular Forms**: 21.0.0
- **Vitest**: 4.0.8 (Testing)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.0.0 or higher)
- **npm** (v10.9.4 or higher) or **yarn**
- **Angular CLI** (21.0.0 or higher)
- **Git**
- **Backend API** running (Django REST API)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ChaoukiBayoudhi/secure-ecommerce-angular-client.git
   cd secure-ecommerce-angular-client
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Configure environment variables**
   
   Update `src/environments/environment.ts` for development:
   ```typescript
   export const environment = {
     production: false,
     apiUrl: 'http://localhost:8000/api',
     apiBaseUrl: 'http://localhost:8000',
     // ... other configuration
   };
   ```

   Update `src/environments/environment.prod.ts` for production:
   ```typescript
   export const environment = {
     production: true,
     apiUrl: 'https://your-api-domain.com/api',
     apiBaseUrl: 'https://your-api-domain.com',
     // ... other configuration
   };
   ```

4. **Run the development server**
   ```bash
   ng serve
   # or
   npm start
   ```

5. **Open your browser**
   
   Navigate to `http://localhost:4200/`

## 🌐 Platform Support

- ✅ **Web Browsers** (Chrome, Firefox, Safari, Edge - latest versions)
- ✅ **Progressive Web App (PWA)** support
- ✅ **Responsive Design** for mobile and desktop

## 📁 Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── guards/
│   │   │   ├── admin.guard.ts        # Admin route guard
│   │   │   ├── auth.guard.ts         # Authentication guard
│   │   │   └── role.guard.ts         # Role-based guard
│   │   ├── interceptors/
│   │   │   ├── auth.interceptor.ts   # Authentication interceptor
│   │   │   ├── error.interceptor.ts  # Error handling interceptor
│   │   │   └── rate-limit.interceptor.ts # Rate limiting interceptor
│   │   ├── models/
│   │   │   └── user.model.ts         # Data models
│   │   └── services/
│   │       ├── auth.service.ts       # Authentication service
│   │       ├── mfa.service.ts        # MFA service
│   │       ├── storage.service.ts    # Storage service
│   │       └── webauthn.service.ts   # WebAuthn service
│   ├── features/
│   │   ├── auth/
│   │   │   └── components/
│   │   │       ├── login/            # Login component
│   │   │       ├── register/         # Register component
│   │   │       └── unauthorized/     # Unauthorized component
│   │   ├── dashboard/
│   │   │   └── dashboard.component.ts
│   │   └── monitoring/
│   │       └── monitoring-dashboard.component.ts
│   ├── app.config.ts                 # App configuration
│   ├── app.routes.ts                 # Route configuration
│   └── app.ts                        # Root component
├── environments/
│   ├── environment.ts                # Development environment
│   └── environment.prod.ts           # Production environment
├── index.html
├── main.ts                           # Application entry point
└── styles.css                        # Global styles
```

## 🔐 Security Features

### Token Management
- Tokens stored securely in browser storage
- Automatic token refresh before expiration
- Token validation and error handling
- Secure token transmission via HTTPS

### Data Protection
- Secure storage for sensitive data
- No sensitive data in logs
- Secure HTTP interceptors
- Input sanitization and validation
- XSS protection

### Authentication
- JWT-based authentication
- MFA/TOTP support
- WebAuthn/biometric authentication
- Session management
- Automatic logout on token expiry

### Network Security
- HTTPS enforcement in production
- CSRF token handling
- Rate limiting
- Request/response interceptors
- CORS configuration
- Security headers (CSP, X-Frame-Options, etc.)

### Route Protection
- Authentication guards
- Role-based guards
- Admin-only routes
- Unauthorized access handling

## 🔧 Configuration

### Environment Configuration

**Development** (`src/environments/environment.ts`):
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
  apiBaseUrl: 'http://localhost:8000',
  security: {
    tokenStorageKey: 'auth_token',
    refreshTokenStorageKey: 'refresh_token',
    tokenRefreshInterval: 14 * 60 * 1000, // 14 minutes
    autoLogoutOnExpiry: true,
    enableCsrf: true,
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
```

### Backend Integration

Ensure your Django backend is running and accessible at the configured API URL. The backend should support:

- CORS enabled for your Angular app origin
- JWT authentication endpoints
- MFA/TOTP endpoints
- WebAuthn endpoints
- User registration and login
- Role-based access control

## 📖 Usage

### Development

```bash
# Start development server
ng serve

# Start with custom port
ng serve --port 4201

# Build for development
ng build

# Build for production
ng build --configuration production
```

### Testing

```bash
# Run unit tests
ng test

# Run tests with coverage
ng test --code-coverage

# Run end-to-end tests
ng e2e
```

### Building for Production

```bash
# Production build
ng build --configuration production

# Build output will be in dist/ directory
```

## 🔄 Backend Integration

This Angular client integrates with a Django REST API backend. Ensure the backend is configured with:

- CORS enabled for your Angular app origin
- JWT authentication endpoints
- MFA/TOTP support
- WebAuthn support
- Rate limiting configured
- CSRF protection
- Security headers

## 📚 Documentation

For detailed implementation guides, see:

- [FRONTEND_IMPLEMENTATION_GUIDE.md](./FRONTEND_IMPLEMENTATION_GUIDE.md) - Complete implementation guide
- [ANGULAR_SECURITY_IMPLEMENTATION.md](./ANGULAR_SECURITY_IMPLEMENTATION.md) - Security implementation details
- [COMPATIBILITY_FIXES.md](./COMPATIBILITY_FIXES.md) - Compatibility fixes documentation

## 🐛 Troubleshooting

### Common Issues

1. **CORS errors**
   - Check backend CORS configuration
   - Verify API URL in environment files
   - Ensure backend allows your origin

2. **Token refresh failures**
   - Check backend API is accessible
   - Verify token refresh endpoint is working
   - Check network connectivity
   - Verify token storage is working

3. **WebAuthn not working**
   - Ensure HTTPS is enabled (required for WebAuthn)
   - Check browser support for WebAuthn
   - Verify backend WebAuthn endpoints

4. **Route guards blocking access**
   - Check user authentication status
   - Verify user roles and permissions
   - Check route guard configuration

## 🛠️ Development

### Code Generation

```bash
# Generate a new component
ng generate component component-name

# Generate a new service
ng generate service service-name

# Generate a new guard
ng generate guard guard-name

# Generate a new interceptor
ng generate interceptor interceptor-name
```

### Code Style

The project uses:
- **Prettier** for code formatting
- **TypeScript** strict mode
- **ESLint** for linting (if configured)

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is part of a secure programming course at ISG Tunis. Please refer to your course materials for licensing information.

## 👥 Authors

- **ISG Tunis Secure Programming Course** - Initial work

## 🙏 Acknowledgments

- Angular team for the excellent framework
- All package maintainers for their contributions
- ISG Tunis for the course materials

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Contact your course instructor
- Refer to the documentation files in the repository

---

**Note**: This is an educational project demonstrating secure web application development practices. Always follow security best practices in production environments.
