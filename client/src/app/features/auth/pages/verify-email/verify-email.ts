import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ArrowLeft,
  Clock,
  LucideAngularModule,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-angular';
import { environment } from '../../../../../environments/environment';
import { ApiService } from '../../../../shared/services/api-service';
import { ToastService } from '../../../../shared/services/toast.service';
import { UserStateService } from '../../../../shared/services/user-state.service';
import { User } from '../../../../shared/models/user';

interface VerifyEmailOtpResponse {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  role: 'user' | 'owner' | 'admin';
  isEmailVerified: boolean;
  token: string;
  createdAt?: string;
  updatedAt?: string;
}

@Component({
  selector: 'app-verify-email',
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, RouterLink],
  templateUrl: './verify-email.html',
})
export class VerifyEmail implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private apiService = inject(ApiService);
  private toast = inject(ToastService);
  private userState = inject(UserStateService);

  readonly Mail = Mail;
  readonly ShieldCheck = ShieldCheck;
  readonly Clock = Clock;
  readonly RefreshCw = RefreshCw;
  readonly ArrowLeft = ArrowLeft;

  readonly isVerifying = signal(false);
  readonly isResending = signal(false);
  readonly resendCooldown = signal(0);
  readonly forceOwner = signal(false);
  readonly emailLocked = signal(false);
  readonly otpIndices = [0, 1, 2, 3, 4, 5];
  readonly otpDigits = signal<string[]>(['', '', '', '', '', '']);
  readonly otpInputs = viewChildren<ElementRef<HTMLInputElement>>('otpBox');

  verifyForm: FormGroup;
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.verifyForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    });
  }

  ngOnInit(): void {
    const emailParam = (this.route.snapshot.queryParamMap.get('email') || '').trim().toLowerCase();
    const forceOwnerParam = this.route.snapshot.queryParamMap.get('forceOwner');

    if (forceOwnerParam === '1' || forceOwnerParam === 'true') {
      this.forceOwner.set(true);
    }

    if (emailParam) {
      this.verifyForm.patchValue({ email: emailParam });
      this.emailLocked.set(true);
      this.startResendCooldown(60);
    }
  }

  ngOnDestroy(): void {
    this.clearCooldownTimer();
  }

  onDigitInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const rawDigits = input.value.replace(/\D/g, '');

    if (rawDigits.length > 1) {
      this.fillDigitsFrom(rawDigits.length >= 6 ? 0 : index, rawDigits);
      return;
    }

    const digit = rawDigits.slice(-1);
    input.value = digit;
    const next = [...this.otpDigits()];
    next[index] = digit;
    this.updateOtpState(next);

    if (digit && index < 5) {
      this.focusOtpBox(index + 1);
    }
  }

  onDigitKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      const current = this.otpDigits()[index];
      if (!current && index > 0) {
        event.preventDefault();
        const next = [...this.otpDigits()];
        next[index - 1] = '';
        this.updateOtpState(next);
        this.focusOtpBox(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      this.focusOtpBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      this.focusOtpBox(index + 1);
    }
  }

  onDigitPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) {
      return;
    }
    this.fillDigitsFrom(0, pasted);
  }

  onDigitFocus(event: FocusEvent): void {
    const input = event.target as HTMLInputElement;
    input.select();
  }

  private fillDigitsFrom(startIndex: number, digits: string): void {
    const next = [...this.otpDigits()];
    let lastFilled = startIndex;
    for (let i = 0; i < digits.length && startIndex + i < 6; i++) {
      next[startIndex + i] = digits[i];
      lastFilled = startIndex + i;
    }
    this.updateOtpState(next);
    const inputs = this.otpInputs();
    next.forEach((val, idx) => {
      const el = inputs[idx]?.nativeElement;
      if (el) {
        el.value = val;
      }
    });
    this.focusOtpBox(Math.min(lastFilled + (lastFilled < 5 ? 1 : 0), 5));
  }

  private updateOtpState(digits: string[]): void {
    this.otpDigits.set(digits);
    const joined = digits.join('');
    const otpControl = this.verifyForm.get('otp');
    otpControl?.setValue(joined);
    otpControl?.markAsDirty();
  }

  private focusOtpBox(index: number): void {
    const el = this.otpInputs()[index]?.nativeElement;
    if (el) {
      el.focus();
      el.select();
    }
  }

  private clearOtpBoxes(): void {
    this.otpDigits.set(['', '', '', '', '', '']);
    this.verifyForm.get('otp')?.reset('');
    this.otpInputs().forEach((ref) => {
      ref.nativeElement.value = '';
    });
    this.focusOtpBox(0);
  }

  unlockEmail(): void {
    this.emailLocked.set(false);
  }

  onSubmit(): void {
    if (this.isVerifying()) {
      return;
    }

    if (this.verifyForm.invalid) {
      this.verifyForm.markAllAsTouched();
      this.toast.warning('Enter your email and the 6-digit verification code.', 'Check this');
      return;
    }

    const email = String(this.verifyForm.get('email')?.value ?? '').trim().toLowerCase();
    const otp = String(this.verifyForm.get('otp')?.value ?? '').trim();

    this.isVerifying.set(true);

    this.apiService
      .POST<VerifyEmailOtpResponse>('/auth/verify-email-otp', { email, otp })
      .then(async (response) => {
        const data = response.data;

        if (data.token) {
          localStorage.setItem('accessToken', data.token);
        }
        if (data.role) {
          localStorage.setItem('userRole', data.role);
        }

        const verifiedUser: User = {
          _id: data._id,
          name: data.name,
          email: data.email,
          phone: data.phone,
          profileImage: data.profileImage,
          role: data.role,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
        this.userState.user.set(verifiedUser);

        this.toast.success(
          `Welcome to Zestora, ${data.name || 'Guest'}!`,
          'Email verified',
        );

        if (this.forceOwner()) {
          if (data.role !== 'owner') {
            const ownerResponse = await this.apiService.POST<{ role: string }>(
              '/auth/become-owner',
              {},
            );
            localStorage.setItem('userRole', ownerResponse.data.role);
          }
          await this.redirectToPortal('owner');
          return;
        }

        if (data.role === 'owner' || data.role === 'admin') {
          await this.redirectToPortal(data.role);
          return;
        }

        const returnUrl = sessionStorage.getItem('returnUrl');
        sessionStorage.removeItem('returnUrl');

        if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
          await this.router.navigateByUrl(returnUrl);
        } else {
          await this.router.navigate(['/restaurants']);
        }
      })
      .catch((error) => {
        const message =
          error?.response?.data?.message ||
          'Unable to verify your code right now. Please check the digits and try again.';
        this.toast.error(message, 'Verification failed');
      })
      .finally(() => this.isVerifying.set(false));
  }

  onResendCode(): void {
    if (this.isResending() || this.resendCooldown() > 0) {
      return;
    }

    const emailControl = this.verifyForm.get('email');
    if (!emailControl || emailControl.invalid) {
      emailControl?.markAsTouched();
      this.toast.warning('Enter a valid email address to resend your code.', 'Check this');
      return;
    }

    const email = String(emailControl.value ?? '').trim().toLowerCase();
    this.isResending.set(true);

    this.apiService
      .POST<{ message: string }>('/auth/resend-verification-otp', { email })
      .then((response) => {
        this.clearOtpBoxes();
        this.startResendCooldown(60);
        this.toast.success(
          response.data?.message || 'A fresh 6-digit code has been sent to your email.',
          'Code sent',
        );
      })
      .catch((error) => {
        const message =
          error?.response?.data?.message ||
          'Unable to resend a verification code right now. Please try again.';
        this.toast.error(message, 'Resend failed');
      })
      .finally(() => this.isResending.set(false));
  }

  private startResendCooldown(seconds: number): void {
    this.clearCooldownTimer();
    this.resendCooldown.set(seconds);
    this.cooldownTimer = setInterval(() => {
      const next = this.resendCooldown() - 1;
      if (next <= 0) {
        this.resendCooldown.set(0);
        this.clearCooldownTimer();
      } else {
        this.resendCooldown.set(next);
      }
    }, 1000);
  }

  private clearCooldownTimer(): void {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private async redirectToPortal(role: 'owner' | 'admin'): Promise<void> {
    const destination = environment.portalOrigins[role];
    if (!destination) {
      this.toast.error(
        `The ${role} portal URL is not configured for this environment.`,
        'Redirect unavailable',
      );
      await this.router.navigate(['/']);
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
      const response = await this.apiService.POST<{ code: string }>('/auth/portal-handoff', {
        role,
      });
      if (!/^[a-f0-9]{64}$/.test(response.data.code)) {
        throw new Error('The server returned an invalid portal handoff code.');
      }

      sessionStorage.removeItem('returnUrl');
      target.hash = `portalHandoff=${response.data.code}`;
      window.location.assign(target.href);
    } catch (error: any) {
      console.error('Unable to create portal sign-in handoff:', error);
      const message =
        error?.response?.data?.message || 'Unable to open your portal. Please try again.';
      this.toast.error(message, 'Portal redirect failed');
    }
  }
}
