import { AgentIcon } from "../icons/MadarIcons";
import type { Project } from "./types";

const PALETTE = 8;

/** The same project always gets the same colour. */
function colourOf(name: string) {
  let hash = 0;
  for (const letter of name) {
    hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 9973;
  }
  return (hash % PALETTE) + 1;
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/** A round initials avatar, as in Outlook's message list; an agent wears a small robot badge. */
export function ProjectAvatar({ project }: { project: Pick<Project, "name" | "kind"> }) {
  return (
    <span className={`project-avatar persona-${colourOf(project.name)}`} aria-hidden="true">
      {initialsOf(project.name)}
      {project.kind === "Agent" && (
        <span className="project-avatar-badge">
          <AgentIcon />
        </span>
      )}
    </span>
  );
}
