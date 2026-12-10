import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ChargerResponse } from '../../interfaces/charger-response.interface';
import { ReservationResponse } from '../../interfaces/reservation-response.interface';
import { AuthService } from '../../services/auth.service';
import { BookingService } from '../../services/booking.service';

@Component({
  selector: 'app-booking',
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.css',
})
export class BookingComponent implements OnInit {
  private readonly bookingService = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly durations = [1, 2, 3, 4, 5, 6];
  protected readonly chargers = signal<ChargerResponse[]>([]);
  protected readonly chargerId = signal('');
  protected readonly selectedCharger = computed(() => this.chargers().find(charger => charger.id === this.chargerId()));
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly confirmation = signal<{ charger: ChargerResponse; reservation: ReservationResponse } | null>(null);
  protected startsAt = '';
  protected hours = 1;

  ngOnInit(): void {
    this.loadChargers();
  }

  protected loadChargers(): void {
    this.isLoading.set(true);
    this.loadFailed.set(false);
    this.bookingService.getChargers().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: chargers => this.chargers.set(chargers),
      error: () => this.loadFailed.set(true),
    });
  }

  protected reserve(form: NgForm): void {
    const charger = this.selectedCharger();
    if (!charger || form.invalid || this.isSubmitting()) return;

    this.errorMessage.set('');
    const start = new Date(this.startsAt);
    if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) {
      this.errorMessage.set('Choose a start time in the future.');
      return;
    }

    this.confirmation.set(null);
    this.isSubmitting.set(true);
    this.bookingService.reserve(charger.id, start.toISOString(), this.hours).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: reservation => {
        this.confirmation.set({ charger, reservation });
        this.startsAt = '';
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 401) {
          this.auth.restoreSession();
          void this.router.navigate(['/login']);
        } else {
          this.errorMessage.set(error.error?.error || 'Could not reserve this charger. Please try again.');
        }
      },
    });
  }
}
