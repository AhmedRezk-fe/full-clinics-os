// Stat card — R1 redesign. 42px tinted icon square, 26px value,
// grey label, delta line. Tints rotate lav → pink → green → amber → blue.
import Link from 'next/link';
import { Icon, type IconName } from './icons';
import { type StatTint } from './classes';

const TINT_BG: Record<StatTint, string> = {
  lav: 'bg-lav text-violet',
  pink: 'bg-pink-wash text-pink',
  green: 'bg-success-bg text-success',
  amber: 'bg-warning-bg text-warning',
  blue: 'bg-blue-wash text-blue',
};

export function StatCard({
  icon,
  label,
  value,
  delta,
  deltaTone = 'success',
  tint = 'lav',
  href,
}: {
  icon: IconName;
  label: string;
  value: string;
  delta?: string;
  deltaTone?: 'success' | 'danger';
  tint?: StatTint;
  href?: string;
}) {
  const inner = (
    <>
      <span className={`flex h-[42px] w-[42px] items-center justify-center rounded-xl ${TINT_BG[tint]}`}>
        <Icon name={icon} size={22} />
      </span>
      <p className="mt-2 text-sm text-muted-foreground">{label}</p>
      <p className="text-[26px] font-extrabold leading-none" dir="ltr">
        {value}
      </p>
      {delta && (
        <p className={`text-xs font-medium ${deltaTone === 'success' ? 'text-success' : 'text-destructive'}`}>{delta}</p>
      )}
    </>
  );
  // §4 hover: lighten one step, no lift (Spotify no-lift rule).
  const cls = 'stat-card hover-card';
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
