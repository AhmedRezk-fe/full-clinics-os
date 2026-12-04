// Status pill + badge — R1 redesign. Tones use the prototype palette
// (green = ok/available, blue = waiting, red = alert, amber = one accent).
import type { ReactNode } from 'react';
import { pillClasses, type PillTone } from './classes';

export function Pill({ tone = 'muted', dot = false, children }: { tone?: PillTone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={pillClasses(tone)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
