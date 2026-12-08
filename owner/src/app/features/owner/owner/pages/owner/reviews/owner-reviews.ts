import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Star } from 'lucide-angular';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-reviews',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './owner-reviews.html',
  styleUrl: './owner-reviews.css',
})
export class OwnerReviews {
  readonly owner = inject(Owner);
  readonly Star = Star;
}
