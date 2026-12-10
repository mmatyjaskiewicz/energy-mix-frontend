import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly themeKey = 'energy-mix-theme';

  protected readonly auth = inject(AuthService);
  protected readonly isSigningOut = signal(false);
  protected readonly signOutError = signal('');
  protected readonly theme = signal(this.readTheme());
  protected readonly themeLabel = computed(() => this.theme() === 'dark' ? 'Light mode' : 'Dark mode');
  protected readonly year = new Date().getFullYear();

  constructor() {
    this.document.documentElement.dataset['theme'] = this.theme();
    this.auth.restoreSession();
  }

  protected signOut(): void {
    if (this.isSigningOut()) return;

    this.signOutError.set('');
    this.isSigningOut.set(true);
    this.auth.logout().pipe(
      finalize(() => this.isSigningOut.set(false)),
    ).subscribe({
      next: () => void this.router.navigate(['/'], { replaceUrl: true }),
      error: () => this.signOutError.set('Could not sign out. Please try again.'),
    });
  }

  protected toggleTheme(): void {
    const theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(theme);
    this.document.documentElement.dataset['theme'] = theme;

    try {
      this.document.defaultView?.localStorage.setItem(this.themeKey, theme);
    } catch {
      return;
    }
  }

  private readTheme(): 'dark' | 'light' {
    try {
      return this.document.defaultView?.localStorage.getItem(this.themeKey) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }
}
