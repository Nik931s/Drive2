'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';

type Option = { value: string; label: string; count: number };
type MakeOption = Option & { models: Option[] };

const FILTER_KEYS = [
  'minPrice', 'maxPrice', 'minMileage', 'maxMileage', 'minYear', 'maxYear',
  'minDoors', 'maxDoors', 'minSeats', 'maxSeats', 'minEngineSize', 'maxEngineSize',
  'body', 'make', 'model', 'variant', 'fuel', 'catStatus', 'postcode', 'q',
];

const labelClass = 'block text-[11px] font-semibold uppercase tracking-wide text-inkSoft mb-2';
const inputClass = 'w-full border border-chrome px-2 py-1.5 text-sm bg-gray-100 text-gray-900';

// Defined outside Filters so inputs don't remount (and lose focus) on every keystroke.
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function RangeField({
  label, minValue, maxValue, onMin, onMax, onCommit, minPlaceholder, maxPlaceholder, step,
}: {
  label: string;
  minValue: string;
  maxValue: string;
  onMin: (v: string) => void;
  onMax: (v: string) => void;
  onCommit: () => void;
  minPlaceholder: string;
  maxPlaceholder: string;
  step?: number;
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input type="number" step={step} placeholder={minPlaceholder} value={minValue}
          onChange={(e) => onMin(e.target.value)} onBlur={onCommit} className={inputClass} />
        <span className="text-inkSoft text-xs">to</span>
        <input type="number" step={step} placeholder={maxPlaceholder} value={maxValue}
          onChange={(e) => onMax(e.target.value)} onBlur={onCommit} className={inputClass} />
      </div>
    </Field>
  );
}

export default function Filters({
  bounds,
  makes,
  allModels,
  bodyTypes,
  fuelTypes,
  catStatuses,
  totalCount,
}: {
  bounds: {
    minPrice: number; maxPrice: number;
    minMileage: number; maxMileage: number;
    minYear: number; maxYear: number;
    minDoors: number; maxDoors: number;
    minSeats: number; maxSeats: number;
    minEngineSize: number; maxEngineSize: number;
  };
  makes: MakeOption[];
  allModels: Option[];
  bodyTypes: Option[];
  fuelTypes: Option[];
  catStatuses: Option[];
  totalCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minMileage, setMinMileage] = useState(searchParams.get('minMileage') || '');
  const [maxMileage, setMaxMileage] = useState(searchParams.get('maxMileage') || '');
  const [minYear, setMinYear] = useState(searchParams.get('minYear') || '');
  const [maxYear, setMaxYear] = useState(searchParams.get('maxYear') || '');
  const [minDoors, setMinDoors] = useState(searchParams.get('minDoors') || '');
  const [maxDoors, setMaxDoors] = useState(searchParams.get('maxDoors') || '');
  const [minSeats, setMinSeats] = useState(searchParams.get('minSeats') || '');
  const [maxSeats, setMaxSeats] = useState(searchParams.get('maxSeats') || '');
  const [minEngineSize, setMinEngineSize] = useState(searchParams.get('minEngineSize') || '');
  const [maxEngineSize, setMaxEngineSize] = useState(searchParams.get('maxEngineSize') || '');
  const [body, setBody] = useState(searchParams.get('body') || 'all');
  const [make, setMake] = useState(searchParams.get('make') || 'all');
  const [model, setModel] = useState(searchParams.get('model') || 'all');
  const [variant, setVariant] = useState(searchParams.get('variant') || '');
  const [fuel, setFuel] = useState(searchParams.get('fuel') || 'all');
  const [catStatus, setCatStatus] = useState(searchParams.get('catStatus') || 'all');
  const [postcode, setPostcode] = useState(searchParams.get('postcode') || '');
  const [radius, setRadius] = useState(searchParams.get('radius') || '10');
  const [q, setQ] = useState(searchParams.get('q') || '');

  const modelOptions: Option[] =
    make === 'all' ? allModels : (makes.find((m) => m.value === make)?.models || []);

  // Number of filters currently applied (from the URL, so it reflects what results show)
  const activeCount = FILTER_KEYS.filter((k) => {
    const v = searchParams.get(k);
    return v && v !== 'all';
  }).length;

  // Close on outside click and on Escape
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent | TouchEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function apply(overrides: Record<string, string> = {}) {
    const params = new URLSearchParams();
    const values: Record<string, string> = {
      minPrice, maxPrice, minMileage, maxMileage, minYear, maxYear,
      minDoors, maxDoors, minSeats, maxSeats, minEngineSize, maxEngineSize,
      body, make, model, variant, fuel, catStatus, postcode, radius, q,
      ...overrides,
    };
    Object.entries(values).forEach(([k, v]) => {
      if (v && v !== 'all') params.set(k, v);
    });
    ['state', 'sort'].forEach((k) => {
      const v = searchParams.get(k);
      if (v) params.set(k, v);
    });
    router.push(`${pathname}?${params.toString()}`);
  }

  function reset() {
    setMinPrice(''); setMaxPrice('');
    setMinMileage(''); setMaxMileage('');
    setMinYear(''); setMaxYear('');
    setMinDoors(''); setMaxDoors('');
    setMinSeats(''); setMaxSeats('');
    setMinEngineSize(''); setMaxEngineSize('');
    setBody('all'); setMake('all'); setModel('all');
    setVariant(''); setFuel('all'); setCatStatus('all');
    setPostcode(''); setRadius('10'); setQ('');
    router.push(pathname);
  }

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex items-center gap-2 bg-ink text-concrete font-bold text-sm px-4 py-2.5 hover:bg-inkSoft transition"
      >
        Filters
        {activeCount > 0 && (
          <span className="bg-amber text-ink font-mono text-[11px] px-1.5 leading-5">
            {activeCount}
          </span>
        )}
        <span aria-hidden className="text-xs">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-30 w-[min(92vw,46rem)] bg-gray-100 text-black border border-chrome p-4 max-h-[calc(100vh-9rem)] overflow-y-auto shadow-lg">
          <h3 className="font-display text-lg mb-1 flex justify-between items-center">
            Filters
            <button className="text-[11px] font-mono text-inkSoft underline" onClick={reset}>
              Reset
            </button>
          </h3>
          <p className="text-[11px] font-mono text-inkSoft mb-3">{totalCount} total vehicles listed</p>

          {/* Change sm:grid-cols-2 to grid-cols-1 for a single narrow column like the old sidebar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6">
            <Field label="Search">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && apply()}
                placeholder="Make, model…"
                className={inputClass}
              />
            </Field>

            <Field label="Make">
              <select
                value={make}
                onChange={(e) => { setMake(e.target.value); setModel('all'); apply({ make: e.target.value, model: 'all' }); }}
                className={inputClass}
              >
                <option value="all">All makes ({totalCount})</option>
                {makes.map((m) => <option key={m.value} value={m.value}>{m.label} ({m.count})</option>)}
              </select>
            </Field>

            <Field label="Model">
              <select
                value={model}
                onChange={(e) => { setModel(e.target.value); apply({ model: e.target.value }); }}
                className={inputClass}
              >
                <option value="all">All models</option>
                {modelOptions.map((m) => <option key={m.value} value={m.value}>{m.label} ({m.count})</option>)}
              </select>
            </Field>

            <Field label="Variant / trim">
              <input
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                onBlur={() => apply()}
                placeholder="e.g. ST-Line"
                className={inputClass}
              />
            </Field>

            <Field label="Body type">
              <select value={body} onChange={(e) => { setBody(e.target.value); apply({ body: e.target.value }); }} className={inputClass}>
                <option value="all">All ({totalCount})</option>
                {bodyTypes.map((b) => <option key={b.value} value={b.value}>{b.label} ({b.count})</option>)}
              </select>
            </Field>

            <Field label="Fuel type">
              <select value={fuel} onChange={(e) => { setFuel(e.target.value); apply({ fuel: e.target.value }); }} className={inputClass}>
                <option value="all">All ({totalCount})</option>
                {fuelTypes.map((f) => <option key={f.value} value={f.value}>{f.label} ({f.count})</option>)}
              </select>
            </Field>

            <Field label="Write-off category">
              <select value={catStatus} onChange={(e) => { setCatStatus(e.target.value); apply({ catStatus: e.target.value }); }} className={inputClass}>
                <option value="all">All ({totalCount})</option>
                {catStatuses.map((c) => <option key={c.value} value={c.value}>{c.label} ({c.count})</option>)}
              </select>
            </Field>

            <Field label="Location">
              <div className="flex items-center gap-2">
                <input
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  placeholder="Postcode"
                  className={inputClass}
                />
                <select
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  className="border border-chrome px-2 py-1.5 text-sm"
                >
                  {[5, 10, 25, 50, 100].map((r) => <option key={r} value={r}>{r} mi</option>)}
                  <option value="any">Nationwide</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => apply()}
                className="mt-2 w-full text-xs font-bold border border-chrome py-1.5 hover:border-ink"
              >
                Search near postcode
              </button>
            </Field>

            <RangeField
              label={`Price (£${bounds.minPrice.toLocaleString()} – £${bounds.maxPrice.toLocaleString()})`}
              minValue={minPrice} maxValue={maxPrice}
              onMin={setMinPrice} onMax={setMaxPrice} onCommit={() => apply()}
              minPlaceholder={`Min £${bounds.minPrice}`} maxPlaceholder={`Max £${bounds.maxPrice}`}
            />

            <RangeField
              label={`Mileage (${bounds.minMileage.toLocaleString()} – ${bounds.maxMileage.toLocaleString()} mi)`}
              minValue={minMileage} maxValue={maxMileage}
              onMin={setMinMileage} onMax={setMaxMileage} onCommit={() => apply()}
              minPlaceholder={`Min ${bounds.minMileage}`} maxPlaceholder={`Max ${bounds.maxMileage}`}
            />

            <RangeField
              label={`Year (${bounds.minYear} – ${bounds.maxYear})`}
              minValue={minYear} maxValue={maxYear}
              onMin={setMinYear} onMax={setMaxYear} onCommit={() => apply()}
              minPlaceholder={`From ${bounds.minYear}`} maxPlaceholder={`To ${bounds.maxYear}`}
            />

            <RangeField
              label={`Doors (${bounds.minDoors} – ${bounds.maxDoors})`}
              minValue={minDoors} maxValue={maxDoors}
              onMin={setMinDoors} onMax={setMaxDoors} onCommit={() => apply()}
              minPlaceholder="Min" maxPlaceholder="Max"
            />

            <RangeField
              label={`Seats (${bounds.minSeats} – ${bounds.maxSeats})`}
              minValue={minSeats} maxValue={maxSeats}
              onMin={setMinSeats} onMax={setMaxSeats} onCommit={() => apply()}
              minPlaceholder="Min" maxPlaceholder="Max"
            />

            <RangeField
              label={`Engine size (${bounds.minEngineSize}L – ${bounds.maxEngineSize}L)`}
              minValue={minEngineSize} maxValue={maxEngineSize}
              onMin={setMinEngineSize} onMax={setMaxEngineSize} onCommit={() => apply()}
              minPlaceholder="Min L" maxPlaceholder="Max L" step={0.1}
            />
          </div>

          <button
            type="button"
            onClick={() => { apply(); setOpen(false); }}
            className="mt-2 w-full bg-amber text-ink font-bold text-sm py-2.5 hover:bg-amberDeep transition"
          >
            Show results
          </button>
        </div>
      )}
    </div>
  );
}
