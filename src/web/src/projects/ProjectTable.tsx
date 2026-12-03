import { ChevronRight } from "lucide-react";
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
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Status</th>
          <th scope="col">Owner</th>
          <th scope="col">Created</th>
          <th scope="col">Favorite</th>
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
                  <span className="row-kind">{project.kind}</span>
                </span>
                <ChevronRight className="row-chevron" aria-hidden="true" />
              </button>
            </td>
            <td>
              <StatusBadge project={project} />
            </td>
            <td data-label="Owner">{project.isMine ? "You" : (project.ownerName ?? "Unknown")}</td>
            <td data-label="Created">{day(project.createdAt)}</td>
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
