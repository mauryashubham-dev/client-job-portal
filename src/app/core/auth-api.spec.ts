import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { AuthApi, authErrorMessage } from './auth-api';

describe('AuthApi', () => {
  let service: AuthApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

describe('Authentication error messages', () => {
  for (const action of ['login', 'signup'] as const) {
    it(`prioritizes server status over the response body on ${action}`, () => {
      for (const error of [null, '<html>Bad gateway</html>', { error: 'Invalid credentials' }]) {
        const response = new HttpErrorResponse({ status: 500, error });
        expect(authErrorMessage(action, response)).toContain('server is having trouble');
      }
      expect(authErrorMessage(action, new HttpErrorResponse({ status: 0 }))).toContain('connection');
      expect(authErrorMessage(action, new HttpErrorResponse({ status: 429 }))).toContain('Too many attempts');
    });
  }

  it('distinguishes rejected credentials from signup validation', () => {
    const rejected = new HttpErrorResponse({ status: 401 });
    expect(authErrorMessage('login', rejected)).toBe('Invalid email or password.');
    expect(authErrorMessage('signup', rejected)).not.toContain('password');
    const duplicate = new HttpErrorResponse({ status: 400, error: { error: 'Email already exists' } });
    expect(authErrorMessage('signup', duplicate)).toBe('Email already exists');
  });
});
