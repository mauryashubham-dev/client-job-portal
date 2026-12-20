import { TestBed } from '@angular/core/testing';
import { Loader } from '@shared/components/loader';
import { describe, it, expect, vi } from 'vitest';
import { Portal, nextStage, stages } from './portal';
describe('Application decisions', () => {
  it('offers only the next hiring step', () =>
    expect(stages.map(nextStage)).toEqual([
      'UNDER_REVIEW',
      'SHORTLISTED',
      'INTERVIEW',
      'SELECTED',
      null,
      null,
    ]));
});

describe('Numeric text fields', () => {
  it.each(['800000', '0', ''])('keeps "%s" as text', (value) => {
    const field = document.createElement('input');
    field.value = value;
    expect(Portal.prototype.digits({ target: field } as unknown as Event, '12')).toBe(value);
  });
  it.each(['2e4', '-5', '1.2', '+3', '12abc'])('rejects "%s" without changing its magnitude', (value) => {
    const field = document.createElement('input');
    field.value = value;
    expect(Portal.prototype.digits({ target: field } as unknown as Event, '12')).toBe('12');
    expect(field.value).toBe('12');
  });
});

describe('Portal loading', () => {
  it('keeps the same eight-second timer when switching to search results', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(Loader);
    try {
      fixture.componentRef.setInput('message', 'Loading jobs');
      fixture.detectChanges();
      const status = fixture.nativeElement.querySelector('[role=status]');
      expect(status.textContent).toContain('Loading jobs');
      vi.advanceTimersByTime(7999);
      fixture.componentRef.setInput('rows', true);
      fixture.detectChanges();
      expect(status.querySelectorAll('.placeholder')).toHaveLength(3);
      expect(status.textContent).not.toContain('longer than usual');
      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      expect(status.textContent).toContain('longer than usual');
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });
});
