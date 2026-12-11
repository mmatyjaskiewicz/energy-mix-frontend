import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm, NgModel } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { rateLimitMessage } from '../../utils/rate-limit-message';

type RegistrationField = 'Username' | 'Password';

@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.css',
})
export class AccountComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly navigationState = this.router.currentNavigation()?.extras.state;

  protected readonly auth = inject(AuthService);
  protected readonly isRegistering = inject(ActivatedRoute).snapshot.data['mode'] === 'register';
  protected readonly registeredUsername = this.navigationState?.['registeredUsername'] as string | undefined;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal((this.navigationState?.['signInError'] as string | undefined) ?? '');
  protected readonly registrationErrors = signal<Partial<Record<RegistrationField, string>>>({});
  protected readonly usernameMinimum = 4;
  protected readonly passwordMinimum = 6;
  protected readonly nonBlank = /\S/;
  protected username = this.registeredUsername ?? '';
  protected password = '';

  protected submit(form: NgForm): void {
    if (form.invalid || this.isSubmitting() || this.auth.isCheckingSession()) return;

    this.errorMessage.set('');
    this.registrationErrors.set({});
    this.isSubmitting.set(true);
    const { username, password } = this;
    const request = this.isRegistering
      ? this.auth.register(username, password).pipe(
        switchMap(user => this.auth.login(user.username, password).pipe(
          catchError((error: HttpErrorResponse) => {
            void this.router.navigate(['/login'], {
              replaceUrl: true,
              state: { registeredUsername: user.username, signInError: rateLimitMessage(error) },
            });
            return EMPTY;
          }),
        )),
      )
      : this.auth.login(username, password);
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: () => {
        this.password = '';
        void this.router.navigate(['/'], { replaceUrl: true });
      },
      error: (error: HttpErrorResponse) => {
        const limitMessage = rateLimitMessage(error);
        if (limitMessage) {
          this.errorMessage.set(limitMessage);
          return;
        }

        if (this.isRegistering) {
          if (error.status === 400 && this.showRegistrationErrors(error)) return;
          this.errorMessage.set(error.status === 409 ? 'Username is already taken.' : 'Could not create your account. Please try again.');
        } else {
          this.errorMessage.set(error.status === 401 ? 'Incorrect username or password.' : 'Could not sign in. Please try again.');
        }
      },
    });
  }

  protected fieldError(field: RegistrationField, input: NgModel, minimum: number): string | undefined {
    const apiError = this.registrationErrors()[field];
    if (apiError || !input.touched) return apiError;
    if (input.hasError('required') || input.hasError('pattern')) return `${field} is required.`;
    if (input.hasError('minlength')) return `${field} must be at least ${minimum} characters.`;
    return undefined;
  }

  protected clearFieldError(field: RegistrationField): void {
    if (this.registrationErrors()[field]) {
      this.registrationErrors.update(errors => ({ ...errors, [field]: undefined }));
    }
  }

  private showRegistrationErrors(error: HttpErrorResponse): boolean {
    const fields = error.error?.errors;
    const username = fields?.Username?.[0];
    const password = fields?.Password?.[0];
    if (typeof username !== 'string' && typeof password !== 'string') return false;

    this.registrationErrors.set({
      Username: typeof username === 'string' ? username : undefined,
      Password: typeof password === 'string' ? password : undefined,
    });
    return true;
  }
}
