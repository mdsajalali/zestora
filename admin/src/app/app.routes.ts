import { Routes, UrlMatcher } from '@angular/router';
import { portalRoleGuard } from './shared/guards/portal-role-guard';
import { portalHandoffGuard } from './shared/guards/portal-handoff-guard';

const adminSections = new Set(['approvals', 'analytics', 'cuisines', 'restaurants', 'profile']);
const adminSectionMatcher: UrlMatcher = (segments) => {
  if (segments.length !== 1 || !adminSections.has(segments[0].path)) {
    return null;
  }

  return {
    consumed: segments,
    posParams: { section: segments[0] },
  };
};

export const routes: Routes = [
  {
    path: '',
    canMatch: [portalHandoffGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'approvals' },
      {
        matcher: adminSectionMatcher,
        loadComponent: () =>
          import('./features/admin/admin/pages/admin/admin').then((module) => module.Admin),
        canActivate: [portalRoleGuard],
        data: { role: 'admin' },
      },
    ],
  },
  { path: '**', redirectTo: 'approvals' },
];
