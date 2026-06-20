import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { EnergyMixResponse } from '../../interfaces/energy-mix-response.interface';
import { EnergyMixService } from '../../services/energy-mix.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [ CommonModule ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})

export class DashboardComponent {

  energyMixes: EnergyMixResponse[] = [];

  constructor(private energyMixService: EnergyMixService, private cdr: ChangeDetectorRef) { }

  ngOnInit(): void {
    this.energyMixService.getEnergyMix().subscribe(data => {
      this.energyMixes = data;
      this.createCharts();
      this.cdr.detectChanges();
    });
  }

  private createCharts(): void {

    setTimeout(() => {
      this.energyMixes.forEach((mix, index) => {

        const canvas = document.getElementById(`chart${index}`) as HTMLCanvasElement;

        if (!canvas) {
          console.error(`chart${index} not found`);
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
                display: false
              }
            }
          }
        });

      });
    });
  }
}
