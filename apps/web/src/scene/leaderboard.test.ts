import { describe, expect, it } from 'vitest';
import type { OfficeAgent } from '@/state/agents';
import { leaderboard } from './leaderboard';

const agent = (id: string, tools: number): OfficeAgent =>
  ({
    id,
    events: Array.from({ length: tools }, (_, i) => ({ id: `${id}-${i}`, kind: 'tool_start' })),
  }) as unknown as OfficeAgent;

describe('leaderboard', () => {
  it('ranks agents by tool calls and keeps the top ones', () => {
    const agents = { a: agent('a', 2), b: agent('b', 7), c: agent('c', 4) };
    const rows = leaderboard(agents, () => '#fff', 2);
    expect(rows.map((r) => [r.id, r.score])).toEqual([
      ['b', 7],
      ['c', 4],
    ]);
  });

  it('is empty with no agents', () => {
    expect(leaderboard({}, () => '#fff')).toEqual([]);
  });
});
