
import {
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';

import {
  LucideAngularModule,
  X,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
} from 'lucide-angular';

import { ApiService } from '../../services/api-service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-modal',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideAngularModule,
    RouterLink
  ],
  templateUrl: './auth-modal.html',
})
export class AuthModal {
  readonly isOpen = input<boolean>(false);
  readonly initialMode = input<'signin' | 'signup'>('signin');
  readonly forceOwner = input<boolean>(false);
  readonly close = output<void>();
  readonly authenticated = output<void>();

  private apiService = inject(ApiService);

  readonly X = X;
  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly User = User;
  readonly Phone = Phone;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;

  activeTab = signal<'signin' | 'signup'>('signin');
  readonly showSignInPassword = signal(false);
  readonly showSignUpPassword = signal(false);
  readonly isSigningIn = signal(false);
  readonly isSigningUp = signal(false);

  signInForm: FormGroup;
  signUpForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    this.signUpForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      isRestaurantOwner: [false],
    });
  }

  // Update active tab when modal opens or tab is clicked
  ngOnChanges(): void {
    if (this.isOpen()) {
      this.activeTab.set(this.initialMode());
      if (this.forceOwner()) {
        this.signUpForm.patchValue({ isRestaurantOwner: true });
      }
    } else {
      this.resetForms();
    }
  }

  private resetForms(): void {
    this.signInForm.reset({ email: '', password: '' });
    this.signUpForm.reset({
      fullName: '',
      email: '',
      phone: '',
      password: '',
      isRestaurantOwner: false,
    });
    this.showSignInPassword.set(false);
    this.showSignUpPassword.set(false);
  }

  toggleSignInPassword(): void {
    this.showSignInPassword.update((visible) => !visible);
  }

  toggleSignUpPassword(): void {
    this.showSignUpPassword.update((visible) => !visible);
  }

  // Switch between Sign In and Sign Up
  switchTab(tab: 'signin' | 'signup'): void {
    this.activeTab.set(tab);
  }

  // Close modal
  closeModal(): void {
    this.close.emit();
  }

  // Sign In API
  onSignInSubmit(): void {
    if (this.isSigningIn()) {
      return;
    }

    if (this.signInForm.invalid) {
      this.signInForm.markAllAsTouched();
      return;
    }

    const payload = this.signInForm.getRawValue();
    this.isSigningIn.set(true);

    this.apiService.POST('/auth/login', payload)
      .then((response: any) => {
        console.log('--- Login Success ---');
        console.log(response.data);

        // Save authentication token
        const token = response.data.token;

        if (token) {
          localStorage.setItem('accessToken', token);
        }
        if (response.data.role) {
          localStorage.setItem('userRole', response.data.role);
        }

        if (this.forceOwner() && response.data.role === 'owner') {
          this.authenticated.emit();
          window.location.href = 'http://localhost:4201';
          return;
        }
        this.authenticated.emit();
      })
      .catch((error) => {
        console.error('--- Login Error ---');
        console.error(error.response?.data || error.message);
      })
      .finally(() => this.isSigningIn.set(false));
  }

  // Sign Up API
  onSignUpSubmit(): void {
    if (this.isSigningUp()) {
      return;
    }

    if (this.signUpForm.invalid) {
      this.signUpForm.markAllAsTouched();
      return;
    }

    const formValue = this.signUpForm.getRawValue();

    const payload = {
      email: formValue.email,
      password: formValue.password,
      name: formValue.fullName,
      phone: formValue.phone,
      role: formValue.isRestaurantOwner ? 'owner' : 'user',
    };
    this.isSigningUp.set(true);

    this.apiService.POST('/auth/register', payload)
      .then((response: any) => {
        console.log('--- Signup Success ---');
        console.log(response.data);

        if (response.data.token) {
          localStorage.setItem('accessToken', response.data.token);
        }
        if (response.data.role) {
          localStorage.setItem('userRole', response.data.role);
        }

        if (this.forceOwner() && response.data.role === 'owner') {
          this.authenticated.emit();
          window.location.href = 'http://localhost:4201';
          return;
        }

        // Automatically populate Login form
        this.signInForm.patchValue({
          email: formValue.email,
          password: formValue.password,
        });

        // Switch to Login tab
        this.activeTab.set('signin');
      })
      .catch((error) => {
        console.error('--- Signup Error ---');
        console.error(error.response?.data || error.message);
      })
      .finally(() => this.isSigningUp.set(false));
  }
}
