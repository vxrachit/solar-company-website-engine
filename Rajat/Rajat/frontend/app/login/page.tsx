'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sun } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { brand, change, getSession, message, request, setSession, type Session } from '../../components/admin/api';
import { Feedback } from '../../components/admin/shell';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (session) router.replace(session.user.role === 'ADMIN' ? '/admin' : '/admin/leads');
  }, [router]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const session = await request<Session>('/auth/login', change('POST', { email: form.get('email'), password: form.get('password') }));
      setSession(session);
      router.push(session.user.role === 'ADMIN' ? '/admin' : '/admin/leads');
    } catch (failure) {
      setError(message(failure));
    } finally {
      setBusy(false);
    }
  }

  return <main className="ad-login">
    <div className="ad-login-brand">
      <Link href="/" className="ad-brand"><span className="ad-brand-icon"><Sun size={22} /></span>{brand}</Link>
      <div><h2>Solar operations</h2><p>Manage rooftop designs, customer enquiries, and site visits.</p></div>
      <Link href="/" className="ad-back"><ArrowLeft size={17} /> Back to the website</Link>
    </div>
    <div className="ad-login-form">
      <form className="ad-form" onSubmit={signIn}>
        <div><h1>Team sign in</h1><p>Use your sales or administrator account.</p></div>
        <Feedback error={error} />
        <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="ad-button ad-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button>
      </form>
    </div>
  </main>;
}
