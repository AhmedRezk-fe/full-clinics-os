// Forgot password — honest page: NO reset endpoint exists yet, so the
// page says so plainly instead of faking a sent email. Reset-by-email
// lands in the Auth slice; the working path today is the clinic admin.
'use client';
import Link from 'next/link';
import { t } from '@/lib/i18n';

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="card w-full max-w-md">
        <h1 className="text-xl font-bold">{t('auth.forgot_title')}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t('auth.forgot_note')}</p>
        <p className="mt-4">
          <span className="btn btn-primary">{t('auth.forgot_contact_admin')}</span>
        </p>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-primary hover:underline">{t('auth.back_to_login')}</Link>
        </p>
      </div>
    </main>
  );
}
