'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabaseClient';

type AccountType = 'individual' | 'business';

// Only allow redirects to pages on this site, never to another website.
function safeNextPath(value: string | null): string | null {
  if (value && value.startsWith('/') && !value.startsWith('//')) return value;
  return null;
}

export default function SignupPage() {
  const supabase = createClient();
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [next, setNext] = useState<string | null>(null);

  // Read ?next= in the browser (avoids needing a Suspense boundary at build time).
  useEffect(() => {
    setNext(safeNextPath(new URLSearchParams(window.location.search).get('next')));
  }, []);

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      // account_type is only a note of what they signed up as. Approval is decided
      // by the admin review, never by this value.
      options: { data: { full_name: fullName, account_type: accountType } },
    });
    if (signUpError) { setError(signUpError.message); setLoading(false); return; }
    if (data.user) {
      // Create the matching profile row.
      await supabase.from('profiles').insert({ id: data.user.id, full_name: fullName });
    }
    setLoading(false);
    setDone(true);
  }

  if (done) {
    return (
      <div className="max-w-sm mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-4xl mb-3">Check your email</h1>
        <p className="text-inkSoft text-sm">
          We sent a confirmation link to <b>{email}</b>. Click it, then come back and log in.
        </p>
        {accountType === 'business' && (
          <p className="text-inkSoft text-sm mt-3">
            When you log in, choose <b>Business</b>. We’ll then ask for your company details and
            proof of trading so we can approve your business account.
          </p>
        )}
        <Link href={loginHref} className="btn-primary mt-6">
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto px-6 py-16">
      <h1 className="font-display text-4xl mb-6">Create your account</h1>

      <div className="grid grid-cols-2 mb-2" role="tablist" aria-label="Account type">
        {(['individual', 'business'] as AccountType[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={accountType === t}
            onClick={() => setAccountType(t)}
            className={`py-2.5 text-sm font-bold border transition ${
              accountType === t
                ? 'bg-ink text-concrete border-ink'
                : 'border-line text-ink hover:border-inkSoft'
            }`}
          >
            {t === 'individual' ? 'Individual' : 'Business'}
          </button>
        ))}
      </div>
      <p className="text-xs text-inkSoft mb-6">
        {accountType === 'individual'
          ? 'Buy and sell as a private individual. No approval needed.'
          : 'For dealers and traders. After confirming your email you’ll upload proof of trading, and our team reviews it before business selling is unlocked.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">
            {accountType === 'business' ? 'Your full name' : 'Full name'}
          </label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)}
            className="input" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="input" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">Password</label>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="input" />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
          {loading
            ? 'Creating account…'
            : accountType === 'business'
            ? 'Sign up as a business'
            : 'Sign up'}
        </button>
      </form>
      <p className="text-sm text-inkSoft mt-4">
        Already have an account? <Link href={loginHref} className="underline text-ink">Log in</Link>
      </p>
    </div>
  );
}
