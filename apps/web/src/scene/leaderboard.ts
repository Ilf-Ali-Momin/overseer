import type { OfficeAgent } from '@/state/agents';
import { agentName } from '@/ui/hoverModel';

export interface BoardRow {
  id: string;
  name: string;
  color: string;
  /** Tool calls so far. */
  score: number;
}

/** Top agents by tool calls (ties keep the earlier arrival first). Pure so it can be tested. */
export function leaderboard(
  agents: Readonly<Record<string, OfficeAgent>>,
  colorFor: (id: string) => string,
  limit = 5,
): BoardRow[] {
  return Object.values(agents)
    .map((a) => ({
      id: a.id,
      name: agentName(a),
      color: colorFor(a.id),
      score: a.events.reduce((n, e) => n + (e.kind === 'tool_start' ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
