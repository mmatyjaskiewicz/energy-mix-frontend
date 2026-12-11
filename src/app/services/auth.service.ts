import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { catchError, finalize, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserResponse } from '../interfaces/user-response.interface';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authUrl = `${environment.apiUrl}/auth`;
  private readonly currentUser = signal<UserResponse | null>(null);
  private readonly checkingSession = signal(true);
  private readonly sessionCheckError = signal('');

  readonly user = this.currentUser.asReadonly();
  readonly isCheckingSession = this.checkingSession.asReadonly();
  readonly sessionError = this.sessionCheckError.asReadonly();

  constructor(private http: HttpClient) { }

  register(username: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.authUrl}/register`, { username, password }, { withCredentials: true });
  }

  login(username: string, password: string): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.authUrl}/login`, { username, password }, { withCredentials: true }).pipe(
      tap(user => {
        this.currentUser.set(user);
        this.sessionCheckError.set('');
      }),
    );
  }

  restoreSession(): void {
    this.checkingSession.set(true);
    this.sessionCheckError.set('');
    this.http.get<UserResponse>(`${this.authUrl}/me`, { withCredentials: true }).pipe(
      finalize(() => this.checkingSession.set(false)),
    ).subscribe({
      next: user => this.currentUser.set(user),
      error: (error: HttpErrorResponse) => {
        this.currentUser.set(null);
        if (error.status !== 401 && error.status !== 404) {
          this.sessionCheckError.set('Could not reach the account service. Please try again.');
        }
      },
    });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.authUrl}/logout`, null, { withCredentials: true }).pipe(
      catchError((error: HttpErrorResponse) => error.status === 401 ? of(undefined) : throwError(() => error)),
      tap(() => this.currentUser.set(null)),
    );
  }
}
