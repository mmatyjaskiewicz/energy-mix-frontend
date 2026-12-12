import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { ReservationResponse } from '../../interfaces/reservation-response.interface';
import { CurrentBookingsComponent } from './current-bookings.component';

describe('current bookings', () => {
  const api = environment.apiUrl;
  const charger = { id: 'charger-1', name: 'Charger 1', location: 'London, United Kingdom' };
  const upcoming = { id: 'upcoming', chargerId: charger.id, startsAtUtc: '2026-07-04T10:00:00Z', endsAtUtc: '2026-07-04T12:00:00Z' };
  const ongoing = { id: 'ongoing', chargerId: charger.id, startsAtUtc: '2026-07-03T11:00:00Z', endsAtUtc: '2026-07-03T13:00:00Z' };
  const finished = { id: 'finished', chargerId: charger.id, startsAtUtc: '2026-07-02T10:00:00Z', endsAtUtc: '2026-07-02T12:00:00Z' };
  let fixture: ComponentFixture<CurrentBookingsComponent>;
  let root: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-07-03T12:00:00Z'));
    TestBed.configureTestingModule({
      imports: [CurrentBookingsComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CurrentBookingsComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();

    const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    dialog.showModal = () => { dialog.open = true; };
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  function open(): void {
    root.querySelector<HTMLButtonElement>('.bookings-trigger')!.click();
  }

  async function loadBookings(bookings: ReservationResponse[]): Promise<void> {
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush([charger]);
    const request = http.expectOne({ method: 'GET', url: `${api}/reservations` });
    expect(request.request.withCredentials).toBe(true);
    request.flush(bookings);
    await fixture.whenStable();
  }

  function displayedStarts(): (string | null)[] {
    return Array.from(root.querySelectorAll('.booking-row time:first-of-type'), time => time.getAttribute('datetime'));
  }

  async function confirmCancellation(): Promise<void> {
    root.querySelector<HTMLButtonElement>('.cancel-button')!.click();
    await fixture.whenStable();
    http.expectNone(request => request.method === 'DELETE');
    root.querySelector<HTMLButtonElement>('.confirm-cancel-button')!.click();
  }

  it('loads bookings only when opened and shows ongoing and upcoming reservations', async () => {
    http.expectNone(`${api}/reservations`);
    open();
    await fixture.whenStable();
    expect(root.querySelector('dialog[open] [role="status"]')?.textContent).toContain('Loading your bookings');
    await loadBookings([finished, ongoing, upcoming]);

    expect(displayedStarts()).toEqual([ongoing.startsAtUtc, upcoming.startsAtUtc]);
    expect(root.querySelector('.booking-row')?.textContent).toContain(charger.location);
  });

  it('keeps the booking when cancellation is dismissed', async () => {
    open();
    await loadBookings([upcoming]);
    root.querySelector<HTMLButtonElement>('.cancel-button')!.click();
    await fixture.whenStable();

    expect(root.querySelector('.cancellation-confirmation')?.textContent).toContain('Are you sure you want to cancel this booking?');
    root.querySelector<HTMLButtonElement>('.keep-booking-button')!.click();
    await fixture.whenStable();

    expect(root.querySelector('.cancellation-confirmation')).toBeNull();
    http.expectNone({ method: 'DELETE', url: `${api}/reservations/${upcoming.id}` });
    expect(displayedStarts()).toEqual([upcoming.startsAtUtc]);
  });

  it('removes only the selected booking after the API confirms cancellation', async () => {
    open();
    await loadBookings([ongoing, upcoming]);
    await confirmCancellation();
    const request = http.expectOne({ method: 'DELETE', url: `${api}/reservations/${ongoing.id}` });
    expect(request.request.withCredentials).toBe(true);
    await fixture.whenStable();
    expect(displayedStarts()).toEqual([ongoing.startsAtUtc, upcoming.startsAtUtc]);
    expect(root.querySelectorAll('.cancel-button:disabled')).toHaveLength(2);

    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(displayedStarts()).toEqual([upcoming.startsAtUtc]);
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Booking cancelled.');
  });

  it('keeps the booking available to retry when cancellation fails', async () => {
    open();
    await loadBookings([upcoming]);
    const cancel = root.querySelector<HTMLButtonElement>('.cancel-button')!;
    await confirmCancellation();
    http.expectOne({ method: 'DELETE', url: `${api}/reservations/${upcoming.id}` }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();

    expect(displayedStarts()).toEqual([upcoming.startsAtUtc]);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Could not cancel this booking.');
    expect(cancel.disabled).toBe(false);
  });

  it('shows the retry delay and keeps the booking when cancellation is rate limited', async () => {
    open();
    await loadBookings([upcoming]);
    await confirmCancellation();
    http.expectOne({ method: 'DELETE', url: `${api}/reservations/${upcoming.id}` }).flush(null, {
      status: 429, statusText: 'Too Many Requests', headers: { 'Retry-After': '8' },
    });
    await fixture.whenStable();

    expect(displayedStarts()).toEqual([upcoming.startsAtUtc]);
    expect(root.querySelector('[role="alert"]')?.textContent).toBe('Too many requests. Try again in 8 seconds.');
  });

  it('offers a retry when loading fails and shows the empty state after retry', async () => {
    open();
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush([charger]);
    http.expectOne({ method: 'GET', url: `${api}/reservations` }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Could not load your bookings.');

    root.querySelector<HTMLButtonElement>('.retry-button')!.click();
    await loadBookings([]);

    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(root.querySelector('.state')?.textContent).toContain('You have no current bookings.');
  });
});
