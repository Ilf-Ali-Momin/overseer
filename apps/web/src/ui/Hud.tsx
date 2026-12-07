'use client';

import { useEffect, useState } from 'react';
import { useAgentsStore } from '@/state/agents';
import { useConnectionStore } from '@/state/connection';
import { unlockAudio } from '@/audio/synth';
import { useModeStore } from '@/state/mode';
import { useSoundStore } from '@/state/sound';
import { formatCost, officeTotals } from './costModel';
import { activeCount, hudView } from './hudModel';
import { formatTokens } from './hoverModel';

/** Connection status and active agent count, under the page title. */
export function Hud() {
  const status = useConnectionStore((s) => s.status);
  const agents = useAgentsStore((s) => s.agents);
  const eventCount = useAgentsStore((s) => s.eventCount);
  // Agents also go idle and leave on timers, so recount every second.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  void eventCount; // re-render when events change states (e.g. session_end)
  const count = activeCount(agents, now);
  const totals = officeTotals(agents);
  const muted = useSoundStore((s) => s.muted);
  useEffect(() => useSoundStore.getState().hydrate(), []);
  const mode = useModeStore((s) => s.mode);
  const setChoice = useModeStore((s) => s.setChoice);
  const view = hudView(mode, status);
  // The fake-agents debug page (`?demo` alone) has no mode controller: keep the plain bridge view.
  const controlled = mode !== 'waiting' || status !== 'off';

  return (
    <div className="card hud">
      <h1 className="wordmark">Overseer</h1>
      <div role="status" aria-live="polite" className="hud-status">
        <span className="pill hud-mode" style={{ background: view.color }}>
          <span className="dot" style={{ background: 'var(--paper)' }} aria-hidden />
          {view.label}
        </span>
        {view.hint ? <span className="muted">{view.hint}</span> : null}
        <span>
          <strong>{count}</strong> {count === 1 ? 'agent' : 'agents'} at work
        </span>
        {totals.tokens > 0 ? (
          <span
            className="muted"
            title="Estimated from list prices per model (cache reads and writes included); not a bill."
          >
            {formatTokens(totals.tokens)} tokens, about {formatCost(totals.cost)}
          </span>
        ) : null}
      </div>
      <div className="hud-actions">
        {controlled && mode !== 'waiting' ? (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setChoice(mode === 'demo' ? 'live' : 'demo')}
          >
            {mode === 'demo' ? 'Go live' : 'Watch demo'}
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            // The click also unlocks Web Audio (browsers block sound until the user interacts).
            unlockAudio();
            useSoundStore.getState().toggle();
          }}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        >
          {muted ? '🔇 Sound off' : '🔊 Sound on'}
        </button>
      </div>
    </div>
  );
}
