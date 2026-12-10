import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserResponse } from '../interfaces/user-response.interface';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authUrl = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient) { }

  register(username: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.authUrl}/register`, { username, password }, { withCredentials: true });
  }

  login(username: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.authUrl}/login`, { username, password }, { withCredentials: true });
  }

  getCurrentUser(): Observable<UserResponse | null> {
    return this.http.get<UserResponse>(`${this.authUrl}/me`, { withCredentials: true }).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 404) return of(null);
        return throwError(() => error);
      }),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.authUrl}/logout`, null, { withCredentials: true });
  }
}
