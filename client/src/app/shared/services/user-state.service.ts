import { Injectable, signal } from '@angular/core';
import { User } from '../models/user';

@Injectable({
  providedIn: 'root',
})
export class UserStateService {
  readonly user = signal<User | null>(null);
}
