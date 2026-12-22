import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = signal<ToastItem[]>([]);

  show(type: ToastType, title: string, message: string, duration = 4500): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, type, title, message, duration }]);

    if (duration > 0) {
      const timer = setTimeout(() => this.dismiss(id), duration);
      this.timers.set(id, timer);
    }
  }

  success(message: string, title = 'Saved successfully', duration = 2000): void {
    this.show('success', title, message, duration);
  }

  warning(message: string, title = 'Check this', duration = 2500): void {
    this.show('warning', title, message, duration);
  }

  error(message: string, title = 'Something went wrong', duration = 2500): void {
    this.show('error', title, message, duration);
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toasts.update((list) => list.filter((item) => item.id !== id));
  }
}
