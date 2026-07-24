'use client';

import { ConfidenceLevel } from '@/types/quiz';

interface ConfidenceRatingProps {
  value?: ConfidenceLevel;
  onChange: (level: ConfidenceLevel) => void;
}

const OPTIONS: { level: ConfidenceLevel; label: string; emoji: string; color: string }[] = [
  { level: 'knew_it', label: 'I knew it', emoji: '💪', color: 'border-green/50 hover:border-green text-green' },
  { level: 'somewhat_sure', label: 'Somewhat sure', emoji: '🤔', color: 'border-gold/50 hover:border-gold text-gold' },
  { level: 'guessed', label: 'I guessed', emoji: '🎲', color: 'border-orange-400/50 hover:border-orange-400 text-orange-400' },
  { level: 'need_review', label: 'Need to review', emoji: '📖', color: 'border-red/50 hover:border-red text-red' },
];

export function ConfidenceRating({ value, onChange }: ConfidenceRatingProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-gray-light">
        How confident were you?
      </legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {OPTIONS.map(({ level, label, emoji, color }) => {
          const selected = value === level;
          return (
            <button
              key={level}
              type="button"
              onClick={() => onChange(level)}
              aria-pressed={selected}
              className={[
                'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center',
                'transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-navy',
                'min-h-[72px] cursor-pointer',
                selected
                  ? `${color} bg-white/8 scale-[1.02]`
                  : 'border-white/15 hover:border-white/35 text-gray-light',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="text-xl" aria-hidden="true">{emoji}</span>
              <span className="text-xs font-medium leading-tight">{label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
