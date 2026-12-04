// UI only — PWA bottom navigation (patient): Home | Bookings | Doctors | Chat | Profile.
import Link from 'next/link';
import { t } from '@/lib/i18n';

export function BottomNav({ slug }: { slug: string }) {
  const base = `/clinic/${slug}`;
  const items: [string, string][] = [
    [base, t('website.home')],
    [`${base}/booking`, t('website.my_bookings')],
    [`${base}/doctors`, t('website.doctors')],
    [`${base}/contact`, t('website.chat')],
    [`${base}/contact`, t('website.profile')],
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-border bg-background py-2 text-xs">
      {items.map(([href, label]) => (
        <Link key={`${href}-${label}`} href={href} className="px-2 py-1">{label}</Link>
      ))}
    </nav>
  );
}
