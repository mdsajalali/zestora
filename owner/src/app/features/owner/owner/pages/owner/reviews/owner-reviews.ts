import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Star, Search, X } from 'lucide-angular';
import { Pagination } from '../../../../../../shared/components/pagination/pagination';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, Pagination],
  templateUrl: './owner-reviews.html',
  styleUrl: './owner-reviews.css',
})
export class OwnerReviews implements OnInit {
  readonly owner = inject(Owner);
  readonly Star = Star;
  readonly Search = Search;
  readonly X = X;
  readonly ratingOptions: (number | 'all')[] = ['all', 5, 4, 3, 2, 1];

  ngOnInit(): void {
    this.owner.fetchOwnerReviews();
  }
}
