import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BookingPreviewComponent } from '../../components/booking-preview/booking-preview.component';
import { EnergyMixChartComponent } from '../../components/energy-mix-chart/energy-mix-chart.component';
import { ChargingWindowResponse } from '../../interfaces/charging-window-response.interface';
import { EnergyMixResponse } from '../../interfaces/energy-mix-response.interface';
import { EnergyMixService } from '../../services/energy-mix.service';
import { rateLimitMessage } from '../../utils/rate-limit-message';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, DecimalPipe, FormsModule, BookingPreviewComponent, EnergyMixChartComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly durations = [1, 2, 3, 4, 5, 6];

  energyMixes: EnergyMixResponse[] = [];
  cleanestDate?: string;
  hours = 1;
  chargingWindow?: ChargingWindowResponse;
  windowErrorMessage = '';
  energyMixErrorMessage = '';
  isLoading = false;
  isFindingWindow = false;

  constructor(private energyMixService: EnergyMixService, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.loadForecast();
  }

  loadForecast(): void {
    if (this.isLoading) return;

    this.isLoading = true;
    this.energyMixErrorMessage = '';
    this.energyMixService.getEnergyMix().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => {
        this.energyMixes = data;
        this.cleanestDate = data.length > 1
          ? data.reduce((best, day) => day.cleanEnergyPercentage > best.cleanEnergyPercentage ? day : best).date
          : undefined;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.energyMixErrorMessage = rateLimitMessage(error) ?? 'Failed to load energy mix data.';
        this.cdr.markForCheck();
      },
    });
  }

  findChargingWindow(): void {
    if (this.isFindingWindow) return;

    this.windowErrorMessage = '';
    this.chargingWindow = undefined;
    this.isFindingWindow = true;
    this.energyMixService.getChargingWindow(this.hours).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: response => {
        this.chargingWindow = response;
        this.isFindingWindow = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        this.windowErrorMessage = rateLimitMessage(error) ?? error.error?.error ?? 'An unexpected error occurred.';
        this.isFindingWindow = false;
        this.cdr.markForCheck();
      },
    });
  }
}
