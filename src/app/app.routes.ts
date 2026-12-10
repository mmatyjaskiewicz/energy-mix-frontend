import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, Routes } from '@angular/router';
import { filter, map, take } from 'rxjs';
import {DashboardComponent} from './pages/dashboard-component/dashboard.component';
import { AccountComponent } from './pages/account-component/account.component';
import { AuthService } from './services/auth.service';

export const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
  },
  {
    path: 'login',
    component: AccountComponent,
  },
  {
    path: 'register',
    component: AccountComponent,
    data: { mode: 'register' },
  },
  {
    path: 'booking',
    loadComponent: () => import('./pages/booking-component/booking.component').then(module => module.BookingComponent),
    canActivate: [() => {
      const auth = inject(AuthService);
      const router = inject(Router);
      return toObservable(auth.isCheckingSession).pipe(
        filter(checking => !checking),
        take(1),
        map(() => auth.user() ? true : router.createUrlTree(['/login'])),
      );
    }],
  },
];
