import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../environments/environment';

interface LoginResponse {
  token: string;
  user: { id: number; email: string };
}

const TOKEN_KEY = 'fd_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private tokenSignal = signal<string | null>(this.readToken());

  readonly isLoggedIn = computed(() => this.tokenSignal() !== null);
readonly role = computed(() => this.decodeRole(this.tokenSignal()));
readonly isParent = computed(() => this.role() === 'parent');
  get token(): string | null {
    return this.tokenSignal();
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap((res) => {
          try {
            localStorage.setItem(TOKEN_KEY, res.token);
          } catch {}
          this.tokenSignal.set(res.token);
        })
      );
  }

  logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
    this.tokenSignal.set(null);
    this.router.navigate(['/login']);
  }

    private readToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private decodeRole(token: string | null): 'parent' | 'child' | null {
    if (!token) return null;
    try {
      const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(part));
      return payload.role === 'parent' ? 'parent' : 'child';
    } catch {
      return null;
    }
  }
}