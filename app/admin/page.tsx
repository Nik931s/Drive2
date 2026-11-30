import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { fmtDateTime, fmtMoney } from '@/lib/auction';
import AdminBusinessActions from '@/components/AdminBusinessActions';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;
const TABS = [
  { key: 'pending', label: 'Awaiting approval' },
  { key: 'active', label: 'Scheduled & live' },
  { key: 'sold', label: 'Sold' },
  { key: 'unsold', label: 'Unsold' },
  { key: 'cancelled', label: 'Cancelled' },
];
const BUSINESS_FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const { supabase } = await requireAdmin();

  // Close anything that has ended so it lands in the right tab.
  await supabase.rpc('finalise_auctions');

  const isBusiness = searchParams.tab === 'business';
  const tab = TABS.some((t) => t.key === searchParams.tab) ? searchParams.tab! : 'pending';
  const bstatus = BUSINESS_FILTERS.some((f) => f.key === searchParams.bstatus) ? searchParams.bstatus! : 'pending';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;

  const counts = await Promise.all(
    TABS.map(async (t) => {
      const { count } = await supabase
        .from('listings')
        .select('id', { count: 'exact', head: true })
        .eq('status', t.key);
      return count ?? 0;
    })
  );

  const { count: pendingBusinessCount } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('account_type', 'business')
    .eq('business_status', 'pending');

  // ---- Listings (existing behaviour) ----
  let rows: any[] = [];
  let totalPages = 1;
  if (!isBusiness) {
    let query = supabase
      .from('listings')
      .select('id, year, make, model, variant, status, price, bid_count, auction_start, auction_end, created_at, profiles!listings_seller_id_fkey(full_name)', { count: 'exact' })
      .eq('status', tab);

    if (tab === 'active') query = query.order('auction_end', { ascending: true });
    else if (tab === 'sold' || tab === 'unsold') query = query.order('auction_end', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const { data, count } = await query.range(from, from + PAGE_SIZE - 1);
    rows = data || [];
    totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  }

  // ---- Business applications ----
  let applications: any[] = [];
  if (isBusiness) {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, company_name, company_number, trading_address, business_phone, proof_path, business_status, business_submitted_at, business_reviewed_at, rejection_reason')
      .eq('account_type', 'business')
      .eq('business_status', bstatus)
      .order('business_submitted_at', { ascending: bstatus === 'pending' })
      .limit(100);

    // Proof files are private. Create a 1-hour viewing link for each.
    const admin = createAdminClient();
    applications = await Promise.all(
      (data || []).map(async (a: any) => {
        let proofUrl: string | null = null;
        if (a.proof_path) {
          const { data: signed } = await admin.storage
            .from('trading-proofs')
            .createSignedUrl(a.proof_path, 3600);
          proofUrl = signed?.signedUrl ?? null;
        }
        return { ...a, proofUrl };
      })
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <h1 className="font-display text-5xl mb-5">Manage listings</h1>

      <div className="border-b border-chrome flex flex-wrap gap-1 mb-5">
        {TABS.map((t, i) => (
          <Link
            key={t.key}
            href={`/admin?tab=${t.key}`}
            className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${
              !isBusiness && tab === t.key ? 'border-amber text-ink' : 'border-transparent text-inkSoft hover:text-ink'
            }`}
          >
            {t.label} <span className="font-mono text-xs text-inkSoft">({counts[i]})</span>
          </Link>
        ))}
        <Link
          href="/admin?tab=business"
          className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${
            isBusiness ? 'border-amber text-ink' : 'border-transparent text-inkSoft hover:text-ink'
          }`}
        >
          Business applications{' '}
          <span className="font-mono text-xs text-inkSoft">({pendingBusinessCount ?? 0})</span>
        </Link>
      </div>

      {isBusiness ? (
        <>
          <div className="flex gap-3 mb-4 text-xs font-bold">
            {BUSINESS_FILTERS.map((f) => (
              <Link
                key={f.key}
                href={`/admin?tab=business&bstatus=${f.key}`}
                className={bstatus === f.key ? 'underline text-ink' : 'text-inkSoft hover:text-ink'}
              >
                {f.label}
              </Link>
            ))}
          </div>

          {applications.length === 0 ? (
            <p className="text-sm text-inkSoft">No {bstatus} applications.</p>
          ) : (
            <div className="overflow-x-auto bg-white border border-chrome">
              <table className="w-full text-sm">
                <thead className="bg-concrete text-left text-[11px] uppercase tracking-wide text-inkSoft">
                  <tr>
                    <th className="px-3 py-2">Business</th>
                    <th className="px-3 py-2">Applicant</th>
                    <th className="px-3 py-2">Contact</th>
                    <th className="px-3 py-2">Submitted</th>
                    <th className="px-3 py-2">Proof</th>
                    <th className="px-3 py-2 text-right">{bstatus === 'pending' ? 'Decision' : 'Outcome'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-chrome align-top">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="px-3 py-2">
                        <p className="font-bold">{a.company_name || '—'}</p>
                        {a.company_number && (
                          <p className="font-mono text-xs text-inkSoft">No. {a.company_number}</p>
                        )}
                        <p className="text-xs text-inkSoft whitespace-pre-line mt-1">{a.trading_address}</p>
                      </td>
                      <td className="px-3 py-2">{a.full_name || '—'}</td>
                      <td className="px-3 py-2 font-mono text-xs">{a.business_phone || '—'}</td>
                      <td className="px-3 py-2 font-mono text-xs">{fmtDateTime(a.business_submitted_at)}</td>
                      <td className="px-3 py-2">
                        {a.proofUrl ? (
                          <a href={a.proofUrl} target="_blank" rel="noopener noreferrer" className="underline font-bold">
                            View file
                          </a>
                        ) : (
                          <span className="text-inkSoft">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {bstatus === 'pending' ? (
                          <AdminBusinessActions userId={a.id} />
                        ) : (
                          <div className="text-xs text-inkSoft">
                            <p className="font-mono">{fmtDateTime(a.business_reviewed_at)}</p>
                            {a.rejection_reason && <p className="mt-1">Reason: {a.rejection_reason}</p>}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          {rows.length === 0 ? (
            <p className="text-sm text-inkSoft">Nothing here.</p>
          ) : (
            <div className="overflow-x-auto bg-white border border-chrome">
              <table className="w-full text-sm">
                <thead className="bg-concrete text-left text-[11px] uppercase tracking-wide text-inkSoft">
                  <tr>
                    <th className="px-3 py-2">Car</th>
                    <th className="px-3 py-2">Seller</th>
                    <th className="px-3 py-2">Bid</th>
                    <th className="px-3 py-2">Bids</th>
                    <th className="px-3 py-2">Starts</th>
                    <th className="px-3 py-2">Ends</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-chrome">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-bold">
                        {r.year} {r.make} {r.model}
                        {r.variant && <span className="font-normal text-inkSoft"> {r.variant}</span>}
                      </td>
                      <td className="px-3 py-2">{r.profiles?.full_name || '—'}</td>
                      <td className="px-3 py-2 font-mono">{fmtMoney(r.price)}</td>
                      <td className="px-3 py-2 font-mono">{r.bid_count}</td>
                      <td className="px-3 py-2 font-mono text-xs">{fmtDateTime(r.auction_start)}</td>
                      <td className="px-3 py-2 font-mono text-xs">{fmtDateTime(r.auction_end)}</td>
                      <td className="px-3 py-2 text-right">
                        <Link href={`/admin/listings/${r.id}`} className="underline font-bold">Manage</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Link
                href={`/admin?tab=${tab}&page=${Math.max(1, page - 1)}`}
                className={`text-xs font-bold px-3 py-2 border border-chrome ${page <= 1 ? 'pointer-events-none opacity-40' : 'hover:border-ink'}`}
              >
                ← Prev
              </Link>
              <span className="text-xs font-mono text-inkSoft px-2">Page {page} of {totalPages}</span>
              <Link
                href={`/admin?tab=${tab}&page=${Math.min(totalPages, page + 1)}`}
                className={`text-xs font-bold px-3 py-2 border border-chrome ${page >= totalPages ? 'pointer-events-none opacity-40' : 'hover:border-ink'}`}
              >
                Next →
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
