import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';
import { Chore, ChoresService } from '../chores.service';

@Component({
  selector: 'app-chores-list',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Chores</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (auth.isParent()) {
          <div class="add-row">
            <mat-form-field appearance="outline">
              <mat-label>New chore</mat-label>
              <input matInput #titleInput (keyup.enter)="add(titleInput)" />
            </mat-form-field>
            <button mat-flat-button (click)="add(titleInput)">Add</button>
          </div>
        }

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }
        @if (loading()) {
          <p>Loading...</p>
        }

        <ul>
          @for (chore of chores(); track chore.id) {
            <li>
              <mat-checkbox
                [checked]="!!chore.is_done"
                (change)="toggle(chore, $event.checked)"
              >
                <span [class.done]="!!chore.is_done">{{ chore.title }}</span>
              </mat-checkbox>
              <span class="due">{{ chore.due_date }}</span>
              @if (auth.isParent()) {
                <button mat-icon-button aria-label="Delete chore" (click)="remove(chore)">
                  <mat-icon>delete</mat-icon>
                </button>
              }
            </li>
          }
        </ul>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .add-row { display: flex; gap: 12px; align-items: center; }
    .add-row mat-form-field { flex: 1; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { display: flex; align-items: center; gap: 12px; }
    li mat-checkbox { flex: 1; }
    .due { color: #666; font-size: 0.9rem; }
    .done { text-decoration: line-through; color: #888; }
    .error { color: #b00020; }
  `,
})
export class ChoresListComponent implements OnInit {
  private api = inject(ChoresService);
  protected auth = inject(AuthService);

  chores = signal<Chore[]>([]);
  loading = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.api.list().subscribe({
      next: (rows) => {
        this.chores.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load chores. Is the API running?');
        this.loading.set(false);
      },
    });
  }

  add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.api.create(title).subscribe({
      next: (chore) => {
        this.chores.update((list) => [...list, chore]);
        this.error.set('');
        input.value = '';
      },
      error: () => this.error.set('Could not add the chore.'),
    });
  }

  toggle(chore: Chore, checked: boolean): void {
    this.api.update({ ...chore, is_done: checked }).subscribe({
      next: (updated) => {
        this.chores.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        this.error.set('');
      },
      error: () => this.error.set('Could not update the chore.'),
    });
  }

  remove(chore: Chore): void {
    this.api.remove(chore.id).subscribe({
      next: () => {
        this.chores.update((list) => list.filter((c) => c.id !== chore.id));
        this.error.set('');
      },
      error: () => this.error.set('Could not delete the chore.'),
    });
  }
}