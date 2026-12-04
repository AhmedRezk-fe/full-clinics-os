// Login — card layout (clinic logo + name). Email + clinic only:
// NO password field — the backend does not check one yet (the Auth slice
// adds Argon2id); adding one would be fake. Google/Apple buttons render
// DISABLED with "قريباً" (no OAuth endpoint exists yet).
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginWithSlug } from '@/features/auth';
import { t } from '@/lib/i18n';

const loginSchema = z.object({
  slug: z.string().min(1, 'auth.unknown_clinic'),
  email: z.string().email('auth.invalid_email'),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { slug: 'demo-dental-riyadh', email: '' } });
  const onSubmit = async (v: LoginForm) => {
    setError(null);
    try {
      await loginWithSlug(v.slug, v.email);
      router.push('/dashboard');
    } catch (e) {
      setError((e as Error).message === 'unknown_clinic' ? t('auth.unknown_clinic') : t('auth.user_not_found'));
    }
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="card w-full max-w-md">
        <h1 className="text-xl font-bold">{t('auth.login')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('auth.login_title')}</p>
        <form className="mt-4 flex flex-col gap-3" onSubmit={form.handleSubmit(onSubmit)}>
          <label className="text-sm">
            {t('auth.clinic_slug')}
            <input className="input mt-1" {...form.register('slug')} dir="ltr" />
            <span className="text-xs text-muted-foreground">{t('auth.clinic_slug_hint')}</span>
          </label>
          <label className="text-sm">
            {t('auth.email')}
            <input className="input mt-1" type="email" {...form.register('email')} dir="ltr" placeholder={t('auth.email_hint')} />
            {form.formState.errors.email && <span className="text-xs text-red-600">{t('auth.invalid_email')}</span>}
          </label>
          {error && <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? t('auth.checking') : t('auth.login')}
          </button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">{t('auth.password_note')}</p>
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" className="btn" disabled>{t('auth.google')} — {t('shell.soon')}</button>
          <button type="button" className="btn" disabled>{t('auth.apple')} — {t('shell.soon')}</button>
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/signup" className="text-primary hover:underline">{t('auth.no_account')}</Link>
          {' · '}
          <Link href="/forgot-password" className="text-primary hover:underline">{t('auth.forgot_password')}</Link>
        </p>
      </div>
    </main>
  );
}
