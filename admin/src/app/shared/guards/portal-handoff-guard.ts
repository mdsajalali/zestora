import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiService } from '../services/api-service';

export const portalHandoffGuard: CanMatchFn = async () => {
  const handoffCode = new URLSearchParams(window.location.hash.slice(1)).get('portalHandoff');
  if (!handoffCode) return true;

  const apiService = inject(ApiService);
  window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);

  try {
    const response = await apiService.POST<{ token: string; role: string }>(
      '/auth/portal-handoff/exchange',
      { code: handoffCode },
    );
    localStorage.setItem('accessToken', response.data.token);
    localStorage.setItem('userRole', response.data.role);
    return true;
  } catch (error) {
    console.error('Unable to complete admin portal sign-in:', error);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('userRole');
    const clientOrigin = environment.portalOrigins.client;
    if (clientOrigin) {
      const returnUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      window.location.assign(
        `${clientOrigin}/?auth=signin&returnUrl=${encodeURIComponent(returnUrl)}`,
      );
    }
    return false;
  }
};
