// Shared button — R1 redesign. Pill shape, gradient primary (prototype).
// Class logic lives in ./classes (pure, unit-testable in node — vitest has
// no DOM renderer in this repo, no @testing-library is installed).
import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './classes';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  children: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', href, children, ...rest }: ButtonProps) {
  const cls = buttonClasses(variant, size);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
}
