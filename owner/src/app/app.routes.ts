import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () =>
      import('./features/owner/owner/owner.routes').then((module) => module.OWNER_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
