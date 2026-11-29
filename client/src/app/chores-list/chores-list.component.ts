import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../auth.service';
import { Chore, ChoresService } from '../chores.service';
import { FamilyMember, MembersService } from '../members.service';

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
    MatSelectModule,
  ],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Chores</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (auth.isParent()) {
          <div class="add-row">
            <mat-form-field appearance="outline" class="grow">
              <mat-label>New chore</mat-label>
              <input matInput #titleInput (keyup.enter)="add(titleInput)" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="assignee">
              <mat-label>Assign to</mat-label>
              <mat-select [value]="newAssignee()" (selectionChange)="newAssignee.set($event.value)">
                <mat-option [value]="null">Nobody</mat-option>
                @for (m of members.members(); track m.id) {
                  <mat-option [value]="m.id">{{ m.name }}</mat-option>
                }
              </mat-select>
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
              <span class="dot" [style.background]="memberOf(chore)?.color ?? 'transparent'"></span>
              @if (auth.isParent()) {
                <select
                  class="assign"
                  aria-label="Assign chore"
                  (change)="assign(chore, $any($event.target).value)"
                >
                  <option value="" [selected]="chore.assigned_to === null">Nobody</option>
                  @for (m of members.members(); track m.id) {
                    <option [value]="m.id" [selected]="m.id === chore.assigned_to">{{ m.name }}</option>
                  }
                </select>
              } @else {
                <span class="who">{{ memberOf(chore)?.name }}</span>
              }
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
    .add-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .add-row .grow { flex: 1; min-width: 160px; }
    .add-row .assignee { width: 160px; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { display: flex; align-items: center; gap: 12px; }
    li mat-checkbox { flex: 1; }
    .dot { width: 12px; height: 12px; border-radius: 50%; flex: none; }
    .assign { font: inherit; padding: 4px 6px; border: 1px solid #ccc; border-radius: 6px; background: #fff; }
    .who { color: #444; font-size: 0.9rem; }
    .due { color: #666; font-size: 0.9rem; }
    .done { text-decoration: line-through; color: #888; }
    .error { color: #b00020; }
  `,
})
export class ChoresListComponent implements OnInit {
  private api = inject(ChoresService);
  protected members = inject(MembersService);
  protected auth = inject(AuthService);

  chores = signal<Chore[]>([]);
  loading = signal(true);
  error = signal('');
  newAssignee = signal<number | null>(null);

  ngOnInit(): void {
    this.members.load();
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

  memberOf(chore: Chore): FamilyMember | undefined {
    return chore.assigned_to === null ? undefined : this.members.byId().get(chore.assigned_to);
  }

  add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.api.create(title, this.newAssignee()).subscribe({
      next: (chore) => {
        this.chores.update((list) => [...list, chore]);
        this.error.set('');
        input.value = '';
      },
      error: () => this.error.set('Could not add the chore.'),
    });
  }

  assign(chore: Chore, value: string): void {
    const assigned_to = value === '' ? null : Number(value);
    this.api.update({ ...chore, assigned_to }).subscribe({
      next: (updated) => {
        this.chores.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        this.error.set('');
      },
      error: () => this.error.set('Could not assign the chore.'),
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