'use client';

import { useEffect, useState } from 'react';

const MESSAGES = [
  'Reading your notes…',
  'Identifying key concepts…',
  'Creating questions…',
  'Building answer explanations…',
  'Finding relevant excerpts…',
  'Checking question quality…',
  'Preparing your quiz…',
];

export function LoadingState() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % MESSAGES.length);
    }, 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="flex flex-col items-center justify-center gap-8 py-16 px-6 text-center"
      role="status"
      aria-live="polite"
      aria-label="Generating quiz"
    >
      {/* Animated ring */}
      <div className="relative w-20 h-20" aria-hidden="true">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40" cy="40" r="34"
            fill="none"
            stroke="rgba(217,164,65,0.15)"
            strokeWidth="6"
          />
          <circle
            cx="40" cy="40" r="34"
            fill="none"
            stroke="#D9A441"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="213.6"
            strokeDashoffset="160"
            className="animate-spin origin-center"
            style={{ animationDuration: '1.4s' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl" aria-hidden="true">🧠</span>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-gold font-semibold text-lg transition-all duration-500">
          {MESSAGES[index]}
        </p>
        <p className="text-gray-light text-sm max-w-xs">
          Generating questions based only on your study material.
        </p>
      </div>

      <div className="flex gap-1.5" aria-hidden="true">
        {MESSAGES.map((_, i) => (
          <div
            key={i}
            className={`h-1 w-5 rounded-full transition-all duration-300 ${
              i === index ? 'bg-gold w-8' : 'bg-white/20'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
