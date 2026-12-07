'use client';

import { useState } from 'react';
import { agentColor } from '@/scene/agentColor';
import { useAgentsStore } from '@/state/agents';
import { clockTime, shortTool } from './panelModel';
import { riskFeed } from './riskFeedModel';

/** Latest medium and high risk events across all agents. Click a row to follow that agent. */
export function RiskFeed() {
  const agents = useAgentsStore((s) => s.agents);
  useAgentsStore((s) => s.eventCount); // live updates
  const [open, setOpen] = useState(true);
  const rows = riskFeed(agents);
  const highs = rows.filter((r) => r.level === 'high').length;

  return (
    <section aria-label="Risk radar" className="card radar" data-alert={highs > 0}>
      <button
        type="button"
        className="radar-head"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span aria-hidden>{highs > 0 ? '🚨' : rows.length > 0 ? '⚠️' : '🛡️'}</span>
        <span className="radar-title">Risk radar</span>
        {rows.length === 0 ? (
          <span className="muted">all clear</span>
        ) : (
          <span className={`pill ${highs ? 'pill-high' : 'pill-medium'}`}>
            {rows.length} flagged{highs ? `, ${highs} high` : ''}
          </span>
        )}
        <span className="muted" style={{ marginLeft: 'auto' }} aria-hidden>
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && rows.length > 0 ? (
        <ol className="radar-list">
          {rows.map((r) => (
            <li key={`${r.agentId}|${r.id}`}>
              <button
                type="button"
                className="radar-row"
                onClick={() => useAgentsStore.getState().select(r.agentId)}
                title={`${r.reasons.join('; ')}${r.summary ? `\n${r.summary}` : ''}`}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className={`pill pill-${r.level}`}>{r.level}</span>
                  <span className="dot" style={{ background: agentColor(r.agentId) }} />
                  <strong className="ellipsis" style={{ flex: 1 }}>
                    {r.agentName}
                  </strong>
                  <span className="mono muted">{clockTime(r.ts)}</span>
                </span>
                {r.verdict ? (
                  <span style={{ display: 'block', marginTop: 3 }}>{r.verdict}</span>
                ) : null}
                <span
                  className={r.verdict ? 'muted' : undefined}
                  style={{ display: 'block', marginTop: 3 }}
                >
                  {r.reasons.join('; ')}
                </span>
                {r.summary ? (
                  <span className="mono muted ellipsis" style={{ display: 'block' }}>
                    {r.tool ? `${shortTool(r.tool)}: ` : ''}
                    {r.summary}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
