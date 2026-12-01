import Link from 'next/link';
import { createClient } from '@/lib/supabaseServer';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import MessageSellerButton from '@/components/MessageSellerButton';
import PaymentCalculator from '@/components/PaymentCalculator';
import SaveButton from '@/components/SaveButton';
import FeatureListingButton from '@/components/FeatureListingButton';
import DistanceBadge from '@/components/DistanceBadge';
import BidPanel from '@/components/BidPanel';
import { getIsAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export default async function ListingDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  // Close the auction if its time has passed (cheap, and keeps status accurate).
  await supabase.rpc('finalise_auctions');

  const { data: listing } = await supabase
    .from('listings')
    .select('*, listing_photos(storage_path, sort_order), profiles!listings_seller_id_fkey(full_name)')
    .eq('id', params.id)
    .single();

  if (!listing) notFound();

  const { data: { user } } = await supabase.auth.getUser();
  const isOwner = user?.id === listing.seller_id;
  const isAdmin = user ? await getIsAdmin(supabase, user.id) : false;

  let isSaved = false;
  if (user) {
    const { data: savedRow } = await supabase
      .from('saved_listings')
      .select('user_id')
      .eq('user_id', user.id)
      .eq('listing_id', listing.id)
      .maybeSingle();
    isSaved = !!savedRow;
  }

  const cover = listing.listing_photos?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0];

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="bg-surface border border-line rounded-card text-ink p-5 flex justify-between items-start mb-6">
        <div>
          <h1 className="font-display text-4xl">{listing.year} {listing.make} {listing.model}</h1>
          <p className="font-mono text-xs text-inkSoft mt-1 flex items-center gap-2 flex-wrap">
            <span>{listing.vin ? `VIN ${listing.vin} · ` : ''}Listed by {listing.profiles?.full_name || 'a seller'}</span>
            <DistanceBadge lat={listing.latitude} lng={listing.longitude} />
          </p>
        </div>
        {user && !isOwner && <SaveButton listingId={listing.id} initialSaved={isSaved} />}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <div className="bg-surface border border-line rounded-card h-56 flex items-center justify-center relative overflow-hidden">
            {cover ? (
              <Image src={cover.storage_path} alt={listing.model} fill className="object-cover" />
            ) : (
              <span className="font-mono text-xs text-inkSoft">No photo uploaded yet</span>
            )}
          </div>
          <p className="text-sm text-inkSoft mt-4 leading-relaxed">
            {listing.description || 'No description provided by the seller.'}
          </p>

          <PaymentCalculator price={listing.price} />
        </div>

        <div>
          <BidPanel
            listingId={listing.id}
            isOwner={isOwner}
            isLoggedIn={!!user}
            initial={{
              status: listing.status,
              price: Number(listing.price),
              bid_count: listing.bid_count,
              bid_increment: Number(listing.bid_increment),
              auction_start: listing.auction_start,
              auction_end: listing.auction_end,
              has_reserve: listing.has_reserve,
              reserve_met: listing.reserve_met,
            }}
          />

          <div className="border border-dashed border-inkSoft rounded-card p-4 font-mono text-xs mt-6">
            <p className="uppercase tracking-widest text-inkSoft text-[10px] border-b border-line pb-2 mb-2">Window sticker</p>
            <div className="spec-row"><span>Starting bid</span><span>£{Number(listing.starting_price ?? listing.price).toLocaleString()}</span></div>
            <div className="spec-row"><span>Mileage</span><span>{(listing.mileage ?? 0).toLocaleString()} mi</span></div>
            <div className="spec-row"><span>Body style</span><span>{listing.body_type}</span></div>
            {listing.variant && <div className="spec-row"><span>Variant</span><span>{listing.variant}</span></div>}
            <div className="spec-row"><span>Exterior</span><span>{listing.color || '—'}</span></div>
            <div className="spec-row"><span>Transmission</span><span>{listing.transmission}</span></div>
            <div className="spec-row"><span>Drivetrain</span><span>{listing.drivetrain || '—'}</span></div>
            <div className="spec-row"><span>Fuel type</span><span>{listing.fuel_type}</span></div>
            <div className="spec-row"><span>Year</span><span>{listing.year}</span></div>
            {listing.doors && <div className="spec-row"><span>Doors</span><span>{listing.doors}</span></div>}
            {listing.seats && <div className="spec-row"><span>Seats</span><span>{listing.seats}</span></div>}
            {listing.engine_size && <div className="spec-row"><span>Engine</span><span>{listing.engine_size}L</span></div>}
            <div className="spec-row"><span>Write-off status</span><span>{listing.cat_status}</span></div>
          </div>

          {!isOwner && user && listing.status !== 'pending' && (
            <MessageSellerButton listingId={listing.id} sellerId={listing.seller_id} />
          )}
          {isOwner && (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-inkSoft">This is your listing.</p>
              <Link href={`/listing/${listing.id}/edit`} className="inline-block text-xs font-bold px-3 py-2 border border-line hover:border-inkSoft rounded-pill">
                Edit listing
              </Link>
              <FeatureListingButton listingId={listing.id} isFeatured={listing.is_featured} />
            </div>
          )}
          {isAdmin && (
            <p className="mt-4 text-sm">
              <Link href={`/admin/listings/${listing.id}`} className="underline font-bold text-ink">
                Manage this auction (admin)
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
