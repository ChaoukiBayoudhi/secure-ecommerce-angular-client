/**
 * Role Guard
 * 
 * Protects routes based on user roles.
 * 
 * Security features:
 * - Checks if user has required role(s)
 * - Supports multiple roles (OR logic)
 * - Redirects to unauthorized page if access denied
 */

import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    
    // Check if user is authenticated
    if (!authService.isAuthenticated()) {
      router.navigate(['/login'], { 
        queryParams: { returnUrl: state.url } 
      });
      return false;
    }
    
    // Check if user has required role
    const hasRole = allowedRoles.some(role => authService.hasRole(role));
    
    if (hasRole || authService.isAdmin()) {
      return true;
    }
    
    // Access denied
    router.navigate(['/unauthorized']);
    return false;
  };
};

