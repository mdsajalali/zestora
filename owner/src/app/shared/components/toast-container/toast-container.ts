import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Check, AlertTriangle, XCircle, X } from 'lucide-angular';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  styles: [
    `
      @keyframes toastSlideUp {
        0% {
          opacity: 0;
          transform: translateY(18px) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @keyframes toastProgressBar {
        0% {
          transform: scaleX(0);
        }
        100% {
          transform: scaleX(1);
        }
      }

      .toast-enter {
        animation: toastSlideUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      .toast-progress {
        transform-origin: left center;
        animation-name: toastProgressBar;
        animation-timing-function: linear;
        animation-fill-mode: forwards;
      }
    `,
  ],
  template: `
    <div
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] flex flex-col-reverse gap-3 w-[calc(100vw-2rem)] max-w-md pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [attr.role]="toast.type === 'error' ? 'alert' : 'status'"
          class="toast-enter pointer-events-auto relative overflow-hidden rounded-2xl border px-4 py-3.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.55)] backdrop-blur-xl flex items-start gap-3"
          [ngClass]="{
            'bg-[#052413]/95 border-[#166534]/75': toast.type === 'success',
            'bg-[#281d05]/95 border-[#854d0e]/75': toast.type === 'warning',
            'bg-[#2c090b]/95 border-[#991b1b]/75': toast.type === 'error'
          }"
        >
          <!-- Animated Top Border (Left to Right) -->
          @if (toast.duration > 0) {
            <span
              class="toast-progress absolute top-0 left-0 right-0 h-[3px]"
              [style.animationDuration.ms]="toast.duration"
              [ngClass]="{
                'bg-linear-to-r from-[#22c55e] via-[#4ade80] to-[#16a34a]': toast.type === 'success',
                'bg-linear-to-r from-[#eab308] via-[#facc15] to-[#ca8a04]': toast.type === 'warning',
                'bg-linear-to-r from-[#ef4444] via-[#f87171] to-[#dc2626]': toast.type === 'error'
              }"
              aria-hidden="true"
            ></span>
          }

          <span
            class="mt-0.5 shrink-0 flex h-7 w-7 items-center justify-center rounded-full"
            [ngClass]="{
              'bg-[#22c55e]/15 text-[#22c55e]': toast.type === 'success',
              'bg-[#eab308]/15 text-[#eab308]': toast.type === 'warning',
              'bg-[#ef4444]/15 text-[#ef4444]': toast.type === 'error'
            }"
          >
            @if (toast.type === 'success') {
              <lucide-icon [img]="Check" class="w-4 h-4 stroke-[2.25]"></lucide-icon>
            } @else if (toast.type === 'warning') {
              <lucide-icon [img]="AlertTriangle" class="w-4 h-4 stroke-[2]"></lucide-icon>
            } @else {
              <lucide-icon [img]="XCircle" class="w-4 h-4 stroke-[2]"></lucide-icon>
            }
          </span>

          <div class="flex-1 min-w-0 space-y-0.5 pt-0.5">
            <p
              class="text-sm font-semibold leading-snug tracking-tight"
              [ngClass]="{
                'text-[#4ade80]': toast.type === 'success',
                'text-[#facc15]': toast.type === 'warning',
                'text-[#f87171]': toast.type === 'error'
              }"
            >
              {{ toast.title }}
            </p>
            <p class="text-xs font-medium text-white/90 leading-relaxed break-words">
              {{ toast.message }}
            </p>
          </div>

          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
            class="shrink-0 p-1 rounded-lg transition-all hover:bg-white/10 opacity-75 hover:opacity-100 cursor-pointer"
            [ngClass]="{
              'text-[#4ade80]': toast.type === 'success',
              'text-[#facc15]': toast.type === 'warning',
              'text-[#f87171]': toast.type === 'error'
            }"
          >
            <lucide-icon [img]="X" class="w-4 h-4"></lucide-icon>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  readonly toastService = inject(ToastService);
  readonly Check = Check;
  readonly AlertTriangle = AlertTriangle;
  readonly XCircle = XCircle;
  readonly X = X;
}
