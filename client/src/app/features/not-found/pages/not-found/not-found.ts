import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, UtensilsCrossed } from 'lucide-angular';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './not-found.html',
})
export class NotFound {
  readonly UtensilsCrossed = UtensilsCrossed;
}