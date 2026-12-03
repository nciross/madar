import { Wrench, X } from "lucide-react";
import { Link } from "../app/navigation";
import { Switch } from "../ui/Switch";
import { KindIcon } from "./KindIcon";
import { Sharing } from "./Sharing";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "./types";
import { useLive } from "./useProjects";

export function ProjectDetails({ project, onClose }: { project: Project; onClose: () => void }) {
  const live = useLive();

  return (
    <>
      <header className="panel-header">
        <KindIcon kind={project.kind} />
        <h2>{project.name}</h2>
        <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </header>
      {project.kind === "App" && (
        <Link to={`/projects/${project.id}`} className="button">
          <Wrench aria-hidden="true" />
          Open the builder
        </Link>
      )}
      <p className="description">{project.description}</p>
      <dl className="facts">
        <dt>Type</dt>
        <dd>{project.kind}</dd>
        <dt>Status</dt>
        <dd>
          <StatusBadge project={project} />
        </dd>
        <dt>Owner</dt>
        <dd>{project.isMine ? "You" : (project.ownerName ?? "Unknown")}</dd>
        <dt>Created</dt>
        <dd>{new Date(project.createdAt).toLocaleDateString()}</dd>
        {project.liveSince && (
          <>
            <dt>Live since</dt>
            <dd>{new Date(project.liveSince).toLocaleDateString()}</dd>
          </>
        )}
      </dl>
      {project.isMine && (
        <Switch
          label="Project status"
          off="In progress"
          on="Live"
          checked={project.liveSince !== null}
          onChange={() => live.mutate(project)}
        />
      )}
      {live.isError && (
        <p className="error" role="alert">
          The status could not be saved. {live.error.message}
        </p>
      )}
      {project.isMine && <Sharing projectId={project.id} />}
    </>
  );
}
