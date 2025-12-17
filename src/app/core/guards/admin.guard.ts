/**
 * Admin Guard
 * 
 * Protects routes that require admin access.
 * 
 * Security: Only allows superusers or users with ADMIN role.
 */

import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  
  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }
  
  if (authService.isAdmin()) {
    return true;
  }
  
  // Access denied
  router.navigate(['/unauthorized']);
  return false;
};

