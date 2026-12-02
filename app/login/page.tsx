'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabaseClient';

type AccountType = 'individual' | 'business';

// Only allow redirects to pages on this site, never to another website.
function safeNextPath(value: string | null): string | null {
  if (value && value.startsWith('/') && !value.startsWith('//')) return value;
  return null;
}

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [next, setNext] = useState<string | null>(null);

  // Read ?next= in the browser (avoids needing a Suspense boundary at build time).
  useEffect(() => {
    setNext(safeNextPath(new URLSearchParams(window.location.search).get('next')));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) { setError(signInError.message); return; }

    // If they were sent here from another page (e.g. /sell), go back there.
    // Otherwise business users land on their business account page, everyone else on the homepage.
    const destination = next ?? (accountType === 'business' ? '/account/business' : '/');
    router.push(destination);
    router.refresh();
  }

  const signupHref = next ? `/signup?next=${encodeURIComponent(next)}` : '/signup';

  return (
    <div className="max-w-sm mx-auto px-6 py-16">
      <h1 className="font-display text-4xl mb-6">Log in</h1>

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
          ? 'Log in to your personal account.'
          : 'Log in to your business account, or finish your business application.'}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="input" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="input" />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button disabled={loading} className="btn-primary w-full disabled:opacity-50">
          {loading ? 'Logging in…' : accountType === 'business' ? 'Log in to business' : 'Log in'}
        </button>
      </form>
      <p className="text-sm text-inkSoft mt-4">
        Don&apos;t have an account? <Link href={signupHref} className="underline text-ink">Sign up</Link>
      </p>
    </div>
  );
}
