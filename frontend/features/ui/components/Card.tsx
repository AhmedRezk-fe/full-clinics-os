// Shared card — R1 redesign. White 20px card; tinted washes for
// bento/AI-summary panels (lav, lav2, pink, green, amber, blue, wash).
import type { ReactNode } from 'react';
import { cardClasses, type CardTint } from './classes';

export function Card({ tint = 'plain', className = '', children }: { tint?: CardTint; className?: string; children: ReactNode }) {
  return <div className={`${cardClasses(tint)} ${className}`.trim()}>{children}</div>;
}
