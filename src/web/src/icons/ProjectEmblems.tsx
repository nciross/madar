import type { ReactNode } from "react";

/*
 * The emblems a project can wear, one per kind of work. The AI picks one from the project's
 * description; the API sends only its name, never a drawing, so nothing generated reaches the
 * page. Line pictograms on a 24-unit grid, 1.8-unit round line, in the text colour of their tile,
 * which takes the person's accent and follows the theme.
 */

const emblems: Record<string, ReactNode> = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <rect x="7" y="13" width="3.5" height="3.5" rx="0.8" className="emblem-fill" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  notes: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
    </>
  ),
  document: (
    <>
      <path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8Z" />
      <path d="M14 3v5h5M8.5 13h7M8.5 16.5h5" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5Z" />
      <path d="M9 8h6M9 11.5h6M9 15h3" />
    </>
  ),
  box: (
    <>
      <path d="M12 2.8 20 7v10l-8 4.2L4 17V7Z" />
      <path d="M4 7l8 4.2L20 7M12 11.2v10M8 4.9l8 4.3" />
    </>
  ),
  truck: (
    <>
      <path d="M2.5 6.5h11v10h-11ZM13.5 10h4l3 3.5v3h-7" />
      <circle cx="7" cy="17.5" r="2" className="emblem-cut" />
      <circle cx="17" cy="17.5" r="2" className="emblem-cut" />
    </>
  ),
  car: (
    <>
      <path d="M4 17v-4.5l2-5A2 2 0 0 1 7.9 6h8.2a2 2 0 0 1 1.9 1.5l2 5V17Z" />
      <path d="M4 12.5h16" />
      <circle cx="8" cy="17" r="1.9" className="emblem-cut" />
      <circle cx="16" cy="17" r="1.9" className="emblem-cut" />
    </>
  ),
  badge: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2.5" />
      <path d="M10 4V2.5h4V4" />
      <circle cx="12" cy="10.5" r="2.5" />
      <path d="M8.5 17a3.5 3.5 0 0 1 7 0" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19.5a6 6 0 0 1 12 0" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M15.8 14.1A4.8 4.8 0 0 1 21 19" />
    </>
  ),
  chat: (
    <>
      <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <rect x="5.5" y="12" width="3" height="5" rx="1" />
      <rect x="10.5" y="7" width="3" height="10" rx="1" />
      <rect x="15.5" y="9.5" width="3" height="7.5" rx="1" className="emblem-fill" />
    </>
  ),
  checklist: (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      <path d="m7.8 9 1.5 1.5L12 8M14.2 9.3h2.5M7.8 15l1.5 1.5L12 14M14.2 15.3h2.5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 19 5.8v5.7c0 4.4-3 7.9-7 9.5-4-1.6-7-5.1-7-9.5V5.8Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  wrench: (
    <path d="M14.5 4.5a4.5 4.5 0 0 0-4.3 5.9l-6.4 6.4a1.9 1.9 0 0 0 2.7 2.7l6.4-6.4a4.5 4.5 0 0 0 5.9-4.3l-2.6 2.6-2.4-.6-.6-2.4Z" />
  ),
  cap: (
    <>
      <path d="M2.5 9.5 12 5l9.5 4.5L12 14Z" />
      <path d="M6.5 11.5V16c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.5M21.5 9.5v5" />
    </>
  ),
  cart: (
    <>
      <path d="M3 4h2.2l2.2 11h10.4l2-8H6.3" />
      <circle cx="9" cy="19" r="1.5" />
      <circle cx="17" cy="19" r="1.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  star: <path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" />,
  bulb: (
    <>
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 1.9V16h5.2v-.3c0-.7.4-1.4 1-1.9A6 6 0 0 0 12 3Z" />
      <path d="M9.5 19h5M10.5 21.5h3" />
    </>
  ),
  heart: (
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
  ),
  book: (
    <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5ZM12 6.5v13" />
  ),
  building: (
    <>
      <path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M16 9h1.5a2 2 0 0 1 2 2v10M3 21h18" />
      <path d="M8.5 7.5h1M11.5 7.5h1M8.5 11h1M11.5 11h1M8.5 14.5h1M11.5 14.5h1" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  spark: (
    <>
      <path d="m11 3 1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8Z" />
      <path d="m18.5 14.5.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" className="emblem-fill" />
    </>
  ),
  robot: (
    <>
      <path d="M12 7.6V4.8" />
      <circle cx="12" cy="3.8" r="1.2" className="emblem-fill" />
      <ellipse cx="11.6" cy="13.8" rx="8.2" ry="5.9" transform="rotate(-10 11.6 13.8)" />
      <path d="M9 12.9v2M14 12v2" />
      <circle cx="20.4" cy="15.6" r="1.7" className="emblem-fill" />
    </>
  ),
};

export const emblemNames = Object.keys(emblems);

/** The emblem's drawing, or nothing for a name it does not know. */
export function Emblem({ name }: { name: string | undefined }) {
  const drawing = name ? emblems[name] : undefined;
  if (!drawing) {
    return null;
  }
  return (
    <svg className="emblem" viewBox="0 0 24 24" aria-hidden="true">
      {drawing}
    </svg>
  );
}
