
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import axios, { AxiosRequestConfig } from 'axios';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly globalApi = environment.globalApi;

  private readonly axiosInstance = axios.create({
    baseURL: this.globalApi,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // API Headers
  private get apiHeader(): AxiosRequestConfig {
    const token = localStorage.getItem('accessToken');

    return {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    };
  }

  // HTTP GET Method
  GET = <T>(endpoint: string) => {
    return this.axiosInstance.get<T>(endpoint, this.apiHeader);
  };

  // HTTP POST Method
  POST = <T>(endpoint: string, payload: unknown) => {
    if (payload instanceof FormData) {
      return this.axiosInstance.post<T>(endpoint, payload, {
        headers: {
          Authorization: localStorage.getItem('accessToken')
            ? `Bearer ${localStorage.getItem('accessToken')}`
            : '',
          'Content-Type': 'multipart/form-data',
        },
      });
    }
    return this.axiosInstance.post<T>(
      endpoint,
      payload,
      this.apiHeader
    );
  };

  // HTTP PUT Method
  PUT = <T>(endpoint: string, payload: unknown) => {
    if (payload instanceof FormData) {
      return this.axiosInstance.put<T>(endpoint, payload, {
        headers: {
          Authorization: localStorage.getItem('accessToken')
            ? `Bearer ${localStorage.getItem('accessToken')}`
            : '',
          'Content-Type': 'multipart/form-data',
        },
      });
    }
    return this.axiosInstance.put<T>(
      endpoint,
      payload,
      this.apiHeader
    );
  };

  // HTTP PATCH Method
  PATCH = <T>(endpoint: string, payload: unknown) => {
    return this.axiosInstance.patch<T>(
      endpoint,
      payload,
      this.apiHeader
    );
  };

  // HTTP DELETE Method
  DELETE = <T>(endpoint: string) => {
    return this.axiosInstance.delete<T>(
      endpoint,
      this.apiHeader
    );
  };
}
