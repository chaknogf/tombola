import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TombolaComponent } from './tombola.component';

function fakeContext() {
  const gradient = { addColorStop: () => undefined };
  return {
    scale: () => undefined,
    clearRect: () => undefined,
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    beginPath: () => undefined,
    arc: () => undefined,
    fill: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    translate: () => undefined,
    rotate: () => undefined,
    stroke: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    fillRect: () => undefined,
    fillText: () => undefined,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: '',
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
  };
}

describe('TombolaComponent', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeContext() as never);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({ imports: [TombolaComponent] }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('creates the component with the full range in the drum', () => {
    const fixture = TestBed.createComponent(TombolaComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.total()).toBe(75);
    expect(component.remaining().length).toBe(75);
    expect(component.drawn().length).toBe(0);
  });

  it('draws a unique number and updates the history', () => {
    const fixture = TestBed.createComponent(TombolaComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.onMain();
    expect(component.busy()).toBe(true);

    vi.advanceTimersByTime(2400);

    expect(component.busy()).toBe(false);
    expect(component.drawn().length).toBe(1);
    expect(component.remaining().length).toBe(74);
    expect(component.remaining()).not.toContain(component.drawn()[0]);
  });

  it('resets the draw when the range changes', () => {
    const fixture = TestBed.createComponent(TombolaComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.setRange({ target: { value: '10' } } as unknown as Event, 'min');
    component.setRange({ target: { value: '20' } } as unknown as Event, 'max');

    expect(component.total()).toBe(11);
    expect(component.remaining()).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });
});
