import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { ArcElement, Chart, ChartData, DoughnutController, Tooltip } from 'chart.js';
import { EnergySourceResponse } from '../../interfaces/energy-source-response.interface';

Chart.register(DoughnutController, ArcElement, Tooltip);

const fuelColors: Record<string, string> = {
  biomass: '#9072b7',
  coal: '#475569',
  gas: '#d78b51',
  hydro: '#279db0',
  imports: '#aac6ab',
  nuclear: '#5877ba',
  other: '#a0aca8',
  solar: '#ebc457',
  wind: '#278469',
};

@Component({
  selector: 'app-energy-mix-chart',
  imports: [DecimalPipe, TitleCasePipe],
  templateUrl: './energy-mix-chart.component.html',
  styleUrl: './energy-mix-chart.component.css',
})
export class EnergyMixChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) sources: EnergySourceResponse[] = [];
  @Input({ required: true }) cleanEnergyPercentage = 0;
  @ViewChild('canvas') private canvas!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart<'doughnut', number[], string>;

  ngAfterViewInit(): void {
    this.chart = new Chart<'doughnut', number[], string>(this.canvas.nativeElement, {
      type: 'doughnut',
      data: this.getChartData(),
      options: { animation: false, maintainAspectRatio: false, cutout: '69%' },
    });
  }

  ngOnChanges(): void {
    if (!this.chart) return;
    this.chart.data = this.getChartData();
    this.chart.update();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  protected colorFor(fuel: string): string {
    return fuelColors[fuel.toLowerCase()] ?? '#96a69d';
  }

  private getChartData(): ChartData<'doughnut', number[], string> {
    return {
      labels: this.sources.map(source => source.fuel),
      datasets: [{
        data: this.sources.map(source => source.averagePercentage),
        backgroundColor: this.sources.map(source => this.colorFor(source.fuel)),
        borderWidth: 0,
        borderRadius: 4,
        spacing: 2,
        hoverOffset: 3,
      }],
    };
  }
}
