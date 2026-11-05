import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-newsletter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter.html',
  styleUrls: ['./newsletter.css'] 
})
export class Newsletter{
  email: string = '';

  onSubscribe(event: Event) {
    event.preventDefault();
    if (this.email) {
      console.log('Subscribed with email:', this.email);
      this.email = '';
    }
  }
}