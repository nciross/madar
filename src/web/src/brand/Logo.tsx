import { useId } from "react";

/*
 * Madar means orbit. The mark is a round robot, a small planet with an antenna, and its orbit
 * crosses its face as a grin: the one idea the logo is built on. A moon rides the orbit and a spark
 * tops the antenna. Flat and rounded; its colours come from where it sits.
 */

/** The orbit: the far side behind the head, the near side across the face. */
export const ORBIT_BACK = "M4.5 38C2 30 38 15.5 67.5 19.5";
export const ORBIT_FRONT =
  "M67.5 19.5C71 24 60 28.5 52 30.5C46 41.5 26 41.5 20.5 32.5C12 35.5 6 39 4.5 38";
export const SPARK = "M36 1.5Q36.9 6.1 41.5 7Q36.9 7.9 36 12.5Q35.1 7.9 30.5 7Q35.1 6.1 36 1.5Z";

export function Mark({ className = "logo-mark" }: { className?: string }) {
  // Each mark on the page needs its own clip, so the grin follows its own face.
  const face = useId();
  return (
    <svg className={className} viewBox="0 0 72 56" aria-hidden="true">
      <defs>
        <clipPath id={face}>
          <circle cx="36" cy="30" r="17" />
        </clipPath>
      </defs>
      <path
        className="logo-ring"
        d={ORBIT_BACK}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        className="logo-antenna"
        x1="36"
        y1="13.5"
        x2="36"
        y2="8"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path className="logo-head logo-spark" d={SPARK} />
      <circle className="logo-head" cx="36" cy="30" r="17" />
      <path
        className="logo-face"
        d="M27 25Q30 20 33 25M39 25Q42 20 45 25"
        fill="none"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        className="logo-ring"
        d={ORBIT_FRONT}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Where the orbit crosses the face, it is the grin. */}
      <path
        className="logo-face"
        d={ORBIT_FRONT}
        fill="none"
        strokeWidth="3.4"
        strokeLinecap="round"
        clipPath={`url(#${face})`}
      />
      <circle className="logo-moon" cx="67.5" cy="19.5" r="4.2" strokeWidth="2" />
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
