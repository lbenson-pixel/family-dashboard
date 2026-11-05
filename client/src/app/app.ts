import { Component, signal } from '@angular/core';
import { ChoresListComponent } from './chores-list/chores-list.component';

@Component({
  imports: [ChoresListComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('client');
}