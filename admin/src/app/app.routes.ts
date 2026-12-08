import { Routes } from '@angular/router';
import { portalRoleGuard } from './shared/guards/portal-role-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/admin/admin/pages/admin/admin').then((module) => module.Admin),
    canActivate: [portalRoleGuard],
    data: { role: 'admin' },
  },
  { path: '**', redirectTo: '' },
];
