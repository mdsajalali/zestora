import { Routes } from '@angular/router';
import { Owner } from './pages/owner/owner';
import { portalRoleGuard } from '../../../shared/guards/portal-role-guard';

export const OWNER_ROUTES: Routes = [
  {
    path: '',
    component: Owner,
    canActivate: [portalRoleGuard],
    data: { role: 'owner' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'bookings' },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./pages/owner/bookings/owner-bookings').then((module) => module.OwnerBookings),
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./pages/owner/reviews/owner-reviews').then((module) => module.OwnerReviews),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/owner/profile/owner-account-profile').then((module) => module.OwnerAccountProfile),
      },
      {
        path: 'restaurant-profile',
        loadComponent: () =>
          import('./pages/owner/profile/owner-profile').then((module) => module.OwnerProfile),
      },
    ],
  },
];