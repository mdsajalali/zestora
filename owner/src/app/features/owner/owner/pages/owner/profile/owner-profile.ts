import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Upload,
  X,
  Store,
  MapPin,
  Clock,
  Image,
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-angular';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './owner-profile.html',
  styleUrl: './owner-profile.css',
})
export class OwnerProfile {
  readonly owner = inject(Owner);
  readonly Upload = Upload;
  readonly X = X;
  readonly Store = Store;
  readonly MapPin = MapPin;
  readonly Clock = Clock;
  readonly Image = Image;
  readonly Sparkles = Sparkles;
  readonly Plus = Plus;
  readonly CheckCircle2 = CheckCircle2;
  readonly AlertCircle = AlertCircle;
}
