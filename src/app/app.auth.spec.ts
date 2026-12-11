import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../environments/environment';
import { App } from './app';
import { routes } from './app.routes';
import { UserResponse } from './interfaces/user-response.interface';

describe('account and session', () => {
  const api = environment.apiUrl;
  const user: UserResponse = { id: 'user-1', username: 'GridTester' };
  const password = 'test-password';
  let fixture: ComponentFixture<App>;
  let root: HTMLElement;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });

    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(App);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    delete document.documentElement.dataset['theme'];
  });

  function restoreSession(account: UserResponse | null = null): void {
    const request = http.expectOne({ method: 'GET', url: `${api}/auth/me` });
    expect(request.request.withCredentials).toBe(true);

    if (account) request.flush(account);
    else request.flush(null, { status: 401, statusText: 'Unauthorized' });
  }

  async function submitCredentials(username = user.username): Promise<void> {
    const usernameField = root.querySelector<HTMLInputElement>('input[name="username"]')!;
    const passwordField = root.querySelector<HTMLInputElement>('input[name="password"]')!;
    usernameField.value = username;
    usernameField.dispatchEvent(new Event('input'));
    passwordField.value = password;
    passwordField.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
  }

  async function loadDashboard(): Promise<void> {
    await fixture.whenStable();
    expect(router.url).toBe('/');
    http.expectOne({ method: 'GET', url: `${api}/carbonintensity/energy-mix` }).flush([]);
    await fixture.whenStable();
  }

  it('restores a session and updates the dashboard after signing out', async () => {
    restoreSession(user);
    await router.navigateByUrl('/');
    await loadDashboard();

    expect(root.querySelector('.booking-actions a')?.getAttribute('href')).toBe('/booking');
    const signOut = root.querySelector<HTMLButtonElement>('.site-nav button.sign-in')!;
    expect(signOut.textContent).toContain('Sign out');
    signOut.click();
    const request = http.expectOne({ method: 'POST', url: `${api}/auth/logout` });
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(root.querySelector('.site-nav a.sign-in')?.textContent).toContain('Sign in');
    expect(root.querySelector('.booking-actions a')?.getAttribute('href')).toBe('/login');
    expect(root.querySelector('.bookings-trigger')).toBeNull();
  });

  it('redirects a signed-out user who opens the booking URL directly', async () => {
    const navigation = router.navigateByUrl('/booking');
    restoreSession();
    await navigation;
    await fixture.whenStable();

    expect(router.url).toBe('/login');
    expect(root.querySelector('h1')?.textContent).toContain('Sign in');
    http.expectNone(`${api}/chargers`);
  });

  it('opens the booking page after restoring a valid session', async () => {
    const navigation = router.navigateByUrl('/booking');
    restoreSession(user);
    await navigation;
    await fixture.whenStable();
    http.expectOne({ method: 'GET', url: `${api}/chargers` }).flush([]);
    await fixture.whenStable();

    expect(router.url).toBe('/booking');
    expect(root.querySelector('.page-heading h1')?.textContent).toBe('Book a charger');
  });

  it('shows invalid credentials on the login screen', async () => {
    restoreSession();
    await router.navigateByUrl('/login');
    await fixture.whenStable();
    await submitCredentials();

    const request = http.expectOne({ method: 'POST', url: `${api}/auth/login` });
    expect(request.request.body).toEqual({ username: user.username, password });
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(router.url).toBe('/login');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Incorrect username or password.');
  });

  it('signs the new user in after successful registration', async () => {
    restoreSession();
    await router.navigateByUrl('/register');
    await fixture.whenStable();
    await submitCredentials('gridtester');

    const registration = http.expectOne({ method: 'POST', url: `${api}/auth/register` });
    expect(registration.request.body).toEqual({ username: 'gridtester', password });
    expect(registration.request.withCredentials).toBe(true);
    http.expectNone(`${api}/auth/login`);
    registration.flush(user, { status: 201, statusText: 'Created' });
    const login = http.expectOne({ method: 'POST', url: `${api}/auth/login` });
    expect(login.request.body).toEqual({ username: user.username, password });
    expect(login.request.withCredentials).toBe(true);
    login.flush(user);
    await loadDashboard();

    expect(root.querySelector('.site-nav button.sign-in')?.textContent).toContain('Sign out');
  });

  it('shows a conflict for a duplicate username and skips sign-in', async () => {
    restoreSession();
    await router.navigateByUrl('/register');
    await fixture.whenStable();
    await submitCredentials();

    http.expectOne({ method: 'POST', url: `${api}/auth/register` }).flush(null, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    expect(router.url).toBe('/register');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Username is already taken.');
    http.expectNone(`${api}/auth/login`);
  });
});
