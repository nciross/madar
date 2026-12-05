import { useQuery } from "@tanstack/react-query";
import { getAccessToken } from "../app/auth";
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
 * A picture of the app as it last looked, fetched with the person's sign-in and shown from a blob:
 * address; the logo while it loads and whenever there is none.
 */
export function ProjectPicture({ project }: { project: Pick<Project, "id" | "picture" | "name"> }) {
  const picture = useQuery({
    queryKey: ["project-picture", project.id, project.picture],
    queryFn: async () => {
      const response = await fetch(`/api/projects/${project.id}/builder/picture`, {
        headers: { Authorization: `Bearer ${await getAccessToken()}` },
      });
      return response.ok ? URL.createObjectURL(await response.blob()) : null;
    },
    enabled: Boolean(project.picture),
    staleTime: Number.POSITIVE_INFINITY,
  });
  if (!picture.data) {
    return null;
  }
  return <img className="card-picture" src={picture.data} alt="" loading="lazy" />;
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
