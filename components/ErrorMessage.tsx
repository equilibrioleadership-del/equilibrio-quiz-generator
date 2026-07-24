'use client';

import { Button } from './ui/Button';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorMessage({ message, onRetry, onDismiss }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-red/10 border border-red/30 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex gap-3 items-start">
        <span className="text-red text-xl shrink-0 mt-0.5" aria-hidden="true">⚠</span>
        <p className="text-white/90 text-sm leading-relaxed">{message}</p>
      </div>
      {(onRetry || onDismiss) && (
        <div className="flex gap-3 flex-wrap">
          {onRetry && (
            <Button variant="danger" size="sm" onClick={onRetry}>
              Try Again
            </Button>
          )}
          {onDismiss && (
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              Dismiss
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
