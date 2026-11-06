import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../auth.service';
import { ChoresListComponent } from '../chores-list/chores-list.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [MatToolbarModule, MatButtonModule, ChoresListComponent],
  template: `
    <mat-toolbar color="primary">
      <span>Family Dashboard</span>
      <span class="spacer"></span>
      <button mat-button (click)="auth.logout()">Log out</button>
    </mat-toolbar>
    <main>
      <app-chores-list />
    </main>
  `,
  styles: `
    .spacer { flex: 1; }
    main { max-width: 720px; margin: 24px auto; padding: 0 16px; }
  `,
})
export class DashboardComponent {
  protected auth = inject(AuthService);
}