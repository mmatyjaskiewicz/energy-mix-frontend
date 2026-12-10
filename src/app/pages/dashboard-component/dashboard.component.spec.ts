import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { EnergyMixService } from '../../services/energy-mix.service';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

describe('DashboardComponent', () => {

  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  const energyMixServiceMock = {
    getEnergyMix: vi.fn(),
    getChargingWindow: vi.fn()
  };

  beforeEach(async () => {

    energyMixServiceMock.getEnergyMix.mockReturnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: EnergyMixService,
          useValue: energyMixServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {

    expect(component).toBeTruthy();

  });

  it('should load energy mixes on init', () => {

    component.ngOnInit();

    expect(energyMixServiceMock.getEnergyMix)
      .toHaveBeenCalledTimes(1);

  });

  it('should set charging window when request succeeds', () => {

    const mockResponse = {
      start: '2026-07-03T10:00:00',
      end: '2026-07-03T12:00:00',
      averageCleanEnergyPercentage: 75
    };

    energyMixServiceMock.getChargingWindow
      .mockReturnValue(of(mockResponse));

    component.findChargingWindow();

    expect(energyMixServiceMock.getChargingWindow)
      .toHaveBeenCalledWith(1);

    expect(component.chargingWindow)
      .toEqual(mockResponse);

    expect(component.windowErrorMessage)
      .toBe('');

  });

  it('should display error message when energy mix request fails', () => {

    energyMixServiceMock.getEnergyMix.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.ngOnInit();

    expect(component.energyMixErrorMessage)
      .toBe('Failed to load energy mix data.');

    expect(component.isLoading)
      .toBe(false);

  });

  it('should display error message when charging window request fails', () => {

    const errorResponse = {
      error: {
        error: 'Hours must be between 1 and 6.'
      }
    };

    energyMixServiceMock.getChargingWindow.mockReturnValue(
      throwError(() => errorResponse)
    );

    component.findChargingWindow();

    expect(component.chargingWindow)
      .toBeUndefined();

    expect(component.windowErrorMessage)
      .toBe('Hours must be between 1 and 6.');

  });
});
