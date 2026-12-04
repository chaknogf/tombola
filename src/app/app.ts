import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TombolaComponent } from './tombola.component';

@Component({
  selector: 'app-root',
  imports: [TombolaComponent],
  template: '<app-tombola />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
