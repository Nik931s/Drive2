import Link from 'next/link';
import Image from 'next/image';
import type { Listing } from '@/lib/types';
import { fmtMoney } from '@/lib/auction';
import SaveButton from '@/components/SaveButton';
import DeleteListingButton from '@/components/DeleteListingButton';
import DistanceBadge from '@/components/DistanceBadge';
import AuctionStatusBar from '@/components/AuctionStatusBar';

export default function CarCard({
  listing,
  saved,
  showSaveButton,
  ownerActions,
}: {
  listing: Listing;
  saved?: boolean;
  showSaveButton?: boolean;
  ownerActions?: boolean;
}) {
  const cover = listing.listing_photos?.sort((a, b) => a.sort_order - b.sort_order)[0];
  return (
    <div className="card flex flex-col">
      <div className="h-40 relative border-b border-line bg-surfaceHi flex items-center justify-center overflow-hidden">
        {cover ? (
          <Image
            src={cover.storage_path}
            alt={`${listing.year} ${listing.make} ${listing.model}`}
            fill
            className="object-cover"
          />
        ) : (
          <span className="font-mono text-xs text-inkSoft">No photo yet</span>
        )}
        <div className="absolute top-2 right-2 bg-canvas/90 text-ink font-mono font-semibold text-xs px-2 py-1 rounded-pill border border-accent">
          {listing.bid_count > 0 ? 'Bid ' : 'From '}
          {fmtMoney(listing.price)}
        </div>
        {listing.is_featured && (
          <div className="absolute top-2 left-2 bg-accent text-white font-mono font-bold text-[10px] px-2 py-1 rounded-pill">
            FEATURED
          </div>
        )}
        {showSaveButton && !ownerActions && (
          <div className="absolute bottom-2 right-2">
            <SaveButton listingId={listing.id} initialSaved={!!saved} />
          </div>
        )}
      </div>
      <AuctionStatusBar listing={listing} variant="compact" />
      <div className="p-3 flex-1 flex flex-col">
        <p className="font-bold text-sm text-ink">{listing.year} {listing.make} {listing.model}</p>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-inkSoft">{listing.body_type} · {listing.color || '—'} · {listing.drivetrain || '—'}</p>
          <DistanceBadge lat={listing.latitude} lng={listing.longitude} />
        </div>
        <div className="grid grid-cols-2 gap-1 font-mono text-[10.5px] text-inkSoft border border-dashed border-line rounded-xl p-2 mt-auto">
          <div><b className="block text-ink text-xs">{(listing.mileage ?? 0).toLocaleString()}</b>miles</div>
          <div><b className="block text-ink text-xs">{listing.transmission}</b>transmission</div>
        </div>
        <Link
          href={`/listing/${listing.id}`}
          className="btn-primary mt-2 w-full text-xs py-2"
        >
          View auction
        </Link>
        {ownerActions && (
          <div className="mt-2 flex items-center gap-2">
            <Link
              href={`/listing/${listing.id}/edit`}
              className="btn-ghost flex-1 text-xs px-3 py-2"
            >
              Edit
            </Link>
            {listing.bid_count === 0 && <DeleteListingButton listingId={listing.id} />}
          </div>
        )}
      </div>
    </div>
  );
}
