import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-booking-preview',
  imports: [RouterLink],
  templateUrl: './booking-preview.component.html',
  styleUrl: './booking-preview.component.css',
})
export class BookingPreviewComponent {
  protected readonly auth = inject(AuthService);
}
