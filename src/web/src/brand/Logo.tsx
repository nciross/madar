/**
 * Madar means orbit: a happy robot, the AI that builds the apps, with its orbit around it, a moon
 * riding on it and a spark on its antenna. Flat and rounded; its colours come from where it sits.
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
        y2="9"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        className="logo-head logo-spark"
        d="M36 1.5Q36.9 6.1 41.5 7Q36.9 7.9 36 12.5Q35.1 7.9 30.5 7Q35.1 6.1 36 1.5Z"
      />
      <rect className="logo-head" x="20" y="14" width="32" height="30" rx="10" />
      {/* Eyes closed in a smile, rosy cheeks, a smile. */}
      <path
        className="logo-face"
        d="M26.5 28Q30 23.5 33.5 28M38.5 28Q42 23.5 45.5 28M31 33Q36 38 41 33"
        fill="none"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle className="logo-cheek" cx="25.5" cy="33" r="2.4" />
      <circle className="logo-cheek" cx="46.5" cy="33" r="2.4" />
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
