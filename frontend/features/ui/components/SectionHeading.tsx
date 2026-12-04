// Section heading — R1 redesign. Eyebrow (12px violet) + bold heading
// (clamp 28–42px) + grey subheading; centred or start-aligned.
import type { ReactNode } from 'react';

export function SectionHeading({
  eyebrow,
  title,
  sub,
  align = 'center',
}: {
  eyebrow?: string;
  title: ReactNode;
  sub?: string;
  align?: 'center' | 'start';
}) {
  const alignCls = align === 'center' ? 'text-center items-center' : 'text-start items-start';
  return (
    <div className={`flex flex-col gap-3 ${alignCls}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="text-[clamp(28px,4vw,42px)] font-extrabold leading-tight tracking-tight">{title}</h2>
      {sub && <p className="max-w-2xl text-base text-muted-foreground">{sub}</p>}
    </div>
  );
}
