import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BookingCalendarComponent } from './booking-calendar.component';

describe('booking calendar', () => {
  let fixture: ComponentFixture<BookingCalendarComponent>;
  let root: HTMLElement;
  let trigger: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 31, 12));
    TestBed.configureTestingModule({ imports: [BookingCalendarComponent] });

    fixture = TestBed.createComponent(BookingCalendarComponent);
    root = fixture.nativeElement;
    fixture.detectChanges();
    trigger = root.querySelector<HTMLButtonElement>('.date-trigger')!;
  });

  afterEach(() => vi.useRealTimers());

  function button(label: string): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  }

  async function press(key: string): Promise<void> {
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  }

  it('disables previous dates and focuses today when opened', async () => {
    trigger.click();
    await fixture.whenStable();

    expect(button('Wednesday, 30 December 2026').disabled).toBe(true);
    expect(button('Previous month').disabled).toBe(true);
    const today = button('Thursday, 31 December 2026');
    expect(today.disabled).toBe(false);
    expect(today.getAttribute('aria-current')).toBe('date');
    expect(document.activeElement).toBe(today);
  });

  it('moves focus into the next year by keyboard and restores trigger focus on Escape', async () => {
    trigger.click();
    await fixture.whenStable();
    await press('ArrowRight');

    expect(root.querySelector('#calendar-month')?.textContent).toBe('January 2027');
    expect(document.activeElement).toBe(button('Friday, 1 January 2027'));
    await press('Escape');

    expect(root.querySelector('.calendar')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(fixture.componentInstance.value()).toBe('');
  });

  it('keeps focus in the target month when it has fewer days', async () => {
    vi.setSystemTime(new Date(2027, 0, 31, 12));
    trigger.click();
    await fixture.whenStable();
    await press('PageDown');

    expect(root.querySelector('#calendar-month')?.textContent).toBe('February 2027');
    expect(document.activeElement).toBe(button('Sunday, 28 February 2027'));
  });

  it('keeps the selected date and focuses it when reopened', async () => {
    trigger.click();
    await fixture.whenStable();
    button('Next month').click();
    await fixture.whenStable();
    button('Friday, 15 January 2027').click();
    await fixture.whenStable();

    expect(fixture.componentInstance.value()).toBe('2027-01-15');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent).toContain('15 Jan 2027');
    trigger.click();
    await fixture.whenStable();

    const selected = button('Friday, 15 January 2027');
    expect(selected.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(selected);
  });
});
