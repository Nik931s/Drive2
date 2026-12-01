'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabaseClient';

type AccountType = 'individual' | 'business';

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) { setError(signInError.message); return; }
    // Business users land on their business account page, which shows the application
    // form, the "under review" message or the approved state.
    router.push(accountType === 'business' ? '/account/business' : '/');
    router.refresh();
  }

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
                : 'border-chrome text-ink hover:border-ink'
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
            className="w-full border border-chrome px-3 py-2" />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-chrome px-3 py-2" />
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="w-full bg-amber text-ink font-bold py-2.5 disabled:opacity-50">
          {loading ? 'Logging in…' : accountType === 'business' ? 'Log in to business' : 'Log in'}
        </button>
      </form>
      <p className="text-sm text-inkSoft mt-4">
        Don&apos;t have an account? <Link href="/signup" className="underline text-ink">Sign up</Link>
      </p>
    </div>
  );
}
