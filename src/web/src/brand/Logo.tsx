/** The star and the satellite on its orbit, without the name. */
export function Mark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <g transform="rotate(-28 24 24)">
        <ellipse className="logo-orbit" cx="24" cy="24" rx="20" ry="9" />
        <circle className="logo-satellite" r="3.6" />
      </g>
      <path
        className="logo-star"
        d="M24 14l2.93 2.93h4.14v4.14L34 24l-2.93 2.93v4.14h-4.14L24 34l-2.93-2.93h-4.14v-4.14L14 24l2.93-2.93v-4.14h4.14z"
      />
    </svg>
  );
}

/** Madar means orbit: a star, and what travels around it. */
export function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo-word">Madar</span>
    </span>
  );
}
