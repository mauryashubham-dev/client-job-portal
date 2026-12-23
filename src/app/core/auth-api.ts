import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { AppConfig } from './config';
import { Observable } from 'rxjs';

/**
 * Login request payload.
 */

export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Login response returned by backend.
 */
export interface LoginResponse {
  id: number;
  email: string;
  role: 'USER' | 'COMPANY' | 'ADMIN';
  token: string;
}

/**
 * Registration request payload.
 */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthApi {
  private http = inject(HttpClient);
  private config = inject(AppConfig);

  /**
   * Authenticates user credentials
   * and returns JWT token with user details.
   */
  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.config.apiUrl}/auth/login`, payload);
  }

  /**
   * Creates a new user account.
   */
  register(payload: RegisterRequest): Observable<void> {
    return this.http.post<void>(`${this.config.apiUrl}/auth/signup`, payload);
  }
}

export function authErrorMessage(action: 'login' | 'signup', { status, error }: HttpErrorResponse): string {
  if (status >= 500) return 'The server is having trouble. Please try again in a few minutes.';
  if (status === 0) return 'Could not reach the server. Check your connection and try again.';
  if (status === 429) return 'Too many attempts. Please wait before trying again.';
  if (action === 'login') {
    return status === 401 ? 'Invalid email or password.' : 'Could not sign in. Please try again.';
  }
  if (status === 400 && typeof error?.error === 'string' && error.error.trim()) {
    return error.error;
  }
  return 'Could not create your account. Please try again.';
}
