'use client';

import { Html } from '@react-three/drei';
import { useAgentsStore } from '@/state/agents';
import { bubbleText } from './bubbleModel';

/** Small thought bubble above a thinking agent's head (or a result notice after delegating). */
export function ThoughtBubble({ id, result }: { id: string; result?: string | null }) {
  const thought = useAgentsStore((s) => {
    const agent = s.agents[id];
    void s.eventCount;
    return agent ? bubbleText(agent) : '…';
  });
  // A subagent result just came back: show a check mark and the task instead.
  const text = result ? `✓ ${result}` : thought;
  return (
    <Html position={[0, 1.1, 0]} center zIndexRange={[15, 5]} style={{ pointerEvents: 'none' }}>
      <div className="bubble">
        <div className={`bubble-body${result ? ' bubble-done' : ''}`}>{text}</div>
        {/* Trailing thought dots. */}
        <span className="bubble-dot" style={{ bottom: -9, width: 9, height: 9 }} />
        <span
          className="bubble-dot"
          style={{ bottom: -17, width: 6, height: 6, marginLeft: -5, borderWidth: 1.5 }}
        />
      </div>
    </Html>
  );
}
