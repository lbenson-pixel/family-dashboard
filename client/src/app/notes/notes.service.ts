import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';
import { FamilyMember, MembersService } from '../members.service';
import { Note, NotesService } from '../notes.service';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Notes</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <div class="add-row">
          <mat-form-field appearance="outline" class="grow">
            <mat-label>Write a note</mat-label>
            <textarea
              matInput
              #noteInput
              rows="2"
              maxlength="1000"
              (keydown.control.enter)="add(noteInput)"
            ></textarea>
          </mat-form-field>
          <button mat-flat-button (click)="add(noteInput)">Post</button>
        </div>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }
        @if (loading()) {
          <p>Loading...</p>
        }
        @if (!loading() && notes().length === 0 && !error()) {
          <p class="empty">No notes yet.</p>
        }

        <ul>
          @for (note of notes(); track note.id) {
            <li>
              <div class="meta">
                <span class="dot" [style.background]="authorOf(note)?.color ?? '#bbb'"></span>
                <span class="author">{{ authorOf(note)?.name ?? 'Unknown' }}</span>
                <span class="when">{{ formatDate(note.created_at) }}</span>
                <span class="spacer"></span>
                @if (auth.isParent() && editingId() !== note.id) {
                  <button mat-icon-button aria-label="Edit note" (click)="startEdit(note)">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button mat-icon-button aria-label="Delete note" (click)="remove(note)">
                    <mat-icon>delete</mat-icon>
                  </button>
                }
              </div>

              @if (editingId() === note.id) {
                <mat-form-field appearance="outline" class="full">
                  <textarea matInput #editInput rows="3" maxlength="1000" [value]="note.body"></textarea>
                </mat-form-field>
                <div class="edit-actions">
                  <button mat-flat-button (click)="saveEdit(note, editInput)">Save</button>
                  <button mat-button (click)="cancelEdit()">Cancel</button>
                </div>
              } @else {
                <p class="body">{{ note.body }}</p>
              }
            </li>
          }
        </ul>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .add-row { display: flex; gap: 12px; align-items: flex-start; }
    .add-row .grow { flex: 1; }
    .full { width: 100%; }
    ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 12px; }
    li { border: 1px solid #ddd; border-radius: 12px; padding: 8px 12px; }
    .meta { display: flex; align-items: center; gap: 8px; min-height: 40px; }
    .dot { width: 12px; height: 12px; border-radius: 50%; flex: none; }
    .author { font-weight: 500; }
    .when { color: #666; font-size: 0.85rem; }
    .spacer { flex: 1; }
    .body { margin: 0 0 4px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .edit-actions { display: flex; gap: 8px; }
    .empty { color: #666; }
    .error { color: #b00020; }
  `,
})
export class NotesComponent implements OnInit {
  private api = inject(NotesService);
  protected members = inject(MembersService);
  protected auth = inject(AuthService);

  notes = signal<Note[]>([]);
  loading = signal(true);
  error = signal('');
  editingId = signal<number | null>(null);

  ngOnInit(): void {
    this.members.load();
    this.api.list().subscribe({
      next: (rows) => {
        this.notes.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load notes.');
        this.loading.set(false);
      },
    });
  }

  authorOf(note: Note): FamilyMember | undefined {
    return note.author_id === null ? undefined : this.members.byId().get(note.author_id);
  }

  formatDate(createdAt: string): string {
    const [datePart, timePart = '00:00:00'] = createdAt.split(/[ T]/);
    const [y, m, d] = datePart.split('-').map(Number);
    const [h, min] = timePart.split(':').map(Number);
    return new Date(y, m - 1, d, h, min).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  add(input: HTMLTextAreaElement): void {
    const body = input.value.trim();
    if (!body) return;
    this.api.create(body).subscribe({
      next: (note) => {
        this.notes.update((list) => [note, ...list]);
        this.error.set('');
        input.value = '';
        input.focus();
      },
      error: () => this.error.set('Could not post the note.'),
    });
  }

  startEdit(note: Note): void {
    this.editingId.set(note.id);
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  saveEdit(note: Note, input: HTMLTextAreaElement): void {
    const body = input.value.trim();
    if (!body) return;
    this.api.update(note.id, body).subscribe({
      next: (updated) => {
        this.notes.update((list) => list.map((n) => (n.id === updated.id ? updated : n)));
        this.editingId.set(null);
        this.error.set('');
      },
      error: () => this.error.set('Could not save the note.'),
    });
  }

  remove(note: Note): void {
    if (!confirm('Delete this note?')) return;
    this.api.remove(note.id).subscribe({
      next: () => {
        this.notes.update((list) => list.filter((n) => n.id !== note.id));
        this.error.set('');
      },
      error: () => this.error.set('Could not delete the note.'),
    });
  }
}