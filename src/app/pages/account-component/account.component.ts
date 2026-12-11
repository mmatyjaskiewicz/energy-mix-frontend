import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, switchMap } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink],
  templateUrl: './account.component.html',
  styleUrl: './account.component.css',
})
export class AccountComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly auth = inject(AuthService);
  protected readonly isRegistering = inject(ActivatedRoute).snapshot.data['mode'] === 'register';
  protected readonly registeredUsername = this.router.currentNavigation()?.extras.state?.['registeredUsername'] as string | undefined;
  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected username = this.registeredUsername ?? '';
  protected password = '';

  protected submit(form: NgForm): void {
    if (form.invalid || this.isSubmitting() || this.auth.isCheckingSession()) return;

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    const { username, password } = this;
    const request = this.isRegistering
      ? this.auth.register(username, password).pipe(
        switchMap(user => this.auth.login(user.username, password).pipe(
          catchError(() => {
            void this.router.navigate(['/login'], { replaceUrl: true, state: { registeredUsername: user.username } });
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
        if (this.isRegistering) {
          this.errorMessage.set(error.status === 409 ? 'Username is already taken.' : 'Could not create your account. Please try again.');
        } else {
          this.errorMessage.set(error.status === 401 ? 'Incorrect username or password.' : 'Could not sign in. Please try again.');
        }
      },
    });
  }
}
