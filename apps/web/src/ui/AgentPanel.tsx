'use client';

import { useEffect, useState } from 'react';
import { agentColor } from '@/scene/agentColor';
import { useAgentsStore } from '@/state/agents';
import { formatDuration, formatTokens, hoverInfo } from './hoverModel';
import {
  clockTime,
  displaySummary,
  filesTouched,
  riskEvents,
  shortPath,
  shortTool,
  timeline,
} from './panelModel';

const RISK_COLOR = {
  low: 'var(--sky)',
  medium: 'var(--tangerine)',
  high: 'var(--coral)',
  none: 'var(--muted)',
} as const;

/** Side panel for the selected agent: recent events, files touched, risk events. Esc closes it. */
export function AgentPanel() {
  const id = useAgentsStore((s) => s.selectedId);
  const agent = useAgentsStore((s) => (s.selectedId ? s.agents[s.selectedId] : undefined));
  useAgentsStore((s) => s.eventCount); // live updates
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useAgentsStore.getState().select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!id) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [id]);

  if (!id || !agent) return null;
  const color = agentColor(id);
  const info = hoverInfo(agent, now);
  const rows = timeline(agent.events);
  const files = filesTouched(agent.events);
  const risks = riskEvents(agent.events);

  return (
    <aside
      aria-label={`Agent ${info.name}`}
      className="card panel"
      style={{ borderTop: `3px solid ${color}` }}
    >
      <div className="panel-head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="panel-name ellipsis">{info.name}</div>
          <div>
            {info.project}
            {info.isSubagent ? ', subagent' : ''}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => useAgentsStore.getState().select(null)}
          aria-label="Close (Esc)"
          title="Close (Esc)"
        >
          Esc
        </button>
      </div>

      <div className="panel-body">
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="pill">
            {info.state} for {formatDuration(info.stateSeconds)}
          </span>
          <span className="pill">{info.toolCount} tool calls</span>
          <span className="pill">{formatTokens(info.tokens)} tokens</span>
        </div>

        {risks.length > 0 ? (
          <>
            <h3 className="panel-section">Risk events</h3>
            {risks.slice(0, 10).map((r) => (
              <div key={r.id} className="event-row" style={{ alignItems: 'center' }}>
                <span className={`pill pill-${r.risk ?? 'low'}`}>{r.risk}</span>
                <span className="mono ellipsis">
                  {r.tool ? `${shortTool(r.tool)}: ` : ''}
                  {r.summary}
                </span>
              </div>
            ))}
          </>
        ) : null}

        <h3 className="panel-section">Files touched ({files.length})</h3>
        {files.length === 0 ? <div className="muted">None yet</div> : null}
        {files.slice(0, 30).map((f) => (
          <div key={f.path} className="event-row">
            <span className="mono ellipsis" style={{ flex: 1 }} title={f.path}>
              {shortPath(f.path)}
            </span>
            <span className="muted" style={{ whiteSpace: 'nowrap' }}>
              {f.edits > 0
                ? `${f.edits} edit${f.edits > 1 ? 's' : ''}`
                : `${f.reads} read${f.reads > 1 ? 's' : ''}`}
            </span>
          </div>
        ))}

        <h3 className="panel-section">Recent events</h3>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {rows.map((r) => (
            <li key={r.id} className="event-row">
              <span className="mono muted">{clockTime(r.ts)}</span>
              <span
                style={{
                  color: r.error ? 'var(--coral)' : r.risk ? RISK_COLOR[r.risk] : undefined,
                  fontWeight: 600,
                  minWidth: 52,
                }}
              >
                {r.tool ? shortTool(r.tool) : r.label}
              </span>
              <span className="mono ellipsis" style={{ flex: 1 }}>
                {displaySummary(r)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
