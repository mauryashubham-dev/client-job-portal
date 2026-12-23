import { Pagination } from '@shared/components/pagination';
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
  it.each(['2e4', '-5', '1.2', '+3', '12abc'])(
    'rejects "%s" without changing its magnitude',
    (value) => {
      const field = document.createElement('input');
      field.value = value;
      expect(Portal.prototype.digits({ target: field } as unknown as Event, '12')).toBe('12');
      expect(field.value).toBe('12');
    },
  );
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

describe('Workspace pagination', () => {
  it('shows the last partial page and emits one reset when resizing', () => {
    const fixture = TestBed.createComponent(Pagination);
    const ref = fixture.componentRef;
    ref.setInput('total', 251);
    ref.setInput('size', 10);
    ref.setInput('page', 25);
    fixture.detectChanges();
    const element = fixture.nativeElement;
    expect(element.textContent).toContain('Showing 251–251 of 251');
    expect(element.querySelector('[aria-label="Next page"]').disabled).toBe(true);
    const change = vi.fn();
    fixture.componentInstance.positionChange.subscribe(change);
    const rows = element.querySelector('select');
    rows.value = '50';
    rows.dispatchEvent(new Event('change', { bubbles: true }));
    expect(change).toHaveBeenCalledExactlyOnceWith({ page: 0, size: 50 });
    ref.setInput('page', 0);
    ref.setInput('total', 0);
    fixture.detectChanges();
    expect(element.textContent).toContain('Showing 0–0 of 0');
    expect(element.querySelector('[aria-label="Previous page"]').disabled).toBe(true);
  });
});

it('debounces repeated searches and clears the pending search on navigation', () => {
  vi.useFakeTimers();
  try {
    const refresh = vi.fn();
    const portal = Object.assign(Object.create(Portal.prototype), {
      page: 3, request: 0, drawerRequest: 0, loading: { set: vi.fn() }, refresh,
    });
    portal.search();
    vi.advanceTimersByTime(300);
    portal.search();
    expect(portal.page).toBe(0);
    vi.advanceTimersByTime(399);
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    portal.search();
    portal.ngOnDestroy();
    vi.advanceTimersByTime(400);
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
