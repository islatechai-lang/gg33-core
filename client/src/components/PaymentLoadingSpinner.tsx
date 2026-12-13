import React from 'react';
import { Loader2, Lock } from 'lucide-react';

interface PaymentLoadingSpinnerProps {
  text?: string;
  subtext?: string;
}

export function PaymentLoadingSpinner({
  text = 'Preparing secure checkout',
  subtext = '256-bit encrypted connection',
}: PaymentLoadingSpinnerProps) {
  return (
    <div className="min-h-[380px] flex flex-col items-center justify-center px-6 py-10 select-none animate-fade-in">
      {/* Subtle Payment Form Skeleton */}
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-center gap-2.5 pb-2">
          <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
          <span className="text-xs font-semibold tracking-wide text-zinc-200">
            {text.replace(/\.+$/, '')}
          </span>
        </div>

        {/* Skeleton Card Input */}
        <div className="space-y-2.5">
          <div className="h-11 w-full rounded-xl bg-zinc-800/60 border border-zinc-800/80 animate-pulse" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-11 rounded-xl bg-zinc-800/50 border border-zinc-800/80 animate-pulse" />
            <div className="h-11 rounded-xl bg-zinc-800/50 border border-zinc-800/80 animate-pulse" />
          </div>
          <div className="h-12 w-full rounded-xl bg-amber-500/15 border border-amber-500/20 animate-pulse mt-1" />
        </div>

        {subtext && (
          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-zinc-500">
            <Lock className="w-3 h-3 text-zinc-500" />
            <span>{subtext}</span>
          </div>
        )}
      </div>
    </div>
  );
}
