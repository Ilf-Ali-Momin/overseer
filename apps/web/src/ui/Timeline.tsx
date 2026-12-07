'use client';

import { SPEEDS } from '@/state/replay';
import { demoControls, useDemoStore } from '@/state/demo';
import { DEMOS, useModeStore } from '@/state/mode';

/** `1:05` */
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Play / pause, speed and a scrubber for the demo recording. Shown only in demo mode. */
export function Timeline() {
  const { replay, name, title, playing, speed, position, duration } = useDemoStore();
  const setDemo = useModeStore((s) => s.setDemo);
  const controlled = useModeStore((s) => s.mode === 'demo');
  if (!replay) return null;
  return (
    <div role="group" aria-label="Demo timeline" className="card timeline">
      <button
        type="button"
        className="btn btn-primary play"
        onClick={demoControls.toggle}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? '❚❚' : '▶'}
      </button>
      <input
        type="range"
        aria-label="Demo position"
        min={0}
        max={Math.max(1, duration)}
        step={100}
        value={Math.min(position, duration)}
        onChange={(e) => demoControls.seek(Number(e.target.value))}
      />
      <span className="mono muted" style={{ minWidth: 72, textAlign: 'right' }}>
        {clock(position)} / {clock(duration)}
      </span>
      {SPEEDS.map((s) => (
        <button
          key={s}
          type="button"
          className="btn btn-sm"
          onClick={() => demoControls.setSpeed(s)}
          aria-pressed={speed === s}
        >
          {s}x
        </button>
      ))}
      {controlled && name && (DEMOS as readonly string[]).includes(name) ? (
        <select
          aria-label="Demo recording"
          title={title ?? name}
          value={name}
          onChange={(e) => setDemo(e.target.value)}
        >
          {DEMOS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      ) : (
        <span className="muted ellipsis" title={title ?? name ?? ''} style={{ maxWidth: 120 }}>
          {title ?? name}
        </span>
      )}
    </div>
  );
}
