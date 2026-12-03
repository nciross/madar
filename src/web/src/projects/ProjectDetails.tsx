import { CircleCheck, Hammer, Wrench, X } from "lucide-react";
import { useState } from "react";
import { Link } from "../app/navigation";
import { day } from "../ui/format";
import { ProjectAvatar } from "./ProjectAvatar";
import { Sharing } from "./Sharing";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "./types";
import { useLive } from "./useProjects";

export function ProjectDetails({ project, onClose }: { project: Project; onClose: () => void }) {
  return (
    <>
      <header className="panel-header">
        <ProjectAvatar project={project} />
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
        <dd>{project.kind === "Agent" ? "Agent (its workflow editor is coming)" : "App"}</dd>
        <dt>Status</dt>
        <dd>
          <StatusBadge project={project} />
        </dd>
        <dt>Owner</dt>
        <dd>{project.isMine ? "You" : (project.ownerName ?? "Unknown")}</dd>
        <dt>Created</dt>
        <dd>{day(project.createdAt)}</dd>
        {project.liveSince && (
          <>
            <dt>Live since</dt>
            <dd>{day(project.liveSince)}</dd>
          </>
        )}
      </dl>
      {project.isMine && <StatusChange project={project} />}
      {project.isMine && <Sharing projectId={project.id} projectName={project.name} />}
    </>
  );
}

/** Marking live is a statement for colleagues, so it asks once and says what it does not do. */
function StatusChange({ project }: { project: Project }) {
  const live = useLive();
  const [asking, setAsking] = useState(false);
  const isLive = project.liveSince !== null;

  if (!asking) {
    return (
      <div className="status-change">
        <button type="button" className="button-quiet" onClick={() => setAsking(true)}>
          {isLive ? <Hammer aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
          {isLive ? "Move back to in progress" : "Mark as live"}
        </button>
        {live.isError && (
          <p className="error" role="alert">
            The status could not be saved. {live.error.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <fieldset className="confirm-box" aria-labelledby="status-question">
      <p id="status-question">
        {isLive
          ? `Move ${project.name} back to In progress?`
          : `Mark ${project.name} as live? It moves to Live for you and the people it is shared with.`}{" "}
        This changes its label only; deploying happens in the builder.
      </p>
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={live.isPending}
          onClick={() => live.mutate(project, { onSettled: () => setAsking(false) })}
        >
          {isLive ? "Move to in progress" : "Mark as live"}
        </button>
        <button type="button" className="button-quiet" onClick={() => setAsking(false)}>
          Cancel
        </button>
      </div>
    </fieldset>
  );
}
