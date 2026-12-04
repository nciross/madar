import { useId } from "react";

/*
 * The home page's illustration, Madar's own: a tablet, tilted on the desk, shows the studio at
 * work (the conversation on the left, the app taking shape on the right), with colleagues in
 * polaroids, a plant, a stylus and a coffee. Flat, warm and friendly; no logo, which stays in the
 * header. Decoration only, hidden from assistive technology; still when motion is reduced.
 */

const INK = "#1d2740";

type Person = {
  skin: string;
  backdrop: string;
  clothes: string;
  hair: "hijab" | "short" | "bun";
  hairColour: string;
  glasses?: boolean;
};

/** One colleague's portrait in a polaroid, in a 92 by 108 frame. */
function Polaroid({ person, transform }: { person: Person; transform: string }) {
  const clip = useId();
  const { skin, backdrop, clothes, hair, hairColour, glasses } = person;
  return (
    <g transform={transform}>
      <rect x="3" y="4" width="92" height="108" rx="4" className="scene-shadow" />
      <rect width="92" height="108" rx="4" fill="#ffffff" />
      <defs>
        <clipPath id={clip}>
          <rect x="7" y="7" width="78" height="74" rx="2" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect x="7" y="7" width="78" height="74" fill={backdrop} />
        {hair === "hijab" && <path d="M17 84C17 44 28 24 46 24s29 20 29 60Z" fill={hairColour} />}
        <path d="M20 84c3-14 49-14 52 0Z" fill={clothes} />
        {hair === "bun" && <circle cx="46" cy="27" r="9" fill={hairColour} />}
        <ellipse cx="46" cy="51" rx="15" ry="17.5" fill={skin} />
        {hair === "short" && <path d="M30 48c-2-16 30-21 32-2-6-6-20-8-32 2Z" fill={hairColour} />}
        {hair === "bun" && <path d="M31 50c0-16 30-16 30 0-8-8-22-8-30 0Z" fill={hairColour} />}
        <circle cx="40.5" cy="50" r="1.9" fill={INK} />
        <circle cx="51.5" cy="50" r="1.9" fill={INK} />
        {glasses && (
          <g fill="none" stroke={INK} strokeWidth="1.8">
            <circle cx="40.5" cy="50" r="5" />
            <circle cx="51.5" cy="50" r="5" />
            <path d="M45.5 50h1" />
          </g>
        )}
        <path
          d="M41 58q5 4.5 10 0"
          fill="none"
          stroke={INK}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="36.5" cy="56" r="2.6" fill="#f08a6b" opacity="0.45" />
        <circle cx="55.5" cy="56" r="2.6" fill="#f08a6b" opacity="0.45" />
      </g>
    </g>
  );
}

export function BuildScene() {
  return (
    <svg className="build-scene" viewBox="0 0 520 300" aria-hidden="true">
      {/* Soft shapes behind everything. */}
      <circle className="scene-halo" cx="292" cy="150" r="142" />
      <path className="scene-blob-a" d="M0 300c6-70 96-104 152-66 40 27 40 66 34 66Z" />
      <path
        className="scene-blob-b"
        d="M18 58c4-30 44-40 62-18 15 18 2 44-26 46-24 2-38-10-36-28Z"
      />
      <circle className="scene-dot-amber" cx="470" cy="246" r="10" />

      {/* The tablet, tilted on the desk, showing the studio. */}
      <g transform="rotate(-7 300 150)">
        <rect x="150" y="48" width="320" height="212" rx="18" className="scene-shadow" />
        <rect x="142" y="38" width="320" height="212" rx="18" fill={INK} />
        <rect x="154" y="50" width="296" height="188" rx="8" fill="#ffffff" />
        <path d="M154 58a8 8 0 0 1 8-8h280a8 8 0 0 1 8 8v14H154Z" className="scene-bar" />
        <circle cx="166" cy="61" r="2.6" fill="#ffffff" opacity="0.7" />
        <circle cx="175" cy="61" r="2.6" fill="#ffffff" opacity="0.7" />
        <circle cx="184" cy="61" r="2.6" fill="#ffffff" opacity="0.7" />
        <circle cx="438" cy="61" r="5" fill="#ffffff" />

        {/* The conversation. */}
        <rect x="216" y="84" width="62" height="16" rx="8" className="scene-ink-fill" />
        <rect x="164" y="108" width="84" height="28" rx="8" fill="#eef1f6" />
        <rect x="172" y="116" width="56" height="5" rx="2.5" fill="#c9d1e1" />
        <rect x="172" y="125" width="40" height="5" rx="2.5" fill="#c9d1e1" />
        <rect x="200" y="144" width="78" height="16" rx="8" className="scene-ink-fill" />
        <rect x="164" y="168" width="70" height="22" rx="8" fill="#eef1f6" />
        <g className="scene-typing">
          <circle cx="180" cy="179" r="3" fill="#8a96ad" />
          <circle cx="190" cy="179" r="3" fill="#8a96ad" />
          <circle cx="200" cy="179" r="3" fill="#8a96ad" />
        </g>
        <path d="M290 80v150" stroke="#e3e8f0" strokeWidth="2" />

        {/* The app taking shape. */}
        <rect
          x="300"
          y="84"
          width="140"
          height="144"
          rx="8"
          fill="#f6f8fb"
          stroke="#e3e8f0"
          strokeWidth="2"
        />
        <rect x="312" y="96" width="70" height="9" rx="4.5" fill={INK} />
        <circle cx="426" cy="100" r="4" fill="#5ec75a" />
        <rect x="312" y="114" width="58" height="46" rx="6" fill="#dcecfd" />
        <path d="M312 160l18-20 12 12 8-8 20 16Z" className="scene-ink-fill" opacity="0.55" />
        <circle cx="358" cy="126" r="6" fill="#f2a93b" />
        {[118, 134, 150].map((y) => (
          <g key={y}>
            <rect
              x="380"
              y={y - 4}
              width="9"
              height="9"
              rx="2.5"
              fill="none"
              stroke="#c9d1e1"
              strokeWidth="2"
            />
            <rect x="394" y={y - 2} width="36" height="5" rx="2.5" fill="#c9d1e1" />
          </g>
        ))}
        <path
          d="M382 118l2.5 2.5 4-5"
          fill="none"
          stroke="#5ec75a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="312" y="172" width="118" height="5" rx="2.5" fill="#c9d1e1" />
        <rect x="312" y="182" width="86" height="5" rx="2.5" fill="#c9d1e1" />
        <rect x="312" y="200" width="54" height="16" rx="8" fill="#f2a93b" />
        <circle cx="404" cy="208" r="8" fill="#c98a5e" stroke="#f6f8fb" strokeWidth="2" />
        <circle cx="416" cy="208" r="8" fill="#8d5a3b" stroke="#f6f8fb" strokeWidth="2" />
        <circle cx="428" cy="208" r="8" fill="#f1c9a5" stroke="#f6f8fb" strokeWidth="2" />
      </g>

      {/* A plant leaning over the tablet's corner, swaying a little. */}
      <g className="scene-plant">
        <path
          d="M522 -4c-18 30-40 56-82 80M526 30c-14 34-36 62-70 90M510 -6c-30 20-50 30-90 36"
          fill="none"
          stroke="#167565"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {(
          [
            [470, 22, -35, "#26a68f"],
            [494, 40, 25, "#1b8a77"],
            [446, 46, -15, "#2fb79e"],
            [474, 66, 35, "#167565"],
            [428, 72, -40, "#26a68f"],
            [502, 88, 15, "#2fb79e"],
            [452, 96, -25, "#1b8a77"],
            [486, 112, 30, "#26a68f"],
            [418, 34, 20, "#167565"],
            [466, 126, -10, "#2fb79e"],
            [508, 58, 50, "#26a68f"],
            [440, 18, 10, "#1b8a77"],
          ] as const
        ).map(([x, y, angle, colour]) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx="18"
            ry="10.5"
            fill={colour}
            transform={`rotate(${angle} ${x} ${y})`}
          />
        ))}
      </g>

      {/* A stylus resting on the screen. */}
      <g transform="translate(92 70) rotate(36)">
        <rect width="132" height="10" rx="5" fill="#f4f6fb" stroke="#c9d1e1" strokeWidth="1.5" />
        <rect x="18" width="8" height="10" fill="#8a96ad" />
        <path d="M132 0.5l14 4.5-14 4.5Z" fill="#c9d1e1" />
      </g>

      {/* Colleagues in polaroids. */}
      <Polaroid
        transform="translate(36 176) rotate(-9)"
        person={{
          skin: "#c98a5e",
          backdrop: "#ffd59a",
          clothes: "#c95a44",
          hair: "hijab",
          hairColour: "#e8735a",
        }}
      />
      <Polaroid
        transform="translate(116 196) rotate(7)"
        person={{
          skin: "#8d5a3b",
          backdrop: "#9ee0d6",
          clothes: "#0f6cbd",
          hair: "short",
          hairColour: "#1f1a17",
          glasses: true,
        }}
      />

      {/* A coffee, still warm. */}
      <g transform="translate(470 196)">
        <path
          className="scene-steam"
          d="M10 -6c-6-8 6-12 0-20M22 -6c-6-8 6-12 0-20"
          fill="none"
          stroke="#c9d1e1"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <rect x="0" y="0" width="34" height="38" rx="6" fill="#f2a93b" />
        <path d="M34 10h4a8 8 0 0 1 0 16h-4" fill="none" stroke="#f2a93b" strokeWidth="5" />
        <rect x="-4" y="36" width="42" height="6" rx="3" fill="#e3e8f0" />
      </g>
    </svg>
  );
}
