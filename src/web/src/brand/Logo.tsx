import { type RefObject, useEffect, useRef } from "react";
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
 * Wherever it appears, the robot's eyes follow the pointer, unless motion is reduced.
 */

/** Where the eyes look from, in the mark's 256 square. */
const EYES_CENTRE = {
  x: ((EYES[0].x + EYES[1].x + EYES[1].width) / 2) as number,
  y: (EYES[0].y + EYES[0].height / 2) as number,
};
const REACH = 14;

/**
 * Turns the robot's eyes toward the pointer, wherever it is on the page. It answers the person's
 * own pointer, a small move, so it stays on even when the device asks for reduced motion.
 */
function useEyesFollow(
  svg: RefObject<SVGSVGElement | null>,
  eyes: RefObject<SVGGElement | null>,
  viewWidth: number,
) {
  useEffect(() => {
    let frame = 0;
    let pointer = { x: 0, y: 0 };

    function look() {
      frame = 0;
      const box = svg.current?.getBoundingClientRect();
      if (!box || box.width === 0) {
        return;
      }
      const unit = box.height / 256;
      const dx = pointer.x - (box.left + (EYES_CENTRE.x / viewWidth) * box.width);
      const dy = pointer.y - (box.top + EYES_CENTRE.y * unit);
      const distance = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, distance / 240);
      const x = (dx / distance) * REACH * pull;
      const y = (dy / distance) * REACH * 0.8 * pull;
      eyes.current?.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    }

    function onMove(event: PointerEvent) {
      pointer = { x: event.clientX, y: event.clientY };
      frame ||= requestAnimationFrame(look);
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [svg, eyes, viewWidth]);
}

/** The mark's shapes, in a 256 square; the robot in the ink colour and the moon in amber. */
function Shapes({ eyes }: { eyes: RefObject<SVGGElement | null> }) {
  return (
    <>
      <g className="logo-ink">
        <path d={ORBIT} fill="none" strokeWidth={RING_WEIGHT} strokeLinecap="round" />
        <path d={ANTENNA} fill="none" strokeWidth={ANTENNA_WEIGHT} strokeLinecap="round" />
        <circle cx={BALL.cx} cy={BALL.cy} r={BALL.r} stroke="none" />
        <g ref={eyes} className="logo-eyes">
          {EYES.map((eye) => (
            <rect key={eye.x} {...eye} rx={eye.width / 2} stroke="none" />
          ))}
        </g>
      </g>
      <circle className="logo-moon" cx={MOON.cx} cy={MOON.cy} r={MOON.r} />
    </>
  );
}

/** The symbol alone. */
export function Mark({ className = "logo-mark" }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  useEyesFollow(svg, eyes, 256);
  return (
    <svg ref={svg} className={className} viewBox="0 0 256 256" aria-hidden="true">
      <Shapes eyes={eyes} />
    </svg>
  );
}

/** The symbol and the constructed "madar" wordmark, as one drawing. */
export function Logo() {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  useEyesFollow(svg, eyes, LOCKUP_WIDTH);
  return (
    <svg
      ref={svg}
      className="logo"
      viewBox={`0 0 ${LOCKUP_WIDTH} 256`}
      role="img"
      aria-label="Madar"
    >
      <Shapes eyes={eyes} />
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
