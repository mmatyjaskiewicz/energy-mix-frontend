import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EnergyMixResponse } from '../interfaces/energy-mix-response.interface';
import { Observable } from 'rxjs';
import { ChargingWindowResponse } from '../interfaces/charging-window-response.interface';
import { environment } from '../../environments/environment';


@Injectable({
  providedIn: 'root'
})

export class EnergyMixService {
  private readonly carbonIntensityUrl = `${environment.apiUrl}/carbonintensity`;

  constructor(private http: HttpClient) { }

  getEnergyMix(): Observable<EnergyMixResponse[]> {
    return this.http.get<EnergyMixResponse[]>(`${this.carbonIntensityUrl}/energy-mix`);
  }

  getChargingWindow(hours: number) {
    return this.http.post<ChargingWindowResponse>(`${this.carbonIntensityUrl}/charging-window`, { hours: hours });
  }
}
