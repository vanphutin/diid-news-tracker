import { describe, expect, it } from 'vitest';
import { formatDuration, orderTimeline } from './format.js';
describe('dashboard transformations', () => {
  it('formats duration without inventing precision', () => {
    expect(formatDuration(3_720_000)).toBe('1h 2m');
  });
  it('orders a timeline by server sequence', () => {
    expect(
      orderTimeline([{ sequence: 2 }, { sequence: 0 }, { sequence: 1 }]).map(
        (item) => item.sequence,
      ),
    ).toEqual([0, 1, 2]);
  });
});
