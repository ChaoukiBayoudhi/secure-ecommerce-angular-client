/**
 * WebAuthn Service
 * 
 * Handles WebAuthn/Biometric Authentication (Face ID, Touch ID, Windows Hello, etc.).
 * 
 * Security features:
 * - Public key credential creation
 * - Biometric authentication
 * - Credential management
 * - FIDO2/WebAuthn standard compliance
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface WebAuthnRegisterStartResponse {
  challenge: string;
  rp: {
    name: string;
    id: string;
  };
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  pubKeyCredParams: Array<{
    type: string;
    alg: number;
  }>;
  timeout: number;
  attestation: string;
}

export interface WebAuthnRegisterCompleteRequest {
  credential: PublicKeyCredential;
  challenge: string;
}

export interface WebAuthnAuthenticateStartResponse {
  options: {
    challenge: string;
    rpId: string;
    allowCredentials: Array<{
      id: string;
      type: string;
      transports?: string[];
    }>;
    userVerification: string;
    timeout: number;
  };
  challenge_id: string;
}

export interface WebAuthnCredential {
  id: number;
  credential_id: string;
  public_key: string;
  counter: number;
  created_at: string;
  last_used?: string;
}

@Injectable({
  providedIn: 'root'
})
export class WebAuthnService {
  private readonly http = inject(HttpClient);
  
  /**
   * Check if WebAuthn is supported in browser.
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' && 
           'PublicKeyCredential' in window &&
           typeof PublicKeyCredential !== 'undefined';
  }
  
  /**
   * Start WebAuthn registration.
   */
  registerStart(): Observable<{ options: WebAuthnRegisterStartResponse; challenge_id: string }> {
    return this.http.post<{ options: WebAuthnRegisterStartResponse; challenge_id: string }>(
      `${environment.apiUrl}/auth/webauthn/register/start/`,
      {}
    );
  }
  
  /**
   * Complete WebAuthn registration.
   */
  registerComplete(
    challengeId: string,
    credential: PublicKeyCredential
  ): Observable<{ message: string; credential: any }> {
    // Convert credential to format expected by backend
    const credentialData = {
      id: this.arrayBufferToBase64(credential.rawId),
      response: {
        clientDataJSON: this.arrayBufferToBase64(
          (credential.response as AuthenticatorAttestationResponse).clientDataJSON
        ),
        attestationObject: this.arrayBufferToBase64(
          (credential.response as AuthenticatorAttestationResponse).attestationObject
        ),
      },
      type: credential.type,
    };
    
    return this.http.post<{ message: string; credential: any }>(
      `${environment.apiUrl}/auth/webauthn/register/complete/`,
      {
        challenge_id: challengeId,
        credential: credentialData,
      }
    );
  }
  
  /**
   * Start WebAuthn authentication.
   */
  authenticateStart(email?: string): Observable<{ message?: string; options: WebAuthnAuthenticateStartResponse['options']; challenge_id: string }> {
    return this.http.post<{ message?: string; options: WebAuthnAuthenticateStartResponse['options']; challenge_id: string }>(
      `${environment.apiUrl}/auth/webauthn/authenticate/start/`,
      email ? { email } : {}
    );
  }
  
  /**
   * Complete WebAuthn authentication.
   */
  authenticateComplete(
    challengeId: string,
    credentialId: string,
    signature: any
  ): Observable<{ message: string; user: any; tokens: { access: string; refresh: string } }> {
    return this.http.post<{ message: string; user: any; tokens: { access: string; refresh: string } }>(
      `${environment.apiUrl}/auth/webauthn/authenticate/complete/`,
      {
        challenge_id: challengeId,
        credential_id: credentialId,
        signature: signature,
      }
    );
  }
  
  /**
   * Get user's WebAuthn credentials.
   */
  getCredentials(): Observable<WebAuthnCredential[]> {
    return this.http.get<WebAuthnCredential[]>(
      `${environment.apiUrl}/auth/webauthn/credentials/`
    );
  }
  
  /**
   * Revoke a WebAuthn credential.
   */
  revokeCredential(credentialId: number): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${environment.apiUrl}/auth/webauthn/revoke/`,
      { credential_id: credentialId }
    );
  }
  
  /**
   * Create public key credential (registration).
   */
  async createCredential(
    options: CredentialCreationOptions
  ): Promise<PublicKeyCredential> {
    if (!this.isSupported()) {
      throw new Error('WebAuthn is not supported in this browser');
    }
    
    try {
      const credential = await navigator.credentials.create({
        publicKey: options.publicKey as PublicKeyCredentialCreationOptions,
      }) as PublicKeyCredential;
      
      if (!credential) {
        throw new Error('Credential creation failed');
      }
      
      return credential;
    } catch (error) {
      throw new Error(`WebAuthn registration failed: ${error}`);
    }
  }
  
  /**
   * Get public key credential (authentication).
   */
  async getCredential(
    options: CredentialRequestOptions
  ): Promise<PublicKeyCredential> {
    if (!this.isSupported()) {
      throw new Error('WebAuthn is not supported in this browser');
    }
    
    try {
      const credential = await navigator.credentials.get({
        publicKey: options.publicKey as PublicKeyCredentialRequestOptions,
      }) as PublicKeyCredential;
      
      if (!credential) {
        throw new Error('Credential retrieval failed');
      }
      
      return credential;
    } catch (error) {
      throw new Error(`WebAuthn authentication failed: ${error}`);
    }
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
  
  /**
   * Convert Base64 URL-safe string to ArrayBuffer.
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

