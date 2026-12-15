'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { LandingPage } from '@/lib/landing';
import { landingSettings as defaults } from '@/lib/landing';

type Settings = typeof defaults;

export default function FadePages({
  pages,
  settings = defaults,
  slots,
}: {
  pages: LandingPage[];
  settings?: Settings;
  // Custom content for a page, keyed by page id. Replaces that page's default title/body/button.
  slots?: Record<string, ReactNode>;
}) {
  const wrap = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = pages.length;

  // One "step" of scroll moves from one page to the next.
  const stepPx = useCallback(
    () => (settings.scrollPerPageVh / 100) * window.innerHeight,
    [settings.scrollPerPageVh]
  );

  useEffect(() => {
    const update = () => {
      const el = wrap.current;
      if (!el) return;
      const scrolled = -el.getBoundingClientRect().top;
      const i = Math.round(scrolled / stepPx());
      setActive(Math.min(Math.max(i, 0), count - 1));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [count, stepPx]);

  const goTo = useCallback(
    (i: number) => {
      const el = wrap.current;
      if (!el) return;
      const top = window.scrollY + el.getBoundingClientRect().top;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: top + i * stepPx(), behavior: reduce ? 'auto' : 'smooth' });
    },
    [stepPx]
  );

  // Open the right page if the URL has a hash, e.g. /#page-two
  useEffect(() => {
    const i = pages.findIndex((p) => `#${p.id}` === window.location.hash);
    if (i > 0) goTo(i);
  }, [pages, goTo]);

  // Section height: (count - 1) steps of scrolling plus one screen.
  const height = `calc(${(count - 1) * settings.scrollPerPageVh}vh + 100vh)`;
  const fade = { transitionDuration: `${settings.fadeDurationMs}ms` };

  return (
    <section ref={wrap} className="relative" style={{ height }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        {pages.map((p, i) => {
          const isActive = i === active;
          return (
            <div
              key={p.id}
              id={p.id}
              aria-hidden={!isActive}
              style={fade}
              className={`absolute inset-0 transition-[opacity,visibility] motion-reduce:transition-none ${
                isActive ? 'visible opacity-100' : 'invisible opacity-0'
              }`}
            >
              {p.image && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div
                    className="absolute inset-0 bg-canvas"
                    style={{ opacity: settings.imageOverlay }}
                  />
                </>
              )}
              {slots?.[p.id] ? (
                <div className="relative flex h-full items-center justify-center px-12 md:px-6">
                  {slots[p.id]}
                </div>
              ) : (
              <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-6 pl-20 md:pl-28">
                {p.title && (
                  <h2 className="max-w-3xl font-display text-5xl text-ink md:text-7xl">{p.title}</h2>
                )}
                {p.body && <p className="mt-5 max-w-xl text-lg text-inkSoft">{p.body}</p>}
                {p.cta && (
                  <a
                    href={p.cta.href}
                    className="mt-8 w-fit rounded-pill bg-accent px-6 py-3 text-ink transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                  >
                    {p.cta.label}
                  </a>
                )}
              </div>
              )}
            </div>
          );
        })}

        {/* Left rail */}
        <nav aria-label="Page sections" className="absolute left-4 top-1/2 z-20 -translate-y-1/2 md:left-8">
          <ol className="relative flex flex-col gap-8">
            {/* track */}
            <span aria-hidden className="absolute left-[5px] top-1 bottom-1 w-px bg-line" />
            {/* progress fill */}
            <span
              aria-hidden
              className="absolute left-[5px] top-1 w-px bg-accent transition-[height] motion-reduce:transition-none"
              style={{
                height: `calc((100% - 0.5rem) * ${count > 1 ? active / (count - 1) : 0})`,
                transitionDuration: `${settings.fadeDurationMs}ms`,
              }}
            />
            {pages.map((p, i) => {
              const isActive = i === active;
              return (
                <li key={p.id} className="relative">
                  <a
                    href={`#${p.id}`}
                    aria-label={p.label}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      goTo(i);
                      history.replaceState(null, '', `#${p.id}`);
                    }}
                    className="group flex items-center gap-3 focus-visible:outline-none"
                  >
                    <span
                      className={`relative z-10 h-3 w-3 rounded-full border transition-colors group-focus-visible:ring-2 group-focus-visible:ring-volt ${
                        isActive
                          ? 'border-accent bg-accent'
                          : 'border-line bg-canvas group-hover:border-inkSoft'
                      }`}
                    />
                    <span
                      className={`max-w-[5rem] break-words text-sm leading-tight transition-opacity ${
                        isActive ? 'text-ink' : 'text-inkSoft'
                      } ${
                        settings.alwaysShowRailLabels || isActive
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                      } hidden md:inline`}
                    >
                      {p.label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}
