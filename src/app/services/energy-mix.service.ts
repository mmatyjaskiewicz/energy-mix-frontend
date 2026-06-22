import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EnergyMixResponse } from '../interfaces/energy-mix-response.interface';
import { Observable } from 'rxjs';
import { ChargingWindowResponse } from '../interfaces/charging-window-response.interface';
import { environment } from '../../enviroments/enviroment';


@Injectable({
  providedIn: 'root'
})

export class EnergyMixService {
  private apiUrl = 'http://localhost:5001/api/carbonintensity';

  constructor(private http: HttpClient) { }

  getEnergyMix(): Observable<EnergyMixResponse[]> {
    return this.http.get<EnergyMixResponse[]>(`${environment.apiUrl}/energy-mix`);
  }

  getChargingWindow(hours: number) {
    return this.http.post<ChargingWindowResponse>(`${environment.apiUrl}/charging-window`, { hours: hours });
  }
}
