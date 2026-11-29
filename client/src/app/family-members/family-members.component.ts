import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';
import { FamilyMember, MembersService } from '../members.service';

@Component({
  selector: 'app-family-members',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Family</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (error() || api.error()) {
          <p class="error">{{ error() || api.error() }}</p>
        }
        <ul>
          @for (m of api.members(); track m.id) {
            <li>
              <span class="dot" [style.background]="m.color"></span>
              <span class="name">{{ m.name }}</span>
              @if (auth.isParent()) {
                <button mat-icon-button aria-label="Remove family member" (click)="remove(m)">
                  <mat-icon>delete</mat-icon>
                </button>
              }
            </li>
          }
        </ul>

        @if (auth.isParent()) {
          <div class="add-row">
            <mat-form-field appearance="outline" class="grow">
              <mat-label>Name</mat-label>
              <input matInput #nameInput (keyup.enter)="add(nameInput, colorInput)" />
            </mat-form-field>
            <input type="color" #colorInput value="#4f8ef7" aria-label="Color" />
            <button mat-flat-button (click)="add(nameInput, colorInput)">Add</button>
          </div>
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    ul { list-style: none; padding: 0; margin: 0 0 8px; }
    li { display: flex; align-items: center; gap: 12px; min-height: 44px; }
    .dot { width: 14px; height: 14px; border-radius: 50%; flex: none; }
    .name { flex: 1; }
    .add-row { display: flex; gap: 12px; align-items: center; }
    .add-row .grow { flex: 1; }
    input[type='color'] { width: 44px; height: 44px; padding: 2px; border: 1px solid #ccc; border-radius: 8px; background: #fff; }
    .error { color: #b00020; }
  `,
})
export class FamilyMembersComponent implements OnInit {
  protected api = inject(MembersService);
  protected auth = inject(AuthService);
  error = signal('');

  ngOnInit(): void {
    this.api.load();
  }

  add(nameInput: HTMLInputElement, colorInput: HTMLInputElement): void {
    const name = nameInput.value.trim();
    if (!name) return;
    this.api.create(name, colorInput.value).subscribe({
      next: () => {
        this.error.set('');
        nameInput.value = '';
        nameInput.focus();
      },
      error: () => this.error.set('Could not add the family member.'),
    });
  }

  remove(member: FamilyMember): void {
    if (!confirm(`Remove ${member.name}? Their chores become unassigned.`)) return;
    this.api.remove(member.id).subscribe({
      next: () => this.error.set(''),
      error: () => this.error.set('Could not remove the family member.'),
    });
  }
}