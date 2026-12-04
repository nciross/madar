/**
 * What the home page offers, drawn: an app whose window assembles piece by piece, and an agent,
 * Madar's robot in a chat bubble. The robot is the logo's own, so the header's mark is not
 * repeated; the scene says "build an app or an agent" instead. Decoration only.
 */
export function BuildScene() {
  return (
    <svg className="build-scene" viewBox="0 0 268 112" aria-hidden="true">
      {/* The app: a window whose heading, text, picture and button arrive one after another. */}
      <g className="scene-app">
        <rect className="scene-window" x="8" y="10" width="140" height="94" rx="12" />
        <path className="scene-titlebar" d="M8 22a12 12 0 0 1 12-12h116a12 12 0 0 1 12 12v6H8Z" />
        <circle className="scene-dot" cx="21" cy="19" r="2.6" />
        <circle className="scene-dot" cx="30" cy="19" r="2.6" />
        <circle className="scene-dot" cx="39" cy="19" r="2.6" />
        <rect className="scene-piece scene-heading" x="22" y="40" width="58" height="9" rx="4.5" />
        <rect className="scene-piece scene-line" x="22" y="56" width="68" height="6" rx="3" />
        <rect className="scene-piece scene-line" x="22" y="67" width="52" height="6" rx="3" />
        <rect className="scene-piece scene-picture" x="100" y="40" width="34" height="33" rx="6" />
        <rect className="scene-piece scene-button" x="22" y="82" width="40" height="12" rx="6" />
      </g>

      {/* The agent: the robot speaking from a chat bubble. */}
      <g className="scene-agent">
        <path
          className="scene-bubble"
          d="M176 30h72a12 12 0 0 1 12 12v40a12 12 0 0 1-12 12h-50l-14 12v-12h-8a12 12 0 0 1-12-12V42a12 12 0 0 1 12-12Z"
        />
        <ellipse
          className="scene-ring"
          cx="212"
          cy="64"
          rx="24"
          ry="16"
          transform="rotate(-10 212 64)"
        />
        <path className="scene-antenna" d="M215 47.5V40" />
        <circle className="scene-head-dot" cx="215" cy="37.5" r="3.6" />
        <g className="scene-eyes">
          <rect x="202" y="58" width="6" height="10" rx="3" />
          <rect x="214" y="56" width="6" height="10" rx="3" />
        </g>
        <circle className="scene-sun" cx="236" cy="60" r="4.6" />
      </g>
    </svg>
  );
}
