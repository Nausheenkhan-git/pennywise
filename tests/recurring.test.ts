import { describe, expect, it } from 'vitest';
import { dueOccurrences } from '@/app/lib/recurring';

const rule = (o: Partial<Parameters<typeof dueOccurrences>[0]> = {}) => ({
  dayOfMonth: 5, startMonth: '2026-10', lastAppliedMonth: null, ...o,
});

describe('dueOccurrences', () => {
  it('catches up every missed month once the day has passed', () => {
    expect(dueOccurrences(rule(), '2026-12-13').map((d) => d.date)).toEqual([
      '2026-10-05', '2026-11-05', '2026-12-05',
    ]);
  });

  it('does not charge the current month before its day', () => {
    expect(dueOccurrences(rule(), '2026-12-04').map((d) => d.date)).toEqual(['2026-10-05', '2026-11-05']);
  });

  it('charges on the day itself', () => {
    expect(dueOccurrences(rule({ lastAppliedMonth: '2026-11' }), '2026-12-05').map((d) => d.date)).toEqual(['2026-12-05']);
  });

  it('returns nothing when already applied or not yet started', () => {
    expect(dueOccurrences(rule({ lastAppliedMonth: '2026-12' }), '2026-12-31')).toEqual([]);
    expect(dueOccurrences(rule({ startMonth: '2027-01' }), '2026-12-31')).toEqual([]);
  });

  it('caps catch-up at 24 months', () => {
    expect(dueOccurrences(rule({ startMonth: '2020-01' }), '2026-12-31')).toHaveLength(24);
  });
});
