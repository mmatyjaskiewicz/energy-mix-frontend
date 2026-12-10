import { DatePipe } from '@angular/common';
import { Component, ElementRef, Injector, afterNextRender, computed, inject, model, signal } from '@angular/core';

@Component({
  selector: 'app-booking-calendar',
  imports: [DatePipe],
  templateUrl: './booking-calendar.component.html',
  styleUrl: './booking-calendar.component.css',
  host: {
    '(document:click)': 'closeOnExit($event.target)',
    '(focusout)': 'closeOnExit($event.relatedTarget)',
  },
})
export class BookingCalendarComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly value = model('');
  protected readonly today = signal(new Date());
  protected readonly open = signal(false);
  protected readonly activeDate = signal(this.today());
  protected readonly selectedDate = computed(() => this.value() ? new Date(this.value() + 'T00:00:00') : null);
  protected readonly weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  protected readonly monthStart = computed(() => new Date(this.activeDate().getFullYear(), this.activeDate().getMonth(), 1));
  protected readonly canGoBack = computed(() => this.monthStart() > new Date(this.today().getFullYear(), this.today().getMonth(), 1));
  protected readonly activeKey = computed(() => this.dateKey(this.activeDate()));
  protected readonly todayKey = computed(() => this.dateKey(this.today()));
  protected readonly days = computed(() => {
    const month = this.monthStart();
    const offset = (month.getDay() + 6) % 7;

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(month.getFullYear(), month.getMonth(), index + 1 - offset);
      return { date, key: this.dateKey(date), inMonth: date.getMonth() === month.getMonth() };
    });
  });

  protected toggleCalendar(): void {
    if (this.open()) {
      this.closeCalendar();
      return;
    }

    this.today.set(new Date());
    this.setActive(this.selectedDate() ?? this.today());
    this.open.set(true);
    this.focusActiveDay();
  }

  protected closeCalendar(): void {
    this.open.set(false);
    this.host.nativeElement.querySelector<HTMLButtonElement>('.date-trigger')?.focus();
  }

  protected dismissCalendar(event: Event): void {
    if (!this.open()) return;

    event.preventDefault();
    this.closeCalendar();
  }

  protected closeOnExit(target: EventTarget | null): void {
    if (this.open() && target instanceof Node && !this.host.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  protected selectDate(date: Date): void {
    this.value.set(this.dateKey(date));
    this.closeCalendar();
  }

  protected moveMonth(offset: number): void {
    const date = this.activeDate();
    const lastDay = new Date(date.getFullYear(), date.getMonth() + offset + 1, 0).getDate();
    this.setActive(new Date(date.getFullYear(), date.getMonth() + offset, Math.min(date.getDate(), lastDay)));
  }

  protected handleDayKey(event: KeyboardEvent, date: Date): void {
    const movements: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -((date.getDay() + 6) % 7),
      End: 6 - ((date.getDay() + 6) % 7),
    };

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      this.moveMonth(event.key === 'PageUp' ? -1 : 1);
    } else if (movements[event.key] !== undefined) {
      this.setActive(new Date(date.getFullYear(), date.getMonth(), date.getDate() + movements[event.key]));
    } else {
      return;
    }

    event.preventDefault();
    this.focusActiveDay();
  }

  private setActive(date: Date): void {
    this.activeDate.set(this.dateKey(date) < this.todayKey() ? this.today() : date);
  }

  private focusActiveDay(): void {
    afterNextRender(() => {
      this.host.nativeElement.querySelector<HTMLButtonElement>('[tabindex="0"].calendar-day')?.focus();
    }, { injector: this.injector });
  }

  private dateKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
}
