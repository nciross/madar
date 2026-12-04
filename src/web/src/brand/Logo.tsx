import {
  ANTENNA,
  ANTENNA_WEIGHT,
  BALL,
  EYES,
  LOCKUP_WIDTH,
  MOON,
  ORBIT,
  RING_WEIGHT,
  WORDMARK,
  WORDMARK_WEIGHT,
} from "./geometry";

/*
 * Madar means orbit. The mark is an orbit that is also the robot's head: the AI that builds the
 * apps, with its eyes inside and an antenna on top, and an amber moon on the orbit, the app it
 * builds. Every app is made in the same place, on the same path. See docs/brand/README.md.
 */

/** The mark's shapes, in a 256 square; the robot in the ink colour and the moon in amber. */
function Shapes() {
  return (
    <>
      <g className="logo-ink">
        <path d={ORBIT} fill="none" strokeWidth={RING_WEIGHT} strokeLinecap="round" />
        <path d={ANTENNA} fill="none" strokeWidth={ANTENNA_WEIGHT} strokeLinecap="round" />
        <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} stroke="none" />
        {EYES.map((eye) => (
          <rect key={eye.x} {...eye} rx={eye.width / 2} stroke="none" />
        ))}
      </g>
      <circle className="logo-moon" cx={MOON.cx} cy={MOON.cy} r={MOON.r} />
    </>
  );
}

/** The symbol alone. */
export function Mark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 256 256" aria-hidden="true">
      <Shapes />
    </svg>
  );
}

/** The symbol and the constructed "madar" wordmark, as one drawing. */
export function Logo() {
  return (
    <svg className="logo" viewBox={`0 0 ${LOCKUP_WIDTH} 256`} role="img" aria-label="Madar">
      <Shapes />
      <path
        className="logo-word"
        d={WORDMARK}
        fill="none"
        strokeWidth={WORDMARK_WEIGHT}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
