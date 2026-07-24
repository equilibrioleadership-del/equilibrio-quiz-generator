'use client';

import { useEffect, useState } from 'react';

interface TimerProps {
  startTime: number;
  stopped?: boolean;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function Timer({ startTime, stopped = false }: TimerProps) {
  const [elapsed, setElapsed] = useState(Date.now() - startTime);

  useEffect(() => {
    if (stopped) return;
    const id = setInterval(() => setElapsed(Date.now() - startTime), 1000);
    return () => clearInterval(id);
  }, [startTime, stopped]);

  return (
    <div
      className="flex items-center gap-1.5 text-gray-light text-sm font-mono"
      aria-label={`Time elapsed: ${formatTime(elapsed)}`}
      aria-live="off"
    >
      <span className="text-base" aria-hidden="true">⏱</span>
      <span>{formatTime(elapsed)}</span>
    </div>
  );
}
