'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { submitBusinessApplication } from '@/app/account/business/actions';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const inputClass = 'w-full border border-chrome px-2 py-1.5 text-sm';
const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-inkSoft mb-2';

export default function BusinessApplicationForm({
  userId,
  defaults,
}: {
  userId: string;
  defaults: { companyName: string; companyNumber: string; tradingAddress: string; phone: string };
}) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState(defaults.companyName);
  const [companyNumber, setCompanyNumber] = useState(defaults.companyNumber);
  const [tradingAddress, setTradingAddress] = useState(defaults.tradingAddress);
  const [phone, setPhone] = useState(defaults.phone);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit() {
    setError('');
    if (!companyName.trim() || !tradingAddress.trim() || !phone.trim()) {
      setError('Please fill in company name, trading address and phone number.');
      return;
    }
    if (!file) {
      setError('Please upload your proof of trading.');
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('The proof must be a PDF, JPG or PNG file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The file is too large. The maximum size is 10 MB.');
      return;
    }

    setBusy(true);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${userId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('trading-proofs')
        .upload(path, file, { contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);

      const res = await submitBusinessApplication({
        companyName,
        companyNumber,
        tradingAddress,
        phone,
        proofPath: path,
      });
      if (!res.ok) throw new Error(res.error);

      router.refresh();
    } catch (e: any) {
      setError(e?.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-chrome p-5 space-y-4">
      <div>
        <label className={labelClass}>Company / trading name</label>
        <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Company number (optional)</label>
        <input value={companyNumber} onChange={(e) => setCompanyNumber(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Trading address</label>
        <textarea
          value={tradingAddress}
          onChange={(e) => setTradingAddress(e.target.value)}
          rows={3}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Business phone</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label className={labelClass}>Proof of trading</label>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full text-sm"
        />
        <p className="text-[11px] font-mono text-inkSoft mt-2">
          PDF, JPG or PNG, up to 10 MB. For example a Companies House certificate, VAT certificate,
          motor trade insurance or a recent trading invoice. Only our admin team can view it.
        </p>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}

      <button
        type="button"
        onClick={onSubmit}
        disabled={busy}
        className="w-full bg-amber text-ink font-bold text-sm py-3 hover:bg-amberDeep transition disabled:opacity-50"
      >
        {busy ? 'Submitting…' : 'Submit application'}
      </button>
    </div>
  );
}
