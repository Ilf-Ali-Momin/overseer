'use client';

import { useViewStore } from '@/state/view';

/** Small overlay with view toggles. */
export function ViewControls() {
  const orbit = useViewStore((s) => s.orbit);
  const toggleOrbit = useViewStore((s) => s.toggleOrbit);
  return (
    <div className="view-controls">
      <button type="button" className="btn" onClick={toggleOrbit} aria-pressed={orbit}>
        {orbit ? '🎥 Orbit on' : '🎥 Orbit off'}
      </button>
    </div>
  );
}
