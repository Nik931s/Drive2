// Edit this file in git to change the landing page. No component changes needed.

export type LandingPage = {
  id: string;        // used for the rail link + URL hash (letters, digits, hyphens)
  label: string;     // short name shown on the left rail
  title?: string;    // optional: leave out when a page's content is supplied from app/page.tsx
  body?: string;
  image?: string;    // e.g. '/landing/page-1.jpg' (put files in /public/landing). Omit for a plain background.
  cta?: { label: string; href: string };
};

export const landingSettings = {
  // How much you scroll to move from one page to the next, in viewport heights.
  scrollPerPageVh: 80,
  // Crossfade length in milliseconds.
  fadeDurationMs: 700,
  // 0 to 1. Darkness of the overlay on top of page images (keeps text readable).
  imageOverlay: 0.55,
  // Show page names next to the rail dots all the time (true) or only on hover/focus (false).
  alwaysShowRailLabels: false,
};

export const landingPages: LandingPage[] = [
  {
    id: 'home',
    label: 'Home',
    // Content for this page is your hero, which lives in app/page.tsx
  },
  {
    id: 'page-one',
    label: 'User Verification',
    title: 'User Verification',
    body: 'Placeholder text for the first page. Replace this in content/landing.ts.',
    cta: { label: 'Browse auctions', href: '/auctions' },
  },
  {
    id: 'page-two',
    label: 'Auctions and Classified Lsitings',
    title: 'Auctions and Classified Lsitings',
    body: 'Placeholder text for the second page. Replace this in content/landing.ts.',
  },
  {
    id: 'page-three',
    label: 'Pricing',
    title: 'Pricing',
    body: 'Placeholder text for the third page. Replace this in content/landing.ts.',
    cta: { label: 'Sell your car', href: '/sell' },
  },
];
