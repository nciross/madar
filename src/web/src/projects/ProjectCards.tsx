import { useText } from "../i18n";
import { FavoriteButton } from "./FavoriteButton";
import { ProjectAvatar, ProjectPicture } from "./ProjectAvatar";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "./types";

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

/** Projects as cards, logo first: the whole card opens the project; the bookmark stays its own. */
export function ProjectCards({ projects, selectedId, bornId, onSelect }: Props) {
  const t = useText();
  return (
    <ul className="cards">
      {projects.map((project) => (
        <li
          key={project.id}
          className={[
            "card",
            project.id === selectedId && "card-selected",
            project.id === bornId && "card-born",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <button
            type="button"
            className="card-open"
            aria-pressed={project.id === selectedId}
            onClick={() => onSelect(project.id)}
          >
            <ProjectAvatar project={project} />
            <span className="card-title">
              {project.name}
              <span className="row-kind">
                {project.kind === "Agent" ? t.common.agent : t.common.app}
              </span>
            </span>
          </button>
          <ProjectPicture project={project} />
          <p className="card-text muted">{project.description}</p>
          <div className="card-foot">
            <StatusBadge project={project} />
            <span className="card-owner muted">
              {project.isMine ? t.common.you : (project.ownerName ?? t.common.unknown)}
            </span>
            <FavoriteButton project={project} />
          </div>
        </li>
      ))}
    </ul>
  );
}
