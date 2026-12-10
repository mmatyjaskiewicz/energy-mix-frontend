import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly themeKey = 'energy-mix-theme';

  protected readonly theme = signal(this.readTheme());
  protected readonly themeLabel = computed(() => this.theme() === 'dark' ? 'Light mode' : 'Dark mode');
  protected readonly year = new Date().getFullYear();

  constructor() {
    this.document.documentElement.dataset['theme'] = this.theme();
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
