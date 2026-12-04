/**
 * What the home page is for, drawn: an idea, a lit bulb, becomes an app (a window that assembles
 * piece by piece) or an agent (a chat bubble with a small workflow running beneath it). The logo
 * stays in the header; this is an illustration, not the mark. Decoration only.
 */
export function BuildScene() {
  return (
    <svg className="build-scene" viewBox="0 0 330 124" aria-hidden="true">
      {/* The idea. */}
      <g className="scene-idea">
        <circle className="scene-glow" cx="36" cy="54" r="30" />
        <path
          className="scene-bulb"
          d="M36 28a20 20 0 0 0-12 36c2 1.6 3 3.6 3 6v3h18v-3c0-2.4 1-4.4 3-6a20 20 0 0 0-12-36Z"
        />
        <path className="scene-filament" d="M30 56l3-6 3 6 3-6 3 6" />
        <path className="scene-base" d="M29 80h14M31 87h10" />
      </g>

      {/* From the idea to what it becomes. */}
      <path className="scene-path" d="M66 54c14 0 18-14 34-14" />
      <path className="scene-path" d="M66 54c14 0 18 18 34 18" />

      {/* The app: a window whose heading, text, picture and button arrive one after another. */}
      <g className="scene-app">
        <rect className="scene-window" x="104" y="12" width="132" height="96" rx="12" />
        <path
          className="scene-titlebar"
          d="M104 24a12 12 0 0 1 12-12h108a12 12 0 0 1 12 12v6H104Z"
        />
        <circle className="scene-dot" cx="117" cy="21" r="2.6" />
        <circle className="scene-dot" cx="126" cy="21" r="2.6" />
        <circle className="scene-dot" cx="135" cy="21" r="2.6" />
        <rect className="scene-piece scene-heading" x="118" y="42" width="56" height="9" rx="4.5" />
        <rect className="scene-piece scene-line" x="118" y="58" width="64" height="6" rx="3" />
        <rect className="scene-piece scene-line" x="118" y="69" width="48" height="6" rx="3" />
        <rect className="scene-piece scene-picture" x="190" y="42" width="32" height="33" rx="6" />
        <rect className="scene-piece scene-button" x="118" y="86" width="40" height="12" rx="6" />
      </g>

      {/* The agent: a conversation, and the workflow it runs. */}
      <g className="scene-agent">
        <path
          className="scene-bubble"
          d="M258 18h58a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10h-36l-12 10V72h-10a10 10 0 0 1-10-10V28a10 10 0 0 1 10-10Z"
        />
        <circle className="scene-typing" cx="272" cy="45" r="4.2" />
        <circle className="scene-typing" cx="287" cy="45" r="4.2" />
        <circle className="scene-typing" cx="302" cy="45" r="4.2" />
        <path className="scene-flow" d="M262 104h22M296 104h22" />
        <circle className="scene-node" cx="256" cy="104" r="6" />
        <circle className="scene-node scene-node-active" cx="290" cy="104" r="6" />
        <circle className="scene-node" cx="324" cy="104" r="6" />
      </g>
    </svg>
  );
}
