import { EnergySourceResponse } from './energy-source-response.interface';

export interface EnergyMixResponse {
  date: string;
  cleanEnergyPercentage: number;
  sources: EnergySourceResponse[];
}
