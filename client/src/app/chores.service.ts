import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface Chore {
  id: number;
  title: string;
  assigned_to: number | null;
  due_date: string | null;
  is_done: number | boolean;
  created_at: string;
  updated_at: string;
}

@Injectable({ providedIn: 'root' })
export class ChoresService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/chores`;

  list(): Observable<Chore[]> {
    return this.http.get<Chore[]>(this.url);
  }

  create(title: string, assigned_to: number | null): Observable<Chore> {
    return this.http.post<Chore>(this.url, { title, assigned_to });
  }

  update(chore: Chore): Observable<Chore> {
    return this.http.put<Chore>(`${this.url}/${chore.id}`, chore);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}