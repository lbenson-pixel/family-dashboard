import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface Note {
  id: number;
  body: string;
  author_id: number | null;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class NotesService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/notes`;

  list(): Observable<Note[]> {
    return this.http.get<Note[]>(this.url);
  }

  create(body: string): Observable<Note> {
    return this.http.post<Note>(this.url, { body });
  }

  update(id: number, body: string): Observable<Note> {
    return this.http.put<Note>(`${this.url}/${id}`, { body });
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}