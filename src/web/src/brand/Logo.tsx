/**
 * Madar means orbit: a planet on its orbit, carrying the apps the factory builds as a stack of
 * tiles. Flat, rounded and friendly; its colours come from where it sits.
 */
export function Mark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 72 56" aria-hidden="true">
      {/* The far side of the orbit, behind the planet. */}
      <path
        className="logo-ring"
        d="M5.6 41.2C3 35 26 26 46 25.4c12-.4 20 2.2 20.6 5.6"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle className="logo-planet" cx="34" cy="38" r="16" />
      {/* The near side of the orbit, in front of it. */}
      <path
        className="logo-ring"
        d="M66.6 31c2.4 6-20.6 15.6-40.6 16.4-12 .4-20-2.2-20.4-6.2"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <g className="logo-tiles">
        <rect x="21" y="12" width="8.6" height="8.6" rx="2" />
        <rect x="30.7" y="12" width="8.6" height="8.6" rx="2" />
        <rect x="40.4" y="12" width="8.6" height="8.6" rx="2" />
        <rect x="25.85" y="2.3" width="8.6" height="8.6" rx="2" />
        <rect x="35.55" y="2.3" width="8.6" height="8.6" rx="2" />
      </g>
      <circle className="logo-moon" cx="66.6" cy="31" r="4.2" strokeWidth="2" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo-word">madar</span>
    </span>
  );
}
