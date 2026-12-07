'use client';

import { Html } from '@react-three/drei';
import { useEffect, useState } from 'react';
import { useAgentsStore } from '@/state/agents';
import { formatDuration, formatTokens, hoverInfo } from './hoverModel';

/** Card floating above a hovered character. Lives inside the agent's group so it follows it. */
export function HoverCard({ id, color }: { id: string; color: string }) {
  const agent = useAgentsStore((s) => s.agents[id]);
  useAgentsStore((s) => s.eventCount); // live text when events arrive
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!agent) return null;
  const info = hoverInfo(agent, now);

  return (
    <Html position={[0, 1.15, 0]} center zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
      <div className="card hover-card" style={{ borderTop: `3px solid ${color}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <span className="dot" style={{ background: color }} />
          <strong className="ellipsis" style={{ fontSize: 15, flex: 1 }}>
            {info.name}
          </strong>
          {info.risk ? <span className={`pill pill-${info.risk}`}>{info.risk} risk</span> : null}
        </div>
        <div className="muted">
          {info.project}
          {info.isSubagent ? ', subagent' : ''}
        </div>
        <div style={{ marginTop: 6 }}>
          <strong>{info.state}</strong>
          <span className="muted"> for {formatDuration(info.stateSeconds)}</span>
        </div>
        {info.summary ? (
          <div className="mono ellipsis" style={{ marginTop: 2 }}>
            {info.tool ? `${info.tool}: ` : ''}
            {info.summary}
          </div>
        ) : null}
        <div className="muted" style={{ marginTop: 6 }}>
          {info.toolCount} tool {info.toolCount === 1 ? 'call' : 'calls'},{' '}
          {formatTokens(info.tokens)} tokens
        </div>
      </div>
    </Html>
  );
}
