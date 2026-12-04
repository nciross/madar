import { ChevronRight } from "lucide-react";
import { useText } from "../i18n";
import { day } from "../ui/format";
import { FavoriteButton } from "./FavoriteButton";
import { ProjectAvatar } from "./ProjectAvatar";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "./types";

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

export function ProjectTable({ projects, selectedId, bornId, onSelect }: Props) {
  const t = useText();
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">{t.table.name}</th>
          <th scope="col">{t.table.status}</th>
          <th scope="col">{t.table.owner}</th>
          <th scope="col">{t.table.created}</th>
          <th scope="col">{t.table.favorite}</th>
        </tr>
      </thead>
      <tbody>
        {projects.map((project) => (
          <tr key={project.id} className={rowClass(project.id, selectedId, bornId)}>
            <td>
              <button
                type="button"
                className="row-button"
                aria-pressed={project.id === selectedId}
                onClick={() => onSelect(project.id)}
              >
                <ProjectAvatar project={project} />
                <span className="row-name">
                  {project.name}
                  <span className="row-kind">
                    {project.kind === "Agent" ? t.common.agent : t.common.app}
                  </span>
                </span>
                <ChevronRight className="row-chevron flip-rtl" aria-hidden="true" />
              </button>
            </td>
            <td>
              <StatusBadge project={project} />
            </td>
            <td data-label={t.table.owner}>
              {project.isMine ? t.common.you : (project.ownerName ?? t.common.unknown)}
            </td>
            <td data-label={t.table.created}>{day(project.createdAt)}</td>
            <td className="favorite-cell">
              <FavoriteButton project={project} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function rowClass(id: string, selectedId: string | undefined, bornId: string | undefined) {
  return [id === selectedId && "row-selected", id === bornId && "row-born"]
    .filter(Boolean)
    .join(" ");
}
