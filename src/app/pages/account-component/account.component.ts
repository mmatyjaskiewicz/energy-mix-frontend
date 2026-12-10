import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { UserResponse } from '../../interfaces/user-response.interface';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.css',
})
export class AccountComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly isRegistering = inject(ActivatedRoute).snapshot.data['mode'] === 'register';
  protected readonly registeredUsername = this.router.currentNavigation()?.extras.state?.['registeredUsername'] as string | undefined;
  protected readonly user = signal<UserResponse | null>(null);
  protected readonly isCheckingSession = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected username = this.registeredUsername ?? '';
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

  protected submit(form: NgForm): void {
    if (form.invalid || this.isSubmitting()) return;

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    const request = this.isRegistering
      ? this.authService.register(this.username, this.password)
      : this.authService.login(this.username, this.password);
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: user => {
        this.password = '';
        if (this.isRegistering) {
          void this.router.navigate(['/login'], { state: { registeredUsername: user.username } });
        } else {
          this.user.set(user);
        }
      },
      error: (error: HttpErrorResponse) => {
        if (this.isRegistering) {
          this.errorMessage.set(error.status === 409 ? 'Username is already taken.' : 'Could not create your account. Please try again.');
        } else {
          this.errorMessage.set(error.status === 401 ? 'Incorrect username or password.' : 'Could not sign in. Please try again.');
        }
      },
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
