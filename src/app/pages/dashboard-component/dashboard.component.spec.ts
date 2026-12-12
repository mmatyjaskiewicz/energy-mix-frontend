import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { EnergyMixCardComponent } from '../../components/energy-mix-card/energy-mix-card.component';
import { EnergyMixChartComponent } from '../../components/energy-mix-chart/energy-mix-chart.component';
import { EnergySourceResponse } from '../../interfaces/energy-source-response.interface';
import { DashboardComponent } from './dashboard.component';

@Component({ selector: 'app-energy-mix-chart', template: '' })
class EnergyMixChartStub {
  readonly sources = input.required<EnergySourceResponse[]>();
  readonly cleanEnergyPercentage = input.required<number>();
}

describe('dashboard forecast and charging window', () => {
  const carbonApi = `${environment.apiUrl}/carbonintensity`;
  const forecast = [
    { date: '2026-07-03', cleanEnergyPercentage: 47, sources: [] },
    { date: '2026-07-04', cleanEnergyPercentage: 75.1, sources: [] },
    { date: '2026-07-05', cleanEnergyPercentage: 60, sources: [] },
  ];
  let fixture: ComponentFixture<DashboardComponent>;
  let root: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).overrideComponent(EnergyMixCardComponent, {
      remove: { imports: [EnergyMixChartComponent] },
      add: { imports: [EnergyMixChartStub] },
    });

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('renders the forecast and marks only the day with the highest clean energy share', async () => {
    expect(root.querySelector('.forecast-state')?.textContent).toContain('Loading energy data');
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush(forecast);
    await fixture.whenStable();

    expect(root.querySelectorAll('.forecast-card')).toHaveLength(3);
    expect(root.querySelectorAll('.forecast-highlight')).toHaveLength(1);
    expect(root.querySelector('.forecast-highlight h3')?.textContent).toContain('4 Jul');
    expect(root.querySelector('.forecast-highlight .cleanest-label')?.textContent).toBe('Cleanest day');
  });

  it('shows that the forecast is partial when only one day is available', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush([forecast[0]]);
    await fixture.whenStable();

    expect(root.querySelectorAll('.forecast-card')).toHaveLength(1);
    expect(root.querySelector('.partial-forecast')?.textContent).toContain('1 day.');
    expect(root.querySelector('.cleanest-label')).toBeNull();
  });

  it('offers a retry when the forecast fails and shows the new data after retry', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(root.querySelector('.forecast-state')?.textContent).toContain('Failed to load energy mix data.');

    root.querySelector<HTMLButtonElement>('.forecast .retry-button')!.click();
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush(forecast);
    await fixture.whenStable();

    expect(root.querySelector('.forecast-state')).toBeNull();
    expect(root.querySelectorAll('.forecast-card')).toHaveLength(3);
  });

  it('shows an empty state when the forecast contains no days', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush([]);
    await fixture.whenStable();

    expect(root.querySelector('.forecast-state')?.textContent).toContain('No forecast data is available right now.');
    expect(root.querySelector('.forecast-card')).toBeNull();
  });

  it('shows that the forecast is rate limited even when Retry-After is unavailable', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush(null, { status: 429, statusText: 'Too Many Requests' });
    await fixture.whenStable();

    expect(root.querySelector('.forecast-state [role="status"]')?.textContent).toBe('Too many requests. Please try again later.');
  });

  it('sends the selected duration and displays the recommendation', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush([]);
    await fixture.whenStable();
    const duration = root.querySelector<HTMLSelectElement>('#hours')!;
    duration.selectedIndex = 2;
    duration.dispatchEvent(new Event('change'));
    const submit = root.querySelector<HTMLButtonElement>('.charging-form button')!;
    submit.click();

    const request = http.expectOne({ method: 'POST', url: `${carbonApi}/charging-window` });
    expect(request.request.body).toEqual({ hours: 3 });
    await fixture.whenStable();
    expect(submit.disabled).toBe(true);

    request.flush({ start: '2026-07-03T10:00:00', end: '2026-07-03T13:00:00', averageCleanEnergyPercentage: 75 });
    await fixture.whenStable();

    expect(root.querySelector('.result-card')?.textContent).toContain('Recommended window');
    expect(root.querySelector('.result-card')?.textContent).toContain('75%');
    expect(submit.disabled).toBe(false);
  });

  it('displays the API error when the requested charging window is unavailable', async () => {
    http.expectOne({ method: 'GET', url: `${carbonApi}/energy-mix` }).flush([]);
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('.charging-form button')!.click();

    const error = 'Hours must be between 1 and 6.';
    http.expectOne({ method: 'POST', url: `${carbonApi}/charging-window` }).flush({ error }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(root.querySelector('.window-error')?.textContent).toBe(error);
    expect(root.querySelector('.result-card')).toBeNull();
  });
});
