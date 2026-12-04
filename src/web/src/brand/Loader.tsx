import { lessMotion } from "../ui/Accessibility";
import { useMedia } from "../ui/useMedia";
import { ANTENNA, ANTENNA_WEIGHT, BALL, ELLIPSE, EYES, MOON, RING_WEIGHT } from "./geometry";

const tilt = (ELLIPSE.tilt * Math.PI) / 180;
const at = (t: number) =>
  [
    ELLIPSE.cx +
      ELLIPSE.rx * Math.cos(t) * Math.cos(tilt) -
      ELLIPSE.ry * Math.sin(t) * Math.sin(tilt),
    ELLIPSE.cy +
      ELLIPSE.rx * Math.cos(t) * Math.sin(tilt) +
      ELLIPSE.ry * Math.sin(t) * Math.cos(tilt),
  ].map((value) => value.toFixed(2));

/** The whole orbit, once round, for the golden sun to follow. */
const [startX, startY] = at(0);
const [halfX, halfY] = at(Math.PI);
export const ORBIT_LOOP = `M${startX} ${startY}A${ELLIPSE.rx} ${ELLIPSE.ry} ${ELLIPSE.tilt} 1 1 ${halfX} ${halfY}A${ELLIPSE.rx} ${ELLIPSE.ry} ${ELLIPSE.tilt} 1 1 ${startX} ${startY}`;

/**
 * Madar's loading animation, made from its logo: the golden sun goes round the robot's orbit while
 * the robot bobs and blinks, over a running bar. The same screen as the one in index.html, styled
 * by public/boot.css, so nothing jumps when the code takes over. Still when motion is reduced.
 */
export function Loader({ label, size = 88 }: { label: string; size?: number }) {
  const still = useMedia("(prefers-reduced-motion: reduce)") || lessMotion();

  return (
    <div className="boot" role="status" aria-label={label}>
      <svg
        className="boot-mark loader-mark"
        viewBox="0 0 256 256"
        width={size}
        height={size}
        aria-hidden="true"
      >
        <g className="logo-ink">
          <ellipse
            cx={ELLIPSE.cx}
            cy={ELLIPSE.cy}
            rx={ELLIPSE.rx}
            ry={ELLIPSE.ry}
            transform={`rotate(${ELLIPSE.tilt} ${ELLIPSE.cx} ${ELLIPSE.cy})`}
            fill="none"
            strokeWidth={RING_WEIGHT}
          />
          <path d={ANTENNA} fill="none" strokeWidth={ANTENNA_WEIGHT} strokeLinecap="round" />
          <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} stroke="none" />
          <g className="loader-eyes">
            {EYES.map((eye) => (
              <rect key={eye.x} {...eye} rx={eye.width / 2} stroke="none" />
            ))}
          </g>
        </g>
        {still ? (
          <circle className="loader-sun" cx={MOON.cx} cy={MOON.cy} r={MOON.r + 2} />
        ) : (
          <circle className="loader-sun" r={MOON.r + 2}>
            <animateMotion dur="1.6s" repeatCount="indefinite" path={ORBIT_LOOP} />
          </circle>
        )}
      </svg>
      <div className="boot-bar" />
    </div>
  );
}
