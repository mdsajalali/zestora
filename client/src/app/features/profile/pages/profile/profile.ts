import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../../shared/services/api-service';
import { User } from '../../../../shared/models/user';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly apiService = inject(ApiService);

  user = signal<User | null>(null);
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    this.fetchProfile();
  }

  private fetchProfile(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.apiService.GET<User | { data: User }>('/auth/me')
      .then(response => {
        const source = response.data as User | { data: User };
        this.user.set('data' in source ? source.data : source);
      })
      .catch(error => {
        console.error('Error fetching profile:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to load profile');
      })
      .finally(() => this.loading.set(false));
  }

  formatDate(value?: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
}
