import { Avatar } from "../app/Avatar";
import { useText } from "../i18n";
import { ProjectAvatar } from "./ProjectAvatar";
import type { Project } from "./types";

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
};

/** Each project's row is this tall, so the links can be drawn without measuring the page. */
const ROW = 64;

type Group = { key: string; name: string; isMine: boolean; projects: Project[] };

/** Owners, the person first, then by name; each with their projects, newest first. */
function groupByOwner(projects: Project[], unknown: string): Group[] {
  const groups = new Map<string, Group>();
  for (const project of projects) {
    const key = project.isMine ? "\u0000me" : (project.ownerName ?? unknown);
    const group = groups.get(key) ?? {
      key,
      name: project.ownerName ?? unknown,
      isMine: project.isMine,
      projects: [],
    };
    group.projects.push(project);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) =>
    a.isMine === b.isMine ? a.name.localeCompare(b.name) : a.isMine ? -1 : 1,
  );
}

/**
 * Who builds what: each owner on the left, linked to their projects on the right. A solid link is
 * a live project, a dashed one a project in progress, so the status does not rest on colour.
 */
export function ProjectGraph({ projects, selectedId, onSelect }: Props) {
  const t = useText();
  const groups = groupByOwner(projects, t.common.unknown);

  return (
    <div className="graph">
      <p className="muted graph-legend">{t.workspace.graphLabel}</p>
      {groups.map((group) => {
        const height = group.projects.length * ROW;
        const middle = height / 2;
        return (
          <section
            key={group.key}
            className="graph-group"
            aria-label={group.isMine ? t.common.you : group.name}
          >
            <div className="graph-owner">
              <Avatar name={group.name} />
              <span className="graph-owner-name">
                {group.isMine ? t.common.you : group.name}
                <span className="muted">{group.projects.length}</span>
              </span>
            </div>
            <svg
              className="graph-links"
              viewBox={`0 0 100 ${height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {group.projects.map((project, index) => {
                const y = index * ROW + ROW / 2;
                return (
                  <path
                    key={project.id}
                    className={project.liveSince ? "graph-link graph-link-live" : "graph-link"}
                    d={`M0 ${middle}C50 ${middle} 50 ${y} 100 ${y}`}
                  />
                );
              })}
            </svg>
            <ul className="graph-projects">
              {group.projects.map((project) => (
                <li key={project.id}>
                  <button
                    type="button"
                    className="graph-node"
                    aria-pressed={project.id === selectedId}
                    onClick={() => onSelect(project.id)}
                  >
                    <ProjectAvatar project={project} />
                    <span className="graph-node-name">
                      {project.name}
                      <span className="muted">
                        {project.liveSince ? t.status.live : t.status.inProgress}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
