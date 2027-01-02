import {
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  AbstractControl,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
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
  Store,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-angular';

import { ApiService } from '../../services/api-service';
import { ToastService } from '../../services/toast.service';
import { UserStateService } from '../../services/user-state.service';
import { User as UserModel } from '../../models/user';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../../environments/environment';

const passwordConfirmationValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null =>
  control.get('password')?.value === control.get('confirmPassword')?.value
    ? null
    : { passwordsDoNotMatch: true };

const optionalPhoneValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const raw = String(control.value ?? '').trim();
  if (!raw) return null;
  if (!/^\+?[\d\s\-()]+$/.test(raw)) {
    return { invalidPhone: true };
  }
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? null : { invalidPhone: true };
};

const nonBlankValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();
  return value.length >= 2 ? null : { minlength: true };
};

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
  private toast = inject(ToastService);
  private userState = inject(UserStateService);
  private router = inject(Router);

  readonly X = X;
  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly User = User;
  readonly Phone = Phone;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly ArrowLeft = ArrowLeft;

  activeTab = signal<'signin' | 'signup' | 'forgot'>('signin');
  readonly showSignInPassword = signal(false);
  readonly showSignUpPassword = signal(false);
  readonly isSigningIn = signal(false);
  readonly isSigningUp = signal(false);
  readonly signInError = signal('');
  readonly signUpError = signal('');
  readonly isSendingPasswordReset = signal(false);
  readonly isVerifyingPasswordResetOtp = signal(false);
  readonly isUpdatingPassword = signal(false);
  readonly passwordResetMessage = signal('');
  readonly passwordResetError = signal('');
  readonly passwordResetStep = signal<'email' | 'otp' | 'password' | 'complete'>('email');
  readonly passwordResetEmail = signal('');
  readonly passwordResetToken = signal('');
  readonly showResetPassword = signal(false);
  readonly showConfirmResetPassword = signal(false);

  signInForm: FormGroup;
  signUpForm: FormGroup;
  forgotPasswordForm: FormGroup;
  passwordResetOtpForm: FormGroup;
  newPasswordForm: FormGroup;

  // Demo accounts for login
  readonly demoAccounts = [
    { label: 'Diner', hint: 'Book tables', email: 'user@gmail.com', icon: User },
    { label: 'Owner', hint: 'Manage venue', email: 'owner@gmail.com', icon: Store },
    { label: 'Admin', hint: 'Full console', email: 'admin@gmail.com', icon: ShieldCheck },
  ];

  constructor(private fb: FormBuilder) {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    this.signUpForm = this.fb.group({
      fullName: ['', [Validators.required, nonBlankValidator]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [optionalPhoneValidator]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      isRestaurantOwner: [false],
    });

    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
    this.passwordResetOtpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
    this.newPasswordForm = this.fb.group(
      {
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: passwordConfirmationValidator },
    );
  }

  fillDemoLogin(email: string): void {
    this.signInError.set('');
    this.signInForm.setValue({ email, password: email });
  }

  // Update active tab when modal opens or tab is clicked
  ngOnChanges(): void {
    if (this.isOpen()) {
      this.activeTab.set(this.initialMode());
      this.signInError.set('');
      this.signUpError.set('');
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
    this.forgotPasswordForm.reset({ email: '' });
    this.passwordResetOtpForm.reset({ otp: '' });
    this.newPasswordForm.reset({ password: '', confirmPassword: '' });
    this.showSignInPassword.set(false);
    this.showSignUpPassword.set(false);
    this.signInError.set('');
    this.signUpError.set('');
    this.resetPasswordFlow();
  }

  toggleSignInPassword(): void {
    this.showSignInPassword.update((visible) => !visible);
  }

  toggleSignUpPassword(): void {
    this.showSignUpPassword.update((visible) => !visible);
  }

  // Switch between Sign In and Sign Up
  switchTab(tab: 'signin' | 'signup' | 'forgot'): void {
    this.signInError.set('');
    this.signUpError.set('');
    if (tab === 'forgot') {
      this.resetPasswordFlow();
      this.forgotPasswordForm.reset({
        email: this.signInForm.get('email')?.value ?? '',
      });
    } else if (this.activeTab() === 'forgot') {
      if (tab === 'signin' && this.passwordResetStep() === 'complete') {
        this.signInForm.patchValue({ email: this.passwordResetEmail() });
      }
      this.resetPasswordFlow();
    }
    this.activeTab.set(tab);
  }

  private resetPasswordFlow(): void {
    this.passwordResetStep.set('email');
    this.passwordResetEmail.set('');
    this.passwordResetToken.set('');
    this.passwordResetMessage.set('');
    this.passwordResetError.set('');
    this.passwordResetOtpForm.reset({ otp: '' });
    this.newPasswordForm.reset({ password: '', confirmPassword: '' });
    this.showResetPassword.set(false);
    this.showConfirmResetPassword.set(false);
  }

  onForgotPasswordSubmit(): void {
    if (this.isSendingPasswordReset() || this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    const email = String(this.forgotPasswordForm.get('email')?.value ?? '').trim().toLowerCase();
    this.passwordResetEmail.set(email);
    this.requestPasswordResetOtp(email);
  }

  resendPasswordResetOtp(): void {
    if (!this.isSendingPasswordReset() && this.passwordResetEmail()) {
      this.requestPasswordResetOtp(this.passwordResetEmail());
    }
  }

  editPasswordResetEmail(): void {
    this.passwordResetStep.set('email');
    this.passwordResetMessage.set('');
    this.passwordResetError.set('');
    this.passwordResetOtpForm.reset({ otp: '' });
  }

  toggleResetPassword(): void {
    this.showResetPassword.update(visible => !visible);
  }

  toggleConfirmResetPassword(): void {
    this.showConfirmResetPassword.update(visible => !visible);
  }

  private requestPasswordResetOtp(email: string): void {
    this.isSendingPasswordReset.set(true);
    this.passwordResetMessage.set('');
    this.passwordResetError.set('');

    this.apiService.POST<{ message: string }>('/auth/forgot-password', { email })
      .then(response => {
        this.passwordResetMessage.set(response.data.message);
        this.passwordResetOtpForm.reset({ otp: '' });
        this.passwordResetStep.set('otp');
      })
      .catch(error => {
        this.passwordResetError.set(
          error.response?.data?.message ?? 'Unable to send a verification code right now. Please try again.',
        );
      })
      .finally(() => this.isSendingPasswordReset.set(false));
  }

  onVerifyPasswordResetOtp(): void {
    if (this.isVerifyingPasswordResetOtp() || this.passwordResetOtpForm.invalid) {
      this.passwordResetOtpForm.markAllAsTouched();
      return;
    }

    this.isVerifyingPasswordResetOtp.set(true);
    this.passwordResetMessage.set('');
    this.passwordResetError.set('');
    this.apiService.POST<{ resetToken: string }>('/auth/verify-password-reset-otp', {
      email: this.passwordResetEmail(),
      otp: this.passwordResetOtpForm.get('otp')?.value,
    })
      .then(response => {
        if (!response.data.resetToken) {
          throw new Error('The server did not return a password reset authorization.');
        }
        this.passwordResetToken.set(response.data.resetToken);
        this.passwordResetStep.set('password');
      })
      .catch(error => {
        this.passwordResetError.set(
          error.response?.data?.message ?? 'Unable to verify the code right now. Please try again.',
        );
      })
      .finally(() => this.isVerifyingPasswordResetOtp.set(false));
  }

  onResetPasswordSubmit(): void {
    if (this.isUpdatingPassword() || this.newPasswordForm.invalid) {
      this.newPasswordForm.markAllAsTouched();
      return;
    }
    if (!this.passwordResetToken()) {
      this.passwordResetError.set('Verify your email code before choosing a new password.');
      this.passwordResetStep.set('otp');
      return;
    }

    this.isUpdatingPassword.set(true);
    this.passwordResetMessage.set('');
    this.passwordResetError.set('');
    this.apiService.POST<{ message: string }>('/auth/reset-password', {
      resetToken: this.passwordResetToken(),
      password: this.newPasswordForm.get('password')?.value,
    })
      .then(response => {
        this.passwordResetToken.set('');
        this.passwordResetStep.set('complete');
        this.passwordResetMessage.set(response.data.message);
        this.toast.success(response.data.message || 'Your password has been updated.', 'Password updated');
      })
      .catch(error => {
        const message = error.response?.data?.message ?? 'Unable to update your password right now. Please try again.';
        this.passwordResetError.set(message);
        this.toast.error(message, 'Password reset failed');
      })
      .finally(() => this.isUpdatingPassword.set(false));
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
      this.toast.warning('Please enter a valid email and password.', 'Check this');
      return;
    }

    const payload = this.signInForm.getRawValue();
    this.isSigningIn.set(true);

    this.apiService.POST('/auth/login', payload)
      .then(async (response: any) => {
        // Save authentication token
        const token = response.data.token;

        if (token) {
          localStorage.setItem('accessToken', token);
        }
        if (response.data.role) {
          localStorage.setItem('userRole', response.data.role);
        }

        if (response.data._id) {
          const signedInUser: UserModel = {
            _id: response.data._id,
            name: response.data.name || '',
            email: response.data.email || payload.email,
            phone: response.data.phone,
            profileImage: response.data.profileImage,
            role: response.data.role || 'user',
            createdAt: response.data.createdAt || new Date().toISOString(),
            updatedAt: response.data.updatedAt || new Date().toISOString(),
          };
          this.userState.user.set(signedInUser);
        }

        this.toast.success(
          `Welcome back, ${response.data.name || 'Guest'}!`,
          'Signed in successfully',
        );

        if (this.forceOwner()) {
          if (response.data.role !== 'owner') {
            const ownerResponse = await this.apiService.POST<{ role: string }>(
              '/auth/become-owner',
              {},
            );
            localStorage.setItem('userRole', ownerResponse.data.role);
          }
          await this.redirectToPortal('owner');
          return;
        }
        if (response.data.role === 'owner' || response.data.role === 'admin') {
          await this.redirectToPortal(response.data.role);
        } else {
          this.authenticated.emit();
          sessionStorage.removeItem('returnUrl');
        }
      })
      .catch((error) => {
        if (
          error?.response?.status === 403 &&
          error?.response?.data?.requiresEmailVerification
        ) {
          const email = error.response.data.email || payload.email;
          this.toast.warning(
            error.response.data.message || 'Please verify your email to continue.',
            'Email verification required',
          );
          this.close.emit();
          this.router.navigate(['/verify-email'], {
            queryParams: {
              email,
              ...(this.forceOwner() ? { forceOwner: '1' } : {}),
            },
          });
          return;
        }
        const message =
          error.response?.data?.message || 'Unable to sign in. Please check your details and try again.';
        this.signInError.set(message);
        this.toast.error(message, 'Sign in failed');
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
      this.toast.warning('Some fields may need your attention.', 'Check this');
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
    this.signUpError.set('');

    this.apiService.POST('/auth/register', payload)
      .then(async (response: any) => {
        if (response.data?.requiresEmailVerification) {
          const email = response.data.email || formValue.email;
          this.toast.success(
            response.data.message || 'We sent a 6-digit verification code to your email.',
            'Verify your email',
          );
          this.close.emit();
          await this.router.navigate(['/verify-email'], {
            queryParams: {
              email,
              ...(this.forceOwner() ? { forceOwner: '1' } : {}),
            },
          });
          return;
        }

        if (response.data.token) {
          localStorage.setItem('accessToken', response.data.token);
        }
        if (response.data.role) {
          localStorage.setItem('userRole', response.data.role);
        }

        if (this.forceOwner() && response.data.role === 'owner') {
          await this.redirectToPortal('owner');
          return;
        }

        if (response.data.role === 'owner' || response.data.role === 'admin') {
          await this.redirectToPortal(response.data.role);
          return;
        }

        // Automatically populate Login form
        this.signInForm.patchValue({
          email: formValue.email,
          password: formValue.password,
        });

        this.toast.success('Your account has been created. Sign in to continue.', 'Account created');
        // Switch to Login tab
        this.activeTab.set('signin');
      })
      .catch((error) => {
        const message = error.response?.data?.message || 'Unable to create your account. Please try again.';
        if (this.forceOwner() && message.toLowerCase().includes('already exists')) {
          this.signInForm.patchValue({ email: formValue.email });
          this.activeTab.set('signin');
          const notice =
            'An account already uses this email. Sign in with it to continue your restaurant owner application.';
          this.signInError.set(notice);
          this.toast.warning(notice, 'Account already exists');
          return;
        }
        this.signUpError.set(message);
        this.toast.error(message, 'Registration failed');
      })
      .finally(() => this.isSigningUp.set(false));
  }

  private async redirectToPortal(role: 'owner' | 'admin'): Promise<void> {
    const destination = environment.portalOrigins[role];
    if (!destination) {
      const message = `The ${role} portal URL is not configured for this environment.`;
      this.signInError.set(message);
      this.signUpError.set(message);
      return;
    }

    const target = new URL(destination);
    const returnUrl = sessionStorage.getItem('returnUrl');
    if (returnUrl) {
      try {
        const returnTarget = new URL(returnUrl);
        if (returnTarget.origin === target.origin) {
          target.pathname = returnTarget.pathname;
          target.search = returnTarget.search;
        }
      } catch {
        console.warn('Ignoring an invalid portal return URL.');
      }
    }

    if (!environment.production) {
      sessionStorage.removeItem('returnUrl');
      window.location.assign(target.href);
      return;
    }

    try {
      const response = await this.apiService.POST<{ code: string }>(
        '/auth/portal-handoff',
        { role },
      );
      if (!/^[a-f0-9]{64}$/.test(response.data.code)) {
        throw new Error('The server returned an invalid portal handoff code.');
      }

      sessionStorage.removeItem('returnUrl');
      target.hash = `portalHandoff=${response.data.code}`;
      window.location.assign(target.href);
    } catch (error: any) {
      console.error('Unable to create portal sign-in handoff:', error);
      const message = error?.response?.data?.message
        || 'Unable to open your portal. Please try again.';
      this.signInError.set(message);
      this.signUpError.set(message);
    }
  }
}