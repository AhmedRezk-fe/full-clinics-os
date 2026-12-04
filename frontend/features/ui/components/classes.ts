// Pure class helpers for the shared UI primitives — R1 redesign.
// Kept in a React-free module so vitest (node env, no DOM renderer in this
// repo) can unit-test them without importing any .tsx component.

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  const base = 'btn';
  const v =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'secondary'
        ? ''
        : variant === 'ghost'
          ? 'btn-ghost'
          : 'btn-danger';
  const s = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  return [base, v, s].filter(Boolean).join(' ');
}

export type PillTone = 'success' | 'warning' | 'danger' | 'info' | 'violet' | 'muted';

export function pillClasses(tone: PillTone = 'muted'): string {
  const map: Record<PillTone, string> = {
    success: 'badge badge-success',
    warning: 'badge badge-warning',
    danger: 'badge badge-danger',
    info: 'badge badge-info',
    violet: 'badge badge-violet',
    muted: 'badge badge-muted',
  };
  return map[tone];
}

export type CardTint = 'plain' | 'lav' | 'lav2' | 'pink' | 'green' | 'amber' | 'blue' | 'wash';

export function cardClasses(tint: CardTint = 'plain'): string {
  if (tint === 'plain') return 'card';
  return `card card-tint-${tint}`;
}

export type StatTint = 'lav' | 'pink' | 'green' | 'amber' | 'blue';

export const STAT_TINTS: StatTint[] = ['lav', 'pink', 'green', 'amber', 'blue'];

export function statTint(index: number): StatTint {
  return STAT_TINTS[((index % STAT_TINTS.length) + STAT_TINTS.length) % STAT_TINTS.length];
}

export type AiChatResult = { intent: unknown; executed: boolean; reason?: string; appointment?: unknown };

/** ChatWidget reply picker — 'booked' only when the backend actually created an appointment. */
export function chatBotReply(result: AiChatResult): 'booked' | 'reply' {
  return result.executed && result.appointment ? 'booked' : 'reply';
}
