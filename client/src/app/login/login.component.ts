import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-card class="login-card">
      <mat-card-header>
        <mat-card-title>Family Dashboard</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <form (submit)="submit($event, email.value, password.value)">
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput #email type="email" autocomplete="username" required />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Password</mat-label>
            <input matInput #password type="password" autocomplete="current-password" required />
          </mat-form-field>
          @if (error()) {
            <p class="error">{{ error() }}</p>
          }
          <button mat-flat-button type="submit" [disabled]="busy()">Log in</button>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .login-card { max-width: 380px; margin: 15vh auto 0; padding: 8px; }
    form { display: flex; flex-direction: column; gap: 8px; padding-top: 16px; }
    .error { color: #b00020; margin: 0; }
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  busy = signal(false);
  error = signal('');

  submit(event: Event, email: string, password: string): void {
    event.preventDefault();
    if (!email.trim() || !password) {
      this.error.set('Enter your email and password.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.auth.login(email.trim(), password).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        if (err.status === 401) this.error.set('Invalid email or password.');
        else if (err.status === 429) this.error.set('Too many attempts. Try again in 15 minutes.');
        else this.error.set('Could not reach the server.');
      },
    });
  }
}