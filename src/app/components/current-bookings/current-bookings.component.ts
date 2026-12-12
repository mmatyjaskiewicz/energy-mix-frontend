import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { ChargerResponse } from '../../interfaces/charger-response.interface';
import { ReservationResponse } from '../../interfaces/reservation-response.interface';
import { AuthService } from '../../services/auth.service';
import { BookingService } from '../../services/booking.service';
import { rateLimitMessage } from '../../utils/rate-limit-message';

@Component({
  selector: 'app-current-bookings',
  imports: [DatePipe],
  templateUrl: './current-bookings.component.html',
  styleUrl: './current-bookings.component.css',
})
export class CurrentBookingsComponent {
  private readonly auth = inject(AuthService);
  private readonly bookingService = inject(BookingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');

  protected readonly bookings = signal<ReservationResponse[] | null>(null);
  protected readonly chargers = signal<ChargerResponse[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly pendingCancellation = signal<string | null>(null);
  protected readonly cancelling = signal<string | null>(null);
  protected readonly feedback = signal('');
  protected readonly errorMessage = signal('');

  protected open(): void {
    this.dialog().nativeElement.showModal();
    this.refresh();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected restoreFocus(): void {
    this.pendingCancellation.set(null);
    this.trigger().nativeElement.focus();
  }

  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  protected refresh(): void {
    if (this.isLoading() || this.cancelling()) return;

    this.errorMessage.set('');
    this.feedback.set('');
    this.isLoading.set(true);
    this.bookings.set(null);
    forkJoin({
      bookings: this.bookingService.getReservations(),
      chargers: this.bookingService.getChargers().pipe(catchError(() => of([]))),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: ({ bookings, chargers }) => {
        const now = Date.now();
        this.chargers.set(chargers);
        this.bookings.set(bookings.filter(booking => Date.parse(booking.endsAtUtc) > now));
      },
      error: (error: HttpErrorResponse) => this.handleError(error, 'Could not load your bookings.'),
    });
  }

  protected chargerFor(id: string): ChargerResponse | undefined {
    return this.chargers().find(charger => charger.id === id);
  }

  protected toggleCancellation(id: string): void {
    this.pendingCancellation.update(pending => pending === id ? null : id);
  }

  protected dismissCancellation(trigger: HTMLButtonElement): void {
    this.pendingCancellation.set(null);
    trigger.focus();
  }

  protected confirmCancellation(id: string): void {
    if (this.cancelling() || this.pendingCancellation() !== id) return;

    this.pendingCancellation.set(null);
    this.errorMessage.set('');
    this.feedback.set('');
    this.closeButton().nativeElement.focus();
    this.cancelling.set(id);
    this.bookingService.cancelReservation(id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cancelling.set(null)),
    ).subscribe({
      next: () => this.removeBooking(id, 'Booking cancelled.'),
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.removeBooking(id, 'This booking is no longer available.');
        } else {
          this.handleError(error, 'Could not cancel this booking. Please try again.');
        }
      },
    });
  }

  private removeBooking(id: string, message: string): void {
    if (this.dialog().nativeElement.open) this.closeButton().nativeElement.focus();
    this.bookings.update(bookings => bookings?.filter(booking => booking.id !== id) ?? []);
    this.feedback.set(message);
  }

  private handleError(error: HttpErrorResponse, message: string): void {
    if (error.status === 401) {
      this.close();
      this.auth.restoreSession();
      void this.router.navigate(['/login']);
    } else {
      this.errorMessage.set(rateLimitMessage(error) ?? message);
    }
  }
}
