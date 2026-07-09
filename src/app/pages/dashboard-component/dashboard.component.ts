import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { EnergyMixResponse } from '../../interfaces/energy-mix-response.interface';
import { EnergyMixService } from '../../services/energy-mix.service';
import { ChargingWindowResponse } from '../../interfaces/charging-window-response.interface';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [ CommonModule, FormsModule ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})

export class DashboardComponent {

  energyMixes: EnergyMixResponse[] = [];

  hours = 1;

  chargingWindow?: ChargingWindowResponse;

  windowErrorMessage = '';

  energyMixErrorMessage = '';

  isLoading = false;

  constructor(private energyMixService: EnergyMixService, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.isLoading = true;

    this.energyMixService.getEnergyMix().subscribe({
      next: (data: EnergyMixResponse[]) => {
        this.energyMixes = data;
        this.createCharts();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.energyMixErrorMessage = 'Failed to load energy mix data.';
        this.cdr.detectChanges();
      }
    });
  }

  private createCharts(): void {
    setTimeout(() => {
      this.energyMixes.forEach((mix, index) => {

        const canvas = document.getElementById(`chart${index}`) as HTMLCanvasElement;

        if (!canvas) {
          console.error(`chart${index} not found.`);
          return;
        }

        new Chart(canvas, {
          type: 'pie',
          data: {
            labels: mix.sources.map(x => x.fuel),
            datasets: [{
              data: mix.sources.map(x => x.averagePercentage)
            }]
          },
          options: {
            plugins: {
              legend: {
                display: true,
                position: 'left',
                labels:{
                  color: '#ffffff'
                }
              }
            }
          }
        });

      });
    });
  }

  findChargingWindow(): void {

    this.windowErrorMessage = '';

    this.energyMixService
      .getChargingWindow(this.hours)
      .subscribe({
        next: response => {
          this.chargingWindow = response;
          this.cdr.detectChanges();
          console.log(response);
        },
        error: error => {
          this.chargingWindow = undefined;
          this.windowErrorMessage = error.error.error ?? "An unexpected error occurred.";
          this.cdr.detectChanges();
          console.error(error);
        }
      });
  }
}
