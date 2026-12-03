import type { ProjectKind } from "../projects/types";

/** An app is a star. An agent is a star with a companion in orbit. */
export function Star({ kind }: { kind: ProjectKind }) {
  return (
    <svg
      className={kind === "Agent" ? "star-shape star-agent" : "star-shape"}
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      {kind === "Agent" && (
        <g className="star-companion">
          <circle className="star-orbit" cx="24" cy="24" r="19" />
          <circle cx="24" cy="5" r="4" />
        </g>
      )}
      <path d="M24 12l3.51 3.51h4.98v4.98L36 24l-3.51 3.51v4.98h-4.98L24 36l-3.51-3.51h-4.98v-4.98L12 24l3.51-3.51v-4.98h4.98z" />
    </svg>
  );
}
