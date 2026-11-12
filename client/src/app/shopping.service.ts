import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
export interface ShoppingItem {
  id: number;
  name: string;
  quantity: string | null;
  is_bought: number | boolean;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class ShoppingService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/shopping-items`;

  list(): Observable<ShoppingItem[]> {
    return this.http.get<ShoppingItem[]>(this.url);
  }

  create(name: string, quantity: string | null): Observable<ShoppingItem> {
    return this.http.post<ShoppingItem>(this.url, { name, quantity });
  }

  update(item: ShoppingItem): Observable<ShoppingItem> {
    return this.http.put<ShoppingItem>(`${this.url}/${item.id}`, item);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}