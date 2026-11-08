import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, CheckCircle2, Utensils } from 'lucide-angular';

@Component({
  selector: 'app-premium-membership',
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './premium-membership.html',
  styleUrl: './premium-membership.css',
})
export class PremiumMembership {
  readonly CheckCircle2 = CheckCircle2;
  readonly Utensils = Utensils;
}
