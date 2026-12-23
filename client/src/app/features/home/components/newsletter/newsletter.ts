import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../shared/services/api-service';
import { ToastService } from '../../../../shared/services/toast.service';

interface SubscribeResponse {
  message: string;
  data?: {
    _id: string;
    email: string;
    status: string;
    subscribedAt: string;
    emailSent?: boolean;
  };
}

@Component({
  selector: 'app-newsletter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter.html',
  styleUrls: ['./newsletter.css'],
})
export class Newsletter implements OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly toast = inject(ToastService);
  private feedbackTimer?: ReturnType<typeof setTimeout>;

  email = '';
  isSubmitting = signal(false);
  subscribedMessage = signal('');
  errorMessage = signal('');

  ngOnDestroy(): void {
    this.clearFeedbackTimer();
  }

  private clearFeedbackTimer(): void {
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = undefined;
    }
  }

  private scheduleAutoHide(durationMs = 5000): void {
    this.clearFeedbackTimer();
    this.feedbackTimer = setTimeout(() => {
      this.subscribedMessage.set('');
      this.errorMessage.set('');
      this.feedbackTimer = undefined;
    }, durationMs);
  }

  onSubscribe(event: Event): void {
    event.preventDefault();
    if (this.isSubmitting()) return;

    this.clearFeedbackTimer();

    const trimmed = this.email.trim().toLowerCase();
    if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(trimmed)) {
      this.errorMessage.set('Please enter a valid email address.');
      this.subscribedMessage.set('');
      this.toast.warning('Please enter a valid email address.', 'Check this');
      this.scheduleAutoHide(5000);
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    this.subscribedMessage.set('');

    this.apiService
      .POST<SubscribeResponse>('/newsletter/subscribe', { email: trimmed })
      .then((response) => {
        const message =
          response.data?.message ||
          `Welcome to the Culinary Inner Circle! A confirmation email has been sent to ${trimmed}.`;
        this.subscribedMessage.set(message);
        this.toast.success(message, 'Subscribed');
        this.email = '';
        this.scheduleAutoHide(5000);
      })
      .catch((error) => {
        const serverMessage = error?.response?.data?.message;
        const message = serverMessage || 'Unable to subscribe right now. Please try again later.';
        this.errorMessage.set(message);
        this.toast.error(message, 'Subscription failed');
        this.scheduleAutoHide(5000);
      })
      .finally(() => {
        this.isSubmitting.set(false);
      });
  }
}
