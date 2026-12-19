import { inject } from '@angular/core';
import { Routes, Router } from '@angular/router';
import { Auth } from './core/auth';
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'signup',
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  { path: 'register', redirectTo: 'signup' },
  ...[
    'jobs/all',
    'jobs/saved',
    'jobs',
    'companies',
    'reviews',
    'company/dashboard',
    'applications',
    'profile',
    'notifications',
    'users',
  ].map((path) => ({
    path,
    canActivate: [
      () => {
        const user = inject(Auth).user(),
          router = inject(Router);
        if (!user) return router.parseUrl('/login');
        if (
          (path === 'users' && user.role !== 'ADMIN') ||
          (path === 'company/dashboard' && user.role !== 'COMPANY') ||
          (path === 'applications' && user.role === 'ADMIN') ||
          (path === 'jobs/saved' && user.role !== 'USER')
        )
          return router.parseUrl('/jobs');
        return true;
      },
    ],
    loadComponent: () => import('./features/workspace/pages/portal/portal').then((m) => m.Portal),
  })),
  { path: '**', redirectTo: 'login' },
];
