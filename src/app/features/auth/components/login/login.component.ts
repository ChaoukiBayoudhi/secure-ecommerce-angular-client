/**
 * Login Component
 * 
 * Handles user login with support for:
 * - Email/password authentication
 * - MFA/TOTP verification
 * - WebAuthn/biometric authentication
 * 
 * Security features:
 * - Input validation
 * - XSS protection
 * - Secure password handling
 * - Rate limiting
 */

import { Component, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';
import { MfaService } from '../../../../core/services/mfa.service';
import { WebAuthnService } from '../../../../core/services/webauthn.service';
import { StorageService } from '../../../../core/services/storage.service';
import { LoginRequest } from '../../../../core/models/user.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly mfaService = inject(MfaService);
  private readonly webauthnService = inject(WebAuthnService);
  private readonly storage = inject(StorageService);
  
  loginForm: FormGroup;
  mfaForm: FormGroup;
  
  // State signals
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly mfaRequired = signal(false);
  readonly showWebAuthn = signal(false);
  
  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
    
    this.mfaForm = this.fb.group({
      code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
    
    // Check if WebAuthn is supported
    this.showWebAuthn.set(this.webauthnService.isSupported());
  }
  
  /**
   * Handle form submission.
   */
  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }
    
    this.loading.set(true);
    this.error.set(null);
    
    const credentials: LoginRequest = {
      email: this.loginForm.value.email,
      password: this.loginForm.value.password,
    };
    
    this.authService.login(credentials).subscribe({
      next: (response) => {
        if (response.mfa_required) {
          this.mfaRequired.set(true);
        } else {
          this.handleLoginSuccess();
        }
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(error.message || 'Login failed. Please check your credentials.');
        this.loading.set(false);
      }
    });
  }
  
  /**
   * Handle MFA code submission.
   * Sends login request again with TOTP code included.
   */
  onMfaSubmit(): void {
    if (this.mfaForm.invalid) {
      this.markFormGroupTouched(this.mfaForm);
      return;
    }
    
    this.loading.set(true);
    this.error.set(null);
    
    const code = this.mfaForm.value.code;
    
    // Resend login request with TOTP code
    const credentials: LoginRequest = {
      email: this.loginForm.value.email,
      password: this.loginForm.value.password,
      totp_code: code,
    };
    
    this.authService.login(credentials).subscribe({
      next: (response) => {
        // Login successful with MFA verification
        this.handleLoginSuccess();
      },
      error: (error) => {
        this.error.set(error.message || 'Invalid MFA code. Please try again.');
        this.loading.set(false);
      }
    });
  }
  
  /**
   * Handle WebAuthn/biometric login.
   */
  async onWebAuthnLogin(): Promise<void> {
    if (!this.webauthnService.isSupported()) {
      this.error.set('WebAuthn is not supported in your browser.');
      return;
    }
    
    this.loading.set(true);
    this.error.set(null);
    
    try {
      // Start authentication
      const startResponse = await this.webauthnService.authenticateStart().toPromise();
      
      if (!startResponse || !startResponse.options) {
        throw new Error('Failed to start WebAuthn authentication. You may need to register WebAuthn credentials first.');
      }
      
      // Check if user has registered credentials
      if (!startResponse.options.allowCredentials || startResponse.options.allowCredentials.length === 0) {
        this.loading.set(false);
        this.error.set('No WebAuthn credentials found. Please register biometric authentication first or use email/password login.');
        return;
      }
      
      const options = startResponse.options;
      const challengeId = startResponse.challenge_id;
      
      // Convert challenge and credentials
      const publicKey: PublicKeyCredentialRequestOptions = {
        challenge: this.base64ToArrayBuffer(options.challenge),
        allowCredentials: options.allowCredentials.map((cred: any) => ({
          id: this.base64ToArrayBuffer(cred.id),
          type: cred.type as PublicKeyCredentialType,
          transports: cred.transports as AuthenticatorTransport[],
        })),
        timeout: options.timeout,
        userVerification: (options.userVerification || 'preferred') as UserVerificationRequirement,
        rpId: options.rpId,
      };
      
      // Get credential from browser
      let credential: PublicKeyCredential;
      try {
        credential = await this.webauthnService.getCredential({
          publicKey,
        });
      } catch (browserError: any) {
        // Handle browser-level errors (user cancellation, no credentials, etc.)
        this.loading.set(false);
        if (browserError?.name === 'NotAllowedError') {
          this.error.set('WebAuthn authentication was cancelled or not allowed.');
        } else if (browserError?.name === 'NotFoundError' || browserError?.name === 'InvalidStateError') {
          this.error.set('No WebAuthn credentials found. Please register biometric authentication first or use email/password login.');
        } else {
          this.error.set(`WebAuthn authentication failed: ${browserError?.message || 'Unknown error'}`);
        }
        return;
      }
      
      // Extract signature data
      const assertionResponse = credential.response as AuthenticatorAssertionResponse;
      const signatureData = {
        clientDataJSON: this.arrayBufferToBase64(assertionResponse.clientDataJSON),
        authenticatorData: this.arrayBufferToBase64(assertionResponse.authenticatorData),
        signature: this.arrayBufferToBase64(assertionResponse.signature),
        userHandle: assertionResponse.userHandle ? this.arrayBufferToBase64(assertionResponse.userHandle) : null,
      };
      
      const credentialId = this.arrayBufferToBase64(credential.rawId);
      
      // Complete authentication
      this.webauthnService.authenticateComplete(
        challengeId,
        credentialId,
        signatureData
      ).subscribe({
        next: (response) => {
          if (response.tokens) {
            // Store tokens manually
            this.storage.setToken(response.tokens.access);
            this.storage.setRefreshToken(response.tokens.refresh);
            // Set user data
            if (response.user) {
              this.authService['setCurrentUser'](response.user);
            }
            this.handleLoginSuccess();
          } else {
            this.error.set('WebAuthn authentication failed.');
            this.loading.set(false);
          }
        },
        error: (error) => {
          // Provide more specific error messages
          let errorMessage = 'WebAuthn authentication failed.';
          if (error?.error?.detail) {
            errorMessage = error.error.detail;
          } else if (error?.message) {
            errorMessage = error.message;
          } else if (typeof error === 'string') {
            errorMessage = error;
          }
          this.error.set(errorMessage);
          this.loading.set(false);
        }
      });
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'WebAuthn authentication failed.');
      this.loading.set(false);
    }
  }
  
  /**
   * Handle successful login.
   */
  private handleLoginSuccess(): void {
    const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
    this.router.navigate([returnUrl]);
  }
  
  /**
   * Mark all form fields as touched to show validation errors.
   */
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
  
  /**
   * Convert Base64 to ArrayBuffer.
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    // Handle URL-safe base64
    const base64Url = base64.replace(/-/g, '+').replace(/_/g, '/');
    // Add padding if needed
    const base64Padded = base64Url + '='.repeat((4 - base64Url.length % 4) % 4);
    const binary = atob(base64Padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  
  /**
   * Convert ArrayBuffer to Base64 URL-safe string.
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }
}

