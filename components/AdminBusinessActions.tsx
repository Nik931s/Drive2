'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { reviewBusiness } from '@/app/admin/actions';

export default function AdminBusinessActions({ userId }: { userId: string }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function decide(decision: 'approve' | 'reject') {
    setError('');
    setBusy(true);
    const res = await reviewBusiness(userId, decision, reason);
    if (!res.ok) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.refresh();
  }

  if (rejecting) {
    return (
      <div className="space-y-2 text-left min-w-[220px]">
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          placeholder="Reason (sent to the applicant)"
          className="w-full border border-chrome px-2 py-1.5 text-sm"
        />
        {error && <p className="text-xs text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => decide('reject')}
            className="text-xs font-bold bg-ink text-concrete px-3 py-1.5 hover:bg-inkSoft disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Confirm reject'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => { setRejecting(false); setError(''); }}
            className="text-xs font-bold border border-chrome px-3 py-1.5 hover:border-ink"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={() => decide('approve')}
          className="text-xs font-bold bg-amber text-ink px-3 py-1.5 hover:bg-amberDeep disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Approve'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setRejecting(true)}
          className="text-xs font-bold border border-chrome px-3 py-1.5 hover:border-ink"
        >
          Reject
        </button>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
