import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EnergyMixResponse } from '../interfaces/energy-mix-response.interface';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})

export class EnergyMixService {
  private apiUrl = 'http://localhost:5001/api/carbonintensity';

  constructor(private http: HttpClient) {}

  getEnergyMix(): Observable<EnergyMixResponse[]> {
    return this.http.get<EnergyMixResponse[]>(`${this.apiUrl}/energy-mix`);
  }
}
