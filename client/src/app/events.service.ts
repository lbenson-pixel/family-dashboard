import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface FamilyEvent {
  id: number;
  title: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  created_by: number | null;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class EventsService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/events`;

  list(): Observable<FamilyEvent[]> {
    return this.http.get<FamilyEvent[]>(this.url);
  }

  create(title: string, starts_at: string, location: string | null): Observable<FamilyEvent> {
    return this.http.post<FamilyEvent>(this.url, { title, starts_at, location });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}