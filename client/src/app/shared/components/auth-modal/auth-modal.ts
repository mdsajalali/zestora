import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { LucideAngularModule, X, Mail, Lock, User, Phone } from 'lucide-angular';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './auth-modal.html',
})
export class AuthModal {
  readonly isOpen = input<boolean>(false);
  readonly initialMode = input<'signin' | 'signup'>('signin');
  readonly close = output<void>();
  isProfile = signal<boolean>(false);

  readonly X = X;
  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly User = User;
  readonly Phone = Phone;

  activeTab = signal<'signin' | 'signup'>('signin');

  signInForm: FormGroup;
  signUpForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.signUpForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      isRestaurantOwner: [false]
    });
  }

  // Update active tab when modal opens or tab is clicked
  ngOnChanges(): void {
    if (this.isOpen()) {
      this.activeTab.set(this.initialMode());
    }
  }

  switchTab(tab: 'signin' | 'signup'): void {
    this.activeTab.set(tab);
  }

  closeModal(): void {
    this.close.emit();
  }

  onSignInSubmit(): void {
    if (this.signInForm.valid) {
      console.log('--- Sign In Form Value ---');
      console.log(this.signInForm.value);
      this.isProfile.set(true);
      localStorage.setItem('isProfile', 'true');
      this.closeModal();
    } else {
      this.signInForm.markAllAsTouched();
    }
  }

  onSignUpSubmit(): void {
    if (this.signUpForm.valid) {
      console.log('--- Sign Up Form Value ---');
      console.log(this.signUpForm.value);
      this.isProfile.set(true);
      localStorage.setItem('isProfile', 'true');
      this.closeModal();
    } else {
      this.signUpForm.markAllAsTouched();
    }
  }
}