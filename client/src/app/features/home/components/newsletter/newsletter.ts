import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../shared/services/api-service';

@Component({
  selector: 'app-newsletter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter.html',
  styleUrls: ['./newsletter.css'] 
})
export class Newsletter{
  private readonly api = inject(ApiService);
  email = '';
  loading = signal(false);
  message = signal('');
  error = signal(false);

  onSubscribe(event: Event) {
    event.preventDefault();
    const email = this.email.trim();
    if (!email) return;

    this.loading.set(true);
    this.message.set('');
    this.error.set(false);
    this.api.POST<{ message: string; alreadySubscribed: boolean }>('/newsletter/subscribe', { email })
      .then(response => {
        this.message.set(response.data.message);
        this.error.set(false);
        this.email = '';
      })
      .catch(error => {
        this.message.set(error?.response?.data?.message || 'Unable to subscribe. Please try again.');
        this.error.set(true);
      })
      .finally(() => this.loading.set(false));
  }
}