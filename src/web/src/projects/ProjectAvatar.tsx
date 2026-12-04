import { AgentIcon } from "../icons/MadarIcons";
import { Emblem, emblemNames } from "../icons/ProjectEmblems";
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

/**
 * The project's logo: the emblem the AI chose from its description, on a tile in the person's
 * accent that follows the theme, like an app's icon. Without a known emblem, its initials in a
 * coloured circle, as in Outlook. An agent wears a small robot badge.
 */
export function ProjectAvatar({ project }: { project: Pick<Project, "name" | "kind" | "logo"> }) {
  const known = project.logo !== undefined && emblemNames.includes(project.logo);
  return (
    <span
      className={
        known ? "project-avatar project-logo" : `project-avatar persona-${colourOf(project.name)}`
      }
      aria-hidden="true"
    >
      {known ? <Emblem name={project.logo} /> : initialsOf(project.name)}
      {project.kind === "Agent" && (
        <span className="project-avatar-badge">
          <AgentIcon />
        </span>
      )}
    </span>
  );
}
