import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../auth.service';
import { CalendarComponent } from '../calendar/calendar.component';
import { ChoresListComponent } from '../chores-list/chores-list.component';
import { FamilyMembersComponent } from '../family-members/family-members.component';
import { NotesComponent } from '../notes/notes.component';
import { ShoppingListComponent } from '../shopping-list/shopping-list.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatToolbarModule,
    MatButtonModule,
    CalendarComponent,
    ChoresListComponent,
    FamilyMembersComponent,
    NotesComponent,
    ShoppingListComponent,
  ],
  template: `
    <mat-toolbar color="primary">
      <span>Family Dashboard</span>
      <span class="spacer"></span>
      <button mat-button (click)="auth.logout()">Log out</button>
    </mat-toolbar>
    <main>
      <app-calendar />
      <app-chores-list />
      <app-shopping-list />
      <app-notes />
      <app-family-members />
    </main>
  `,
  styles: `
    .spacer { flex: 1; }
    main {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 16px;
      align-items: start;
      max-width: 1100px;
      margin: 24px auto;
      padding: 0 16px;
    }
    app-calendar { grid-column: 1 / -1; }
  `,
})
export class DashboardComponent {
  protected auth = inject(AuthService);
}