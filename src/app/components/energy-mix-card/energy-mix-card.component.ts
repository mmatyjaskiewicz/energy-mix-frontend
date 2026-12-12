import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { EnergyMixResponse } from '../../interfaces/energy-mix-response.interface';
import { EnergyMixChartComponent } from '../energy-mix-chart/energy-mix-chart.component';

@Component({
  selector: 'app-energy-mix-card',
  imports: [DatePipe, EnergyMixChartComponent],
  templateUrl: './energy-mix-card.component.html',
  styleUrl: './energy-mix-card.component.css',
})
export class EnergyMixCardComponent {
  readonly mix = input.required<EnergyMixResponse>();
  readonly isCleanest = input(false);
}
