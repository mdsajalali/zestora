import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../../../../shared/services/api-service';
import { ToastService } from '../../../../shared/services/toast.service';
import { User } from '../../../../shared/models/user';
import { RouterLink } from '@angular/router';
import { UserStateService } from '../../../../shared/services/user-state.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly userState = inject(UserStateService);
  private readonly toast = inject(ToastService);

  user = signal<User | null>(null);
  loading = signal<boolean>(true);
  errorMessage = signal<string>('');
  saving = signal<boolean>(false);
  updateErrorMessage = signal<string>('');
  updateSuccessMessage = signal<string>('');
  profileImagePreview = signal<string | null>(null);
  readonly profileForm: FormGroup = this.formBuilder.group({
    phone: [''],
  });
  selectedProfileImage: File | null = null;
  readonly ownerPortalUrl = environment.portalOrigins.owner;

  ngOnInit(): void {
    this.fetchProfile();
  }

  private fetchProfile(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.apiService.GET<User | { data: User }>('/auth/me')
      .then(response => {
        const source = response.data as User | { data: User };
        const profile = 'data' in source ? source.data : source;
        this.user.set(profile);
        this.userState.user.set(profile);
        this.profileForm.patchValue({ phone: profile.phone ?? '' });
        this.profileForm.markAsPristine();
      })
      .catch(error => {
        console.error('Error fetching profile:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to load profile');
      })
      .finally(() => this.loading.set(false));
  }

  onProfileImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.updateErrorMessage.set('');
    this.updateSuccessMessage.set('');

    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!supportedTypes.includes(file.type)) {
      this.updateErrorMessage.set('Choose a JPG, PNG, WEBP, or GIF image.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.updateErrorMessage.set('Image must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.clearImagePreview();
    this.selectedProfileImage = file;
    this.profileImagePreview.set(URL.createObjectURL(file));
  }

  saveProfile(): void {
    if (this.saving() || !this.user()) return;

    this.updateErrorMessage.set('');
    this.updateSuccessMessage.set('');

    const formData = new FormData();
    formData.append('phone', this.profileForm.get('phone')?.value ?? '');
    if (this.selectedProfileImage) {
      formData.append('profileImage', this.selectedProfileImage);
    }

    this.saving.set(true);
    this.apiService.PUT<User | { data: User }>('/auth/me', formData)
      .then((response) => {
        const source = response.data;
        const updatedProfile = 'data' in source ? source.data : source;
        this.user.set(updatedProfile);
        this.userState.user.set(updatedProfile);
        this.profileForm.patchValue({ phone: updatedProfile.phone ?? '' });
        this.profileForm.markAsPristine();
        this.selectedProfileImage = null;
        this.clearImagePreview();
        this.updateSuccessMessage.set('Profile updated successfully.');
        this.toast.success('Your changes have been saved.', 'Saved successfully');
      })
      .catch((error) => {
        console.error('Error updating profile:', error);
        const message = error?.response?.data?.message || 'Failed to update profile.';
        this.updateErrorMessage.set(message);
        this.toast.error(message, 'Update failed');
      })
      .finally(() => this.saving.set(false));
  }

  profileImageSource(profile: User): string {
    return this.profileImagePreview()
      || profile.profileImage
      || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=ffe2b8&color=4a2a10&bold=true`;
  }

  ngOnDestroy(): void {
    this.clearImagePreview();
  }

  private clearImagePreview(): void {
    const preview = this.profileImagePreview();
    if (preview) URL.revokeObjectURL(preview);
    this.profileImagePreview.set(null);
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
