import { ChangeDetectionStrategy, Component } from '@angular/core';

import { HomeComponent } from './features/home/home';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HomeComponent],
  template: '<app-home />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
