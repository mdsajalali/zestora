import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiService } from '../services/api-service';

export const portalHandoffGuard: CanMatchFn = async () => {
  const handoffStorageKey = 'portalHandoff';
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const fragmentCode = hashParams.get(handoffStorageKey);
  if (fragmentCode) {
    localStorage.setItem(handoffStorageKey, fragmentCode);
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
  }

  const handoffCode = localStorage.getItem(handoffStorageKey);
  if (!handoffCode) return true;

  const apiService = inject(ApiService);

  try {
    if (!/^[a-f0-9]{64}$/i.test(handoffCode)) {
      throw new Error('The stored portal handoff code is invalid.');
    }

    const response = await apiService.POST<{ token: string; role: string }>(
      '/auth/portal-handoff/exchange',
      { code: handoffCode },
    );
    localStorage.setItem('accessToken', response.data.token);
    localStorage.setItem('userRole', response.data.role);
    localStorage.removeItem(handoffStorageKey);
    return true;
  } catch (error) {
    console.error('Unable to complete admin portal sign-in:', error);
    localStorage.removeItem(handoffStorageKey);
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
