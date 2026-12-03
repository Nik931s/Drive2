'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabaseClient';
import AuctionStatusBar from '@/components/AuctionStatusBar';
import { fmtMoney, getAuctionState, minNextBid } from '@/lib/auction';
import { useNow } from '@/lib/useAuctionClock';
import type { Listing } from '@/lib/types';

export type AuctionSnapshot = Pick<
  Listing,
  'status' | 'price' | 'bid_count' | 'bid_increment' | 'auction_start' | 'auction_end' | 'has_reserve' | 'reserve_met'
>;

type Bid = { amount: number; created_at: string; bidder_label: string; is_you: boolean };

const SNAPSHOT_COLUMNS =
  'status, price, bid_count, bid_increment, auction_start, auction_end, has_reserve, reserve_met';

function preventScrollChange(e: React.WheelEvent<HTMLInputElement>) {
  (e.target as HTMLInputElement).blur();
}

function toSnapshot(row: any): AuctionSnapshot {
  return {
    status: row.status,
    price: Number(row.price),
    bid_count: Number(row.bid_count),
    bid_increment: Number(row.bid_increment),
    auction_start: row.auction_start,
    auction_end: row.auction_end,
    has_reserve: !!row.has_reserve,
    reserve_met: !!row.reserve_met,
  };
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Europe/London',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function BidPanel({
  listingId,
  initial,
  isOwner,
  isLoggedIn,
}: {
  listingId: string;
  initial: AuctionSnapshot;
  isOwner: boolean;
  isLoggedIn: boolean;
}) {
  const supabase = createClient();
  const now = useNow();

  const [auction, setAuction] = useState<AuctionSnapshot>(initial);
  const [bids, setBids] = useState<Bid[]>([]);
  const [amount, setAmount] = useState(String(minNextBid(initial)));
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadBids = useCallback(async () => {
    const { data } = await supabase.rpc('get_bid_history', { p_listing_id: listingId });
    if (data) setBids(data as Bid[]);
  }, [supabase, listingId]);

  const refreshListing = useCallback(async () => {
    const { data } = await supabase.from('listings').select(SNAPSHOT_COLUMNS).eq('id', listingId).single();
    if (data) setAuction(toSnapshot(data));
  }, [supabase, listingId]);

  useEffect(() => {
    loadBids();
  }, [loadBids]);

  // Live updates: whenever this listing's row changes (new bid, extended end
  // time, auction closed) every viewer is told straight away.
  useEffect(() => {
    const channel = supabase
      .channel(`listing-${listingId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'listings', filter: `id=eq.${listingId}` },
        (payload) => {
          setAuction((prev) => ({ ...prev, ...toSnapshot({ ...prev, ...payload.new }) }));
          loadBids();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, listingId, loadBids]);

  // Keep the suggested bid at or above the current minimum.
  const minBid = minNextBid(auction);
  useEffect(() => {
    setAmount((prev) => (Number(prev) < minBid ? String(minBid) : prev));
  }, [minBid]);

  const state = getAuctionState(auction, now);
  const isLive = state === 'live';

  // Highest bid first (ties broken by most recent).
  const sortedBids = [...bids].sort(
    (a, b) => b.amount - a.amount || new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const topBid = sortedBids[0];
  const iAmHighest = !!topBid?.is_you;
  const iHaveBid = bids.some((b) => b.is_you);

  async function placeBid() {
    setError(null);
    setNotice(null);
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter a valid bid amount.');
      setConfirming(false);
      return;
    }
    setSubmitting(true);
    const { error: rpcError } = await supabase.rpc('place_bid', { p_listing_id: listingId, p_amount: value });
    setSubmitting(false);
    setConfirming(false);
    if (rpcError) {
      setError(rpcError.message);
      await Promise.all([refreshListing(), loadBids()]);
      return;
    }
    setNotice('Bid placed. You are the highest bidder.');
    await Promise.all([refreshListing(), loadBids()]);
  }

  const reserveText = auction.has_reserve ? (auction.reserve_met ? 'Reserve met' : 'Reserve not met') : 'No reserve';

  return (
    <div className="border border-line bg-surface rounded-card shadow-card overflow-hidden text-ink">
      <AuctionStatusBar listing={auction} variant="full" />

      <div className="p-4">
        {/* Current bid + count */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-inkSoft">
              {state === 'sold' ? 'Winning bid' : auction.bid_count > 0 ? 'Current bid' : 'Starting bid'}
            </p>
            <p className="font-display text-5xl leading-none text-ink">{fmtMoney(auction.price)}</p>
          </div>
          <div className="text-right font-mono text-xs text-inkSoft">
            <p>
              {auction.bid_count} bid{auction.bid_count === 1 ? '' : 's'}
            </p>
            <p className={auction.has_reserve && auction.reserve_met ? 'text-success' : ''}>{reserveText}</p>
          </div>
        </div>

        {/* Highest bidder */}
        {topBid && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-line bg-accent-soft px-3 py-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-widest text-inkSoft">
                {state === 'sold' ? 'Winning bidder' : 'Highest bidder'}
              </p>
              <p className="truncate font-bold text-ink">
                {topBid.bidder_label}
                {topBid.is_you && <span className="ml-1 text-success">(you)</span>}
              </p>
            </div>
            <p className="font-display text-2xl text-accent">{fmtMoney(topBid.amount)}</p>
          </div>
        )}

        {iAmHighest && isLive && <p className="mt-3 text-sm font-bold text-success">You&apos;re the highest bidder.</p>}
        {iHaveBid && !iAmHighest && isLive && <p className="mt-3 text-sm font-bold text-danger">You&apos;ve been outbid.</p>}
        {iAmHighest && state === 'sold' && (
          <p className="mt-3 text-sm font-bold text-success">Congratulations — you won this auction.</p>
        )}

        {/* Bid form */}
        {isLive && (
          <div className="mt-4">
            {!isLoggedIn ? (
              <p className="text-sm text-inkSoft">
                <Link href="/login" className="underline text-ink font-bold hover:text-accent-hover">Log in</Link> or{' '}
                <Link href="/signup" className="underline text-ink font-bold hover:text-accent-hover">sign up</Link> to place a bid.
              </p>
            ) : isOwner ? (
              <p className="text-sm text-inkSoft">You can&apos;t bid on your own listing.</p>
            ) : (
              <>
                <label className="block text-xs font-semibold uppercase text-inkSoft mb-1">
                  Your bid (minimum {fmtMoney(minBid)})
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center rounded-lg border border-line bg-canvas px-3 focus-within:border-accent">
                    <span className="text-inkSoft mr-1">£</span>
                    <input
                      type="number"
                      min={minBid}
                      step={1}
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setConfirming(false);
                      }}
                      onWheel={preventScrollChange}
                      className="w-full bg-transparent py-2 text-sm text-ink outline-none"
                    />
                  </div>
                  {!confirming ? (
                    <button
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setConfirming(true);
                      }}
                      className="rounded-lg bg-accent px-5 py-2 font-bold text-ink transition-colors hover:bg-accent-hover"
                    >
                      Place bid
                    </button>
                  ) : (
                    <button
                      onClick={placeBid}
                      disabled={submitting}
                      className="rounded-lg bg-volt px-5 py-2 font-bold text-canvas transition-opacity disabled:opacity-50"
                    >
                      {submitting ? 'Placing…' : `Confirm ${fmtMoney(Number(amount) || 0)}`}
                    </button>
                  )}
                </div>
                {confirming && (
                  <p className="text-xs text-inkSoft mt-2">
                    Bids are binding. Press confirm to place a bid of {fmtMoney(Number(amount) || 0)}, or change the
                    amount to cancel.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {error && <p className="text-sm text-danger mt-3">{error}</p>}
        {notice && <p className="text-sm text-success mt-3">{notice}</p>}

        {/* Bid history */}
        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between">
            <h4 className="font-display text-lg text-ink">Bid history</h4>
            {sortedBids.length > 0 && (
              <span className="font-mono text-[10px] uppercase tracking-widest text-inkSoft">
                {sortedBids.length} bid{sortedBids.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {sortedBids.length === 0 ? (
            <p className="text-xs text-inkSoft">No bids yet.</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto rounded-lg border border-line divide-y divide-line">
              {sortedBids.map((b, i) => (
                <li
                  key={`${b.created_at}-${b.amount}`}
                  className={`grid grid-cols-[1fr_auto] gap-x-3 px-3 py-2 font-mono text-xs ${
                    i === 0 ? 'bg-surfaceHi' : ''
                  }`}
                >
                  <span className={`truncate ${i === 0 ? 'font-bold text-ink' : 'text-ink'}`}>
                    {b.bidder_label}
                    {b.is_you && <span className="ml-1 text-success">(you)</span>}
                    {i === 0 && (
                      <span className="ml-2 rounded-pill bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-ink">
                        {state === 'sold' ? 'Winner' : 'Highest'}
                      </span>
                    )}
                  </span>
                  <span className={`text-right ${i === 0 ? 'font-bold text-accent' : 'text-ink'}`}>
                    {fmtMoney(b.amount)}
                  </span>
                  <span className="col-span-2 text-[11px] text-inkSoft">{fmtTime(b.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
