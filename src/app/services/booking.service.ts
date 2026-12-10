import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ChargerResponse } from '../interfaces/charger-response.interface';
import { ReservationResponse } from '../interfaces/reservation-response.interface';

@Injectable({ providedIn: 'root' })
export class BookingService {
  constructor(private http: HttpClient) { }

  getChargers(): Observable<ChargerResponse[]> {
    return this.http.get<ChargerResponse[]>(`${environment.apiUrl}/chargers`);
  }

  reserve(chargerId: string, startsAt: string, hours: number): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${environment.apiUrl}/reservations`, { chargerId, startsAt, hours }, { withCredentials: true });
  }
}
