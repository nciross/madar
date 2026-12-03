/**
 * Madar means orbit: a friendly robot, the AI that builds the apps, with its orbit around it and a
 * moon riding on it. Flat and rounded; its colours come from where it sits.
 */
export function Mark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 72 56" aria-hidden="true">
      {/* The far side of the orbit, behind the robot. */}
      <path
        className="logo-ring"
        d="M4.05 41.63A34 13-20 0 1 67.95 18.37"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        className="logo-antenna"
        x1="36"
        y1="15"
        x2="36"
        y2="8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle className="logo-head" cx="36" cy="7" r="3.6" />
      <rect className="logo-head" x="20" y="14" width="32" height="30" rx="10" />
      <g className="logo-eyes">
        <circle cx="30" cy="28" r="3.6" />
        <circle cx="42" cy="28" r="3.6" />
      </g>
      {/* The near side of the orbit, in front of it. */}
      <path
        className="logo-ring"
        d="M67.95 18.37A34 13-20 0 1 4.05 41.63"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle className="logo-moon" cx="4.05" cy="41.63" r="4.4" strokeWidth="2" />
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
