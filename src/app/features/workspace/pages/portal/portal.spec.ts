import { describe, it, expect } from 'vitest';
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
