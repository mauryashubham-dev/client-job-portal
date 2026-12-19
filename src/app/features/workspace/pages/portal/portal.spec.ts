import { describe, it, expect } from 'vitest';
import { nextStage, stages } from './portal';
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
