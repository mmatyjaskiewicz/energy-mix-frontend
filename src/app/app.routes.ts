import { Routes } from '@angular/router';
import {DashboardComponent} from './pages/dashboard-component/dashboard.component';
import { AccountComponent } from './pages/account-component/account.component';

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
];
