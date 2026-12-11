import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { BookingComponent } from './booking.component';

describe('booking creation', () => {
  const api = environment.apiUrl;
  const charger = { id: 'charger-1', name: 'Charger 1', location: 'London, United Kingdom' };
  let fixture: ComponentFixture<BookingComponent>;
  let root: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 6, 3, 12));

    TestBed.configureTestingModule({
      imports: [BookingComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BookingComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  function choose(name: string, label: string): void {
    const select = root.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
    select.selectedIndex = Array.from(select.options).findIndex(option => option.textContent?.trim() === label);
    select.dispatchEvent(new Event('change'));
  }

  async function fillReservation(hour: string): Promise<HTMLButtonElement> {
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush([charger]);
    await fixture.whenStable();
    root.querySelector<HTMLInputElement>('.charger-option input')!.click();
    root.querySelector<HTMLButtonElement>('.date-trigger')!.click();
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('.calendar-actions button')!.click();
    choose('startHour', hour);
    choose('startMinute', '35');
    choose('hours', '2 hours');
    await fixture.whenStable();
    return root.querySelector<HTMLButtonElement>('.reserve-button')!;
  }

  it('can retry loading the charger catalogue after an error', async () => {
    expect(root.querySelector('.charger-panel [role="status"]')?.textContent).toContain('Loading chargers');
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();

    expect(root.querySelector('.charger-panel [role="alert"]')?.textContent).toContain('Could not load chargers.');
    root.querySelector<HTMLButtonElement>('.charger-panel .retry-button')!.click();
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush([charger]);
    await fixture.whenStable();

    expect(root.querySelector('.charger-option')?.textContent).toContain(charger.location);
    expect(root.querySelector('.charger-panel [role="alert"]')).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('.reserve-button')?.disabled).toBe(true);
  });

  it('sends the local start time as UTC and shows the confirmed reservation', async () => {
    const submit = await fillReservation('15');
    const start = new Date(2026, 6, 3, 15, 35).toISOString();
    const end = new Date(2026, 6, 3, 17, 35).toISOString();

    expect(submit.disabled).toBe(false);
    submit.click();

    const request = http.expectOne({ method: 'POST', url: `${api}/reservations` });
    expect(request.request.body).toEqual({ chargerId: charger.id, startsAt: start, hours: 2 });
    expect(request.request.withCredentials).toBe(true);
    await fixture.whenStable();
    expect(submit.disabled).toBe(true);

    request.flush({ id: 'booking-1', chargerId: charger.id, startsAtUtc: start, endsAtUtc: end }, { status: 201, statusText: 'Created' });
    await fixture.whenStable();

    const confirmation = root.querySelector('.confirmation')?.textContent;
    expect(confirmation).toContain('Reservation confirmed');
    expect(confirmation).toContain(charger.location);
    expect(confirmation).toContain('15:35');
    expect(confirmation).toContain('17:35');
    expect(submit.disabled).toBe(true);
  });

  it('rejects a start time earlier than the current time without making a request', async () => {
    const submit = await fillReservation('08');
    submit.click();
    await fixture.whenStable();

    http.expectNone(`${api}/reservations`);
    expect(root.querySelector('.booking-error')?.textContent).toContain('Choose a start time in the future.');
  });

  it('shows the booking conflict and keeps the selected time for another attempt', async () => {
    const submit = await fillReservation('15');
    const error = 'Charger is already reserved for this time.';
    submit.click();
    http.expectOne({ method: 'POST', url: `${api}/reservations` }).flush({ error }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    expect(root.querySelector('.booking-error')?.textContent).toContain(error);
    expect(root.querySelector('.confirmation')).toBeNull();
    expect(root.querySelector<HTMLSelectElement>('select[name="startHour"]')?.value).toBe('15');
    expect(submit.disabled).toBe(false);
  });
});
