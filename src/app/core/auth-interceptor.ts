import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth } from './auth';

const isAuthRoute = (url: string) => {
  return /\/auth\/(login|signup)$/.test(url);
};

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (isAuthRoute(req.url)) {
    return next(req);
  }

  const auth = inject(Auth);
  const token = auth.user()?.token;

  if (!token) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  const router = inject(Router);
  return next(authReq).pipe(
    tap({
      error: (e) => {
        if (e.status === 401) {
          auth.logout();
          router.navigateByUrl('/login');
        }
      },
    }),
  );
};
