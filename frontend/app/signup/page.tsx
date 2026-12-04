// Signup — Step 1 = email only (backend validation, no persistence),
// Step 2 = full clinic data → creates a REAL tenant + branch + OWNER user
// and issues tokens (POST /auth/signup/step-2). Google/Apple disabled
// "قريباً" (no OAuth endpoint yet — they skip Step 1 per spec, later).
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api';
import { signupWithStep2 } from '@/features/auth';
import { t } from '@/lib/i18n';

const step1Schema = z.object({ email: z.string().email('auth.invalid_email') });
const step2Schema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  clinicName: z.string().min(1),
  specialty: z.string().optional(),
  city: z.string().min(1),
});

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const form1 = useForm<z.infer<typeof step1Schema>>({ resolver: zodResolver(step1Schema) });
  const form2 = useForm<z.infer<typeof step2Schema>>({ resolver: zodResolver(step2Schema) });

  const submitStep1 = async (v: z.infer<typeof step1Schema>) => {
    setError(null);
    try {
      await api.signupStep1(v.email);
      setEmail(v.email);
      setStep(2);
    } catch {
      setError(t('auth.invalid_email'));
    }
  };
  const submitStep2 = async (v: z.infer<typeof step2Schema>) => {
    setError(null);
    try {
      await signupWithStep2({ email, ...v });
      router.push('/dashboard');
    } catch {
      setError(t('common.error'));
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="card w-full max-w-md">
        <h1 className="text-xl font-bold">{t('auth.signup')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('auth.signup_title')}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t('auth.step')} {step} {t('auth.of')} 2</p>
        {step === 1 ? (
          <form className="mt-4 flex flex-col gap-3" onSubmit={form1.handleSubmit(submitStep1)}>
            <label className="text-sm">
              {t('auth.email')}
              <input className="input mt-1" type="email" {...form1.register('email')} dir="ltr" />
              {form1.formState.errors.email && <span className="text-xs text-red-600">{t('auth.invalid_email')}</span>}
            </label>
            <p className="text-xs text-muted-foreground">{t('auth.signup_step1_note')}</p>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={form1.formState.isSubmitting}>{t('auth.continue')}</button>
          </form>
        ) : (
          <form className="mt-4 flex flex-col gap-3" onSubmit={form2.handleSubmit(submitStep2)}>
            <label className="text-sm">{t('auth.full_name')}<input className="input mt-1" {...form2.register('fullName')} /></label>
            <label className="text-sm">{t('auth.phone')}<input className="input mt-1" {...form2.register('phone')} dir="ltr" /></label>
            <label className="text-sm">{t('auth.clinic_name')}<input className="input mt-1" {...form2.register('clinicName')} /></label>
            <label className="text-sm">{t('auth.specialty')}<input className="input mt-1" {...form2.register('specialty')} /></label>
            <label className="text-sm">{t('auth.city')}<input className="input mt-1" {...form2.register('city')} /></label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={form2.formState.isSubmitting}>{t('auth.create_account')}</button>
          </form>
        )}
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" className="btn" disabled>{t('auth.google')} — {t('shell.soon')}</button>
          <button type="button" className="btn" disabled>{t('auth.apple')} — {t('shell.soon')}</button>
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-primary hover:underline">{t('auth.have_account')}</Link>
        </p>
      </div>
    </main>
  );
}
