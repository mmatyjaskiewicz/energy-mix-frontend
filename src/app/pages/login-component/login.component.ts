import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { finalize } from 'rxjs';
import { UserResponse } from '../../interfaces/user-response.interface';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly user = signal<UserResponse | null>(null);
  protected readonly isCheckingSession = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected username = '';
  protected password = '';

  ngOnInit(): void {
    this.authService.getCurrentUser().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isCheckingSession.set(false)),
    ).subscribe({
      next: user => this.user.set(user),
      error: () => this.errorMessage.set('Could not check your session. Please try signing in.'),
    });
  }

  protected login(form: NgForm): void {
    if (form.invalid || this.isSubmitting()) return;

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    this.authService.login(this.username, this.password).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: user => {
        this.user.set(user);
        this.password = '';
      },
      error: (error: HttpErrorResponse) => this.errorMessage.set(
        error.status === 401 ? 'Incorrect username or password.' : 'Could not sign in. Please try again.',
      ),
    });
  }

  protected logout(): void {
    if (this.isSubmitting()) return;

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    this.authService.logout().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: () => this.user.set(null),
      error: (error: HttpErrorResponse) => {
        if (error.status === 401) this.user.set(null);
        else this.errorMessage.set('Could not sign out. Please try again.');
      },
    });
  }
}
