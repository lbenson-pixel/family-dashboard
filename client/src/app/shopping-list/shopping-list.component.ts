import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';
import { ShoppingItem, ShoppingService } from '../shopping.service';

@Component({
  selector: 'app-shopping-list',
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
        <mat-card-title>Shopping list</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <div class="add-row">
          <mat-form-field appearance="outline" class="name">
            <mat-label>Item</mat-label>
            <input matInput #nameInput (keyup.enter)="add(nameInput, qtyInput)" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="qty-field">
            <mat-label>Qty</mat-label>
            <input matInput #qtyInput (keyup.enter)="add(nameInput, qtyInput)" />
          </mat-form-field>
          <button mat-flat-button (click)="add(nameInput, qtyInput)">Add</button>
        </div>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }
        @if (loading()) {
          <p>Loading...</p>
        }
        @if (!loading() && items().length === 0 && !error()) {
          <p class="empty">Nothing on the list yet.</p>
        }

        <ul>
          @for (item of items(); track item.id) {
            <li>
              <mat-checkbox
                [checked]="!!item.is_bought"
                (change)="toggle(item, $event.checked)"
              >
                <span [class.done]="!!item.is_bought">{{ item.name }}</span>
              </mat-checkbox>
              @if (item.quantity) {
                <span class="qty">{{ item.quantity }}</span>
              }
              @if (auth.isParent()) {
                <button mat-icon-button aria-label="Delete item" (click)="remove(item)">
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
    .add-row .name { flex: 1; }
    .add-row .qty-field { width: 90px; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { display: flex; align-items: center; gap: 12px; }
    li mat-checkbox { flex: 1; }
    .qty { color: #666; font-size: 0.9rem; }
    .done { text-decoration: line-through; color: #888; }
    .empty { color: #666; }
    .error { color: #b00020; }
  `,
})
export class ShoppingListComponent implements OnInit {
  private api = inject(ShoppingService);
  protected auth = inject(AuthService);

  items = signal<ShoppingItem[]>([]);
  loading = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.api.list().subscribe({
      next: (rows) => {
        this.items.set(this.sortItems(rows));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load the shopping list.');
        this.loading.set(false);
      },
    });
  }

  add(nameInput: HTMLInputElement, qtyInput: HTMLInputElement): void {
    const name = nameInput.value.trim();
    if (!name) return;
    const quantity = qtyInput.value.trim();
    this.api.create(name, quantity || null).subscribe({
      next: (item) => {
        this.items.update((list) => this.sortItems([...list, item]));
        this.error.set('');
        nameInput.value = '';
        qtyInput.value = '';
        nameInput.focus();
      },
      error: () => this.error.set('Could not add the item.'),
    });
  }

  toggle(item: ShoppingItem, checked: boolean): void {
    this.api.update({ ...item, is_bought: checked }).subscribe({
      next: (updated) => {
        this.items.update((list) =>
          this.sortItems(list.map((i) => (i.id === updated.id ? updated : i)))
        );
        this.error.set('');
      },
      error: () => this.error.set('Could not update the item.'),
    });
  }

  remove(item: ShoppingItem): void {
    this.api.remove(item.id).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i.id !== item.id));
        this.error.set('');
      },
      error: () => this.error.set('Could not delete the item.'),
    });
  }

  private sortItems(list: ShoppingItem[]): ShoppingItem[] {
    return [...list].sort(
      (a, b) => Number(!!a.is_bought) - Number(!!b.is_bought) || a.id - b.id
    );
  }
}