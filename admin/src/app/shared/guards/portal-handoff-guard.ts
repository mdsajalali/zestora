import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiService } from '../services/api-service';

let activeHandoffCode: string | null = null;
let activeHandoffExchange: Promise<boolean> | null = null;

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

  if (activeHandoffCode === handoffCode && activeHandoffExchange) {
    return activeHandoffExchange;
  }

  const apiService = inject(ApiService);

  activeHandoffCode = handoffCode;
  activeHandoffExchange = (async (): Promise<boolean> => {
    try {
      if (!/^[a-f0-9]{64}$/i.test(handoffCode)) {
        throw new Error('The stored portal handoff code is invalid.');
      }

      const response = await apiService.POST<{ token: string; role: string }>(
        '/auth/portal-handoff/exchange',
        { code: handoffCode },
      );
      if (!response.data.token || response.data.role !== 'admin') {
        throw new Error('The handoff did not return valid admin credentials.');
      }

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
    } finally {
      if (activeHandoffCode === handoffCode) {
        activeHandoffCode = null;
        activeHandoffExchange = null;
      }
    }
  })();

  return activeHandoffExchange;
};
