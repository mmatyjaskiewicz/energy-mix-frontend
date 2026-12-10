import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-booking',
  imports: [RouterLink],
  template: `
    <main>
      <h1>Book a charger</h1>
      <p>Charger reservations are coming soon.</p>
      <a routerLink="/">Back to dashboard</a>
    </main>
  `,
  styles: `
    main {
      max-width: var(--page-width);
      margin: 0 auto;
      padding: clamp(24px, 4vw, 48px) clamp(16px, 4vw, 36px);
    }

    p {
      margin: 12px 0 20px;
      color: var(--muted);
    }

    a {
      color: var(--accent);
    }
  `,
})
export class BookingComponent { }
