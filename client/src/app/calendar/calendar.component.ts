import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';
import { EventsService, FamilyEvent } from '../events.service';

interface Cell {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  events: FamilyEvent[];
}

const pad = (n: number): string => String(n).padStart(2, '0');
const toKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>Calendar</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <div class="toolbar">
          <button mat-icon-button aria-label="Previous month" (click)="prev()">
            <mat-icon>chevron_left</mat-icon>
          </button>
          <h3 class="month">{{ monthLabel() }}</h3>
          <button mat-icon-button aria-label="Next month" (click)="next()">
            <mat-icon>chevron_right</mat-icon>
          </button>
          <span class="spacer"></span>
          <button mat-stroked-button (click)="goToday()">Today</button>
        </div>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }
        @if (loading()) {
          <p>Loading...</p>
        }

        <div class="grid">
          @for (d of weekdays; track d) {
            <div class="weekday">{{ d }}</div>
          }
          @for (c of cells(); track c.key) {
            <button
              type="button"
              class="cell"
              [class.out]="!c.inMonth"
              [class.today]="c.isToday"
              [class.selected]="c.key === selectedKey()"
              (click)="select(c.key)"
            >
              <span class="num">{{ c.day }}</span>
              @for (e of c.events.slice(0, 2); track e.id) {
                <span class="chip">{{ e.title }}</span>
              }
              @if (c.events.length > 2) {
                <span class="more">+{{ c.events.length - 2 }} more</span>
              }
              @if (c.events.length > 0) {
                <span class="badge">{{ c.events.length }}</span>
              }
            </button>
          }
        </div>

        <section class="agenda">
          <h4>{{ selectedLabel() }}</h4>
          @if (selectedEvents().length === 0) {
            <p class="empty">No events.</p>
          }
          <ul>
            @for (e of selectedEvents(); track e.id) {
              <li>
                <span class="time">{{ formatTime(e.starts_at) }}</span>
                <span class="title">{{ e.title }}</span>
                @if (e.location) {
                  <span class="loc">{{ e.location }}</span>
                }
                @if (auth.isParent()) {
                  <button mat-icon-button aria-label="Delete event" (click)="remove(e)">
                    <mat-icon>delete</mat-icon>
                  </button>
                }
              </li>
            }
          </ul>

          @if (auth.isParent()) {
            <div class="add-row">
              <mat-form-field appearance="outline" class="grow">
                <mat-label>Event title</mat-label>
                <input matInput #titleInput (keyup.enter)="add(titleInput, timeInput, locationInput)" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Time</mat-label>
                <input matInput type="time" #timeInput />
              </mat-form-field>
              <mat-form-field appearance="outline" class="grow">
                <mat-label>Location</mat-label>
                <input matInput #locationInput (keyup.enter)="add(titleInput, timeInput, locationInput)" />
              </mat-form-field>
              <button mat-flat-button (click)="add(titleInput, timeInput, locationInput)">Add</button>
            </div>
          }
        </section>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .toolbar { display: flex; align-items: center; gap: 4px; margin-bottom: 8px; }
    .month { margin: 0 8px; min-width: 150px; text-align: center; font-weight: 500; }
    .spacer { flex: 1; }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .weekday { text-align: center; font-size: 0.8rem; color: #666; padding: 4px 0; }
    .cell {
      font: inherit; color: inherit; text-align: left; cursor: pointer;
      min-height: 76px; padding: 4px; border: 1px solid #ddd; border-radius: 8px;
      background: #fff; overflow: hidden;
      display: flex; flex-direction: column; gap: 2px;
    }
    .cell.out { opacity: 0.45; }
    .cell.selected { outline: 2px solid var(--mat-sys-primary, #6750a4); }
    .num {
      width: 24px; height: 24px; display: inline-flex;
      align-items: center; justify-content: center; font-size: 0.85rem;
    }
    .today .num { background: var(--mat-sys-primary, #6750a4); color: #fff; border-radius: 50%; }
    .chip {
      font-size: 0.72rem; padding: 1px 6px; border-radius: 4px;
      background: var(--mat-sys-primary-container, #f3d9f5);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .more { font-size: 0.72rem; color: #666; }
    .badge {
      display: none; font-size: 0.72rem; padding: 0 6px; border-radius: 10px;
      background: var(--mat-sys-primary-container, #f3d9f5); align-self: flex-start;
    }
    .agenda { margin-top: 16px; }
    .agenda h4 { margin: 0 0 8px; font-weight: 500; }
    ul { list-style: none; padding: 0; margin: 0 0 8px; }
    li { display: flex; align-items: center; gap: 12px; min-height: 40px; }
    .time { width: 76px; color: #666; font-size: 0.9rem; }
    .title { flex: 1; }
    .loc { color: #666; font-size: 0.9rem; }
    .empty { color: #666; }
    .error { color: #b00020; }
    .add-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .add-row .grow { flex: 1; min-width: 150px; }
    @media (max-width: 600px) {
      .chip, .more { display: none; }
      .badge { display: inline-block; }
      .cell { min-height: 54px; }
    }
  `,
})
export class CalendarComponent implements OnInit {
  private api = inject(EventsService);
  protected auth = inject(AuthService);

  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  events = signal<FamilyEvent[]>([]);
  loading = signal(true);
  error = signal('');
  viewMonth = signal(this.firstOfMonth(new Date()));
  selectedKey = signal(toKey(new Date()));

  monthLabel = computed(() =>
    this.viewMonth().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  );

  eventsByDay = computed(() => {
    const map = new Map<string, FamilyEvent[]>();
    for (const e of this.events()) {
      const key = e.starts_at.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    }
    return map;
  });

  cells = computed<Cell[]>(() => {
    const first = this.viewMonth();
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
    const todayKey = toKey(new Date());
    const map = this.eventsByDay();
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const key = toKey(d);
      return {
        key,
        day: d.getDate(),
        inMonth: d.getMonth() === first.getMonth(),
        isToday: key === todayKey,
        events: map.get(key) ?? [],
      };
    });
  });

  selectedEvents = computed(() => this.eventsByDay().get(this.selectedKey()) ?? []);

  selectedLabel = computed(() => {
    const [y, m, d] = this.selectedKey().split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  });

  ngOnInit(): void {
    this.api.list().subscribe({
      next: (rows) => {
        this.events.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load events.');
        this.loading.set(false);
      },
    });
  }

  prev(): void {
    const v = this.viewMonth();
    this.showMonth(new Date(v.getFullYear(), v.getMonth() - 1, 1));
  }

  next(): void {
    const v = this.viewMonth();
    this.showMonth(new Date(v.getFullYear(), v.getMonth() + 1, 1));
  }

  goToday(): void {
    const now = new Date();
    this.viewMonth.set(this.firstOfMonth(now));
    this.selectedKey.set(toKey(now));
  }

  select(key: string): void {
    this.selectedKey.set(key);
  }

  formatTime(startsAt: string): string {
    const time = startsAt.slice(11, 16);
    if (time === '00:00') return 'All day';
    const h = Number(time.slice(0, 2));
    return `${h % 12 || 12}:${time.slice(3, 5)} ${h >= 12 ? 'PM' : 'AM'}`;
  }

  add(titleInput: HTMLInputElement, timeInput: HTMLInputElement, locationInput: HTMLInputElement): void {
    const title = titleInput.value.trim();
    if (!title) return;
    const startsAt = `${this.selectedKey()} ${timeInput.value || '00:00'}:00`;
    this.api.create(title, startsAt, locationInput.value.trim() || null).subscribe({
      next: (created) => {
        this.events.update((list) => [...list, created]);
        this.error.set('');
        titleInput.value = '';
        timeInput.value = '';
        locationInput.value = '';
        titleInput.focus();
      },
      error: () => this.error.set('Could not add the event.'),
    });
  }

  remove(event: FamilyEvent): void {
    this.api.remove(event.id).subscribe({
      next: () => {
        this.events.update((list) => list.filter((e) => e.id !== event.id));
        this.error.set('');
      },
      error: () => this.error.set('Could not delete the event.'),
    });
  }

  private showMonth(first: Date): void {
    this.viewMonth.set(first);
    this.selectedKey.set(toKey(first));
  }

  private firstOfMonth(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }
}