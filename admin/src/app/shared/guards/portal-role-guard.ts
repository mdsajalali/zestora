import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiService } from '../services/api-service';

export const portalRoleGuard: CanActivateFn = async (route) => {
  const apiService = inject(ApiService);
  const expectedRole = route.data['role'] as string;

  try {
    const response = await apiService.GET<{ role: string }>('/auth/me');
    const role = response.data.role;

    if (role === expectedRole) {
      return true;
    }

    const destination = role === 'admin'
      ? environment.portalOrigins.admin
      : role === 'owner'
        ? environment.portalOrigins.owner
        : environment.portalOrigins.client;
    if (destination) {
      window.location.assign(destination);
    }
    return false;
  } catch (error: any) {
    if (error?.response?.status !== 401) {
      console.error('Unable to verify portal access:', error);
      return false;
    }

    localStorage.removeItem('accessToken');
    localStorage.removeItem('userRole');
    const clientOrigin = environment.portalOrigins.client;
    if (clientOrigin) {
      window.location.assign(
        `${clientOrigin}/?auth=signin&returnUrl=${encodeURIComponent(window.location.href)}`,
      );
    }
    return false;
  }
};
