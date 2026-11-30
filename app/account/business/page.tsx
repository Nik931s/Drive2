import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabaseServer';
import BusinessApplicationForm from '@/components/BusinessApplicationForm';

export const dynamic = 'force-dynamic';

export default async function BusinessAccountPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('business_status, company_name, company_number, trading_address, business_phone, rejection_reason')
    .eq('id', user.id)
    .single();

  const status: string = profile?.business_status || 'none';

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <h1 className="font-display text-5xl mb-2">Business account</h1>

      {status === 'pending' && (
        <div className="bg-white border border-chrome p-5">
          <p className="font-bold mb-1">Application under review</p>
          <p className="text-sm text-inkSoft">
            We’ve received the details and proof of trading for {profile?.company_name}. We’ll email
            you as soon as it has been checked. Until then you can browse and bid, but business
            selling is locked.
          </p>
        </div>
      )}

      {status === 'approved' && (
        <div className="bg-white border border-chrome p-5">
          <p className="font-bold mb-1">Your business account is approved</p>
          <p className="text-sm text-inkSoft mb-4">{profile?.company_name} can now list vehicles for sale.</p>
          <Link href="/sell" className="inline-block bg-amber text-ink font-bold text-sm px-5 py-2.5 hover:bg-amberDeep transition">
            Sell a car
          </Link>
        </div>
      )}

      {(status === 'none' || status === 'rejected') && (
        <>
          {status === 'rejected' ? (
            <div className="bg-white border border-chrome p-5 mb-5">
              <p className="font-bold mb-1">Your application wasn’t approved</p>
              {profile?.rejection_reason && (
                <p className="text-sm text-inkSoft mb-1">Reason: {profile.rejection_reason}</p>
              )}
              <p className="text-sm text-inkSoft">You can correct the details below and apply again.</p>
            </div>
          ) : (
            <p className="text-sm text-inkSoft mb-5">
              Selling as a dealer or trader? Tell us about your business and upload proof of trading.
              We review every application before business selling is unlocked.
            </p>
          )}
          <BusinessApplicationForm
            userId={user.id}
            defaults={{
              companyName: profile?.company_name || '',
              companyNumber: profile?.company_number || '',
              tradingAddress: profile?.trading_address || '',
              phone: profile?.business_phone || '',
            }}
          />
        </>
      )}
    </div>
  );
}
