import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../environments/environment';

export interface FamilyMember {
  id: number;
  name: string;
  color: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class MembersService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/family-members`;
  private requested = false;

  readonly members = signal<FamilyMember[]>([]);
  readonly error = signal('');
  readonly byId = computed(() => new Map(this.members().map((m) => [m.id, m])));

  load(): void {
    if (this.requested) return;
    this.requested = true;
    this.http.get<FamilyMember[]>(this.url).subscribe({
      next: (rows) => {
        this.members.set(this.sorted(rows));
        this.error.set('');
      },
      error: () => {
        this.requested = false;
        this.error.set('Could not load family members.');
      },
    });
  }

  create(name: string, color: string): Observable<FamilyMember> {
    return this.http
      .post<FamilyMember>(this.url, { name, color })
      .pipe(tap((m) => this.members.update((list) => this.sorted([...list, m]))));
  }

  remove(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.url}/${id}`)
      .pipe(tap(() => this.members.update((list) => list.filter((m) => m.id !== id))));
  }

  private sorted(list: FamilyMember[]): FamilyMember[] {
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }
}