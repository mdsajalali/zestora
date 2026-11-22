import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const routeGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem('accessToken');
  const role = localStorage.getItem('userRole');

  if (!token) {
    sessionStorage.setItem('returnUrl', state.url);
    router.navigate(['/'], {
      queryParams: { auth: 'signin', returnUrl: state.url },
    });
    return false;
  }

  const allowedRoles = route.data['roles'] as string[] | undefined;
  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    router.navigate(['/']);
    return false;
  }

  return true;
};


