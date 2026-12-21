import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-newsletter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter.html',
  styleUrls: ['./newsletter.css'],
})
export class Newsletter {
  email = '';
  subscribedMessage = signal('');
  errorMessage = signal('');

  onSubscribe(event: Event): void {
    event.preventDefault();
    const trimmed = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      this.errorMessage.set('Please enter a valid email address.');
      this.subscribedMessage.set('');
      return;
    }

    this.errorMessage.set('');
    this.subscribedMessage.set(
      `Thanks for subscribing! We'll send curated dining updates to ${trimmed}.`,
    );
    this.email = '';
  }
}
