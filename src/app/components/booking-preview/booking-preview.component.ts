import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CurrentBookingsComponent } from '../current-bookings/current-bookings.component';

@Component({
  selector: 'app-booking-preview',
  imports: [CurrentBookingsComponent, RouterLink],
  templateUrl: './booking-preview.component.html',
  styleUrl: './booking-preview.component.css',
})
export class BookingPreviewComponent {
  protected readonly auth = inject(AuthService);
}
