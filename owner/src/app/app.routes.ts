import { Routes } from '@angular/router';
import { portalHandoffGuard } from './shared/guards/portal-handoff-guard';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./features/owner/owner/owner.routes').then((module) => module.OWNER_ROUTES),
    canMatch: [portalHandoffGuard],
  },
  { path: '**', redirectTo: '' },
];
