import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../../../shared/services/api-service';
import { ToastService } from '../../../../../../shared/services/toast.service';
import { Owner, OwnerAccount } from '../owner';

@Component({
  selector: 'app-owner-account-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './owner-account-profile.html',
})
export class OwnerAccountProfile implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly toast = inject(ToastService);
  readonly owner = inject(Owner);

  account = signal<OwnerAccount | null>(null);
  phone = signal('');
  imagePreview = signal('');
  error = signal('');
  message = signal('');
  loading = signal(true);
  saving = signal(false);
  private selectedImage: File | null = null;

  ngOnInit(): void {
    const ownerAccount = this.owner.ownerAccount();
    if (ownerAccount) {
      this.account.set(ownerAccount);
      this.phone.set(ownerAccount.phone ?? '');
      this.loading.set(false);
      return;
    }

    this.apiService.GET<OwnerAccount>('/auth/me')
      .then(response => {
        this.account.set(response.data);
        this.owner.ownerAccount.set(response.data);
        this.phone.set(response.data.phone ?? '');
      })
      .catch(error => {
        console.error('Error fetching owner profile:', error);
        this.error.set(error?.response?.data?.message || 'Unable to load your profile.');
      })
      .finally(() => this.loading.set(false));
  }

  profileInitial(): string {
    return this.account()?.name?.trim().charAt(0).toUpperCase() || 'O';
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      this.error.set('Choose a JPG, PNG, WEBP, or GIF image.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error.set('Profile images must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.error.set('');
    this.message.set('');
    this.selectedImage = file;
    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(String(reader.result));
    reader.readAsDataURL(file);
  }

  saveProfile(): void {
    if (this.saving() || !this.account()) return;

    const formData = new FormData();
    formData.append('phone', this.phone());
    if (this.selectedImage) formData.append('profileImage', this.selectedImage);

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    this.apiService.PUT<OwnerAccount>('/auth/me', formData)
      .then(response => {
        this.account.set(response.data);
        this.owner.ownerAccount.set(response.data);
        this.phone.set(response.data.phone ?? '');
        this.imagePreview.set('');
        this.selectedImage = null;
        this.message.set('Profile updated successfully.');
        this.toast.success('Your changes have been saved.', 'Saved successfully');
      })
      .catch(error => {
        console.error('Error updating owner profile:', error);
        const message = error?.response?.data?.message || 'Unable to update your profile.';
        this.error.set(message);
        this.toast.error(message, 'Update failed');
      })
      .finally(() => this.saving.set(false));
  }
}
