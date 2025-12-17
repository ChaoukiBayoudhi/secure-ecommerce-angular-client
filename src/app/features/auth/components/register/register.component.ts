/**
 * Register Component
 * 
 * Handles user registration with security features:
 * - Input validation
 * - Password strength checking
 * - XSS protection
 * - Secure form handling
 */

import { Component, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';
import { RegisterRequest } from '../../../../core/models/user.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TitleCasePipe],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  
  registerForm: FormGroup;
  
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal(false);
  
  constructor() {
    this.registerForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      username: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
      password: ['', [Validators.required, Validators.minLength(8), this.passwordStrengthValidator]],
      password_confirm: ['', [Validators.required]],
      first_name: [''],
      last_name: [''],
    }, {
      validators: this.passwordMatchValidator
    });
  }
  
  /**
   * Handle form submission.
   */
  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.markFormGroupTouched(this.registerForm);
      return;
    }
    
    this.loading.set(true);
    this.error.set(null);
    
    // Build request data, only including optional fields if they have values
    const formValue = this.registerForm.value;
    const data: RegisterRequest = {
      email: formValue.email.trim(),
      username: formValue.username.trim(),
      password: formValue.password,
      password_confirm: formValue.password_confirm,
    };
    
    // Only include optional fields if they have non-empty values
    if (formValue.first_name && formValue.first_name.trim()) {
      data.first_name = formValue.first_name.trim();
    }
    if (formValue.last_name && formValue.last_name.trim()) {
      data.last_name = formValue.last_name.trim();
    }
    
    this.authService.register(data).subscribe({
      next: () => {
        this.success.set(true);
        this.loading.set(false);
        // Redirect to login after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error) => {
        // Extract meaningful error message
        let errorMessage = 'Registration failed. Please try again.';
        if (error?.message) {
          errorMessage = error.message;
        } else if (error?.error?.detail) {
          // Handle backend validation errors
          if (typeof error.error.detail === 'string') {
            errorMessage = error.error.detail;
          } else if (typeof error.error.detail === 'object') {
            // Handle field-level errors
            const errors: string[] = [];
            Object.keys(error.error.detail).forEach(key => {
              const value = error.error.detail[key];
              if (Array.isArray(value)) {
                errors.push(...value.map(v => `${key}: ${v}`));
              } else {
                errors.push(`${key}: ${value}`);
              }
            });
            if (errors.length > 0) {
              errorMessage = errors.join(', ');
            }
          }
        } else if (error?.error) {
          // Handle other error formats
          if (typeof error.error === 'string') {
            errorMessage = error.error;
          } else if (error.error.message) {
            errorMessage = error.error.message;
          }
        }
        this.error.set(errorMessage);
        this.loading.set(false);
      }
    });
  }
  
  /**
   * Password strength validator.
   */
  private passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
    
    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumber = /[0-9]/.test(value);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(value);
    
    const strength = [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length;
    
    if (strength < 2) {
      return { weakPassword: true };
    }
    
    return null;
  }
  
  /**
   * Password match validator.
   */
  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const passwordConfirm = control.get('password_confirm');
    
    if (!password || !passwordConfirm) return null;
    
    if (password.value !== passwordConfirm.value) {
      passwordConfirm.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }
    
    return null;
  }
  
  /**
   * Get password strength indicator.
   */
  getPasswordStrength(): 'weak' | 'medium' | 'strong' {
    const password = this.registerForm.get('password')?.value;
    if (!password) return 'weak';
    
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const strength = [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length;
    
    if (strength <= 2) return 'weak';
    if (strength === 3) return 'medium';
    return 'strong';
  }
  
  /**
   * Mark all form fields as touched.
   */
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
}

