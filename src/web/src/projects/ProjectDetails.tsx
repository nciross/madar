import { CircleCheck, Hammer, Wrench, X } from "lucide-react";
import { useState } from "react";
import { Link } from "../app/navigation";
import { useText } from "../i18n";
import { day } from "../ui/format";
import { ProjectAvatar } from "./ProjectAvatar";
import { Sharing } from "./Sharing";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "./types";
import { useLive } from "./useProjects";

export function ProjectDetails({ project, onClose }: { project: Project; onClose: () => void }) {
  const t = useText();
  return (
    <>
      <header className="panel-header">
        <ProjectAvatar project={project} />
        <h2>{project.name}</h2>
        <button type="button" className="icon-button" aria-label={t.common.close} onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </header>
      {project.kind === "App" && (
        <Link to={`/projects/${project.id}`} className="button">
          <Wrench aria-hidden="true" />
          {t.details.openStudio}
        </Link>
      )}
      <p className="description" dir="auto">
        {project.description}
      </p>
      <dl className="facts">
        <dt>{t.details.type}</dt>
        <dd>{project.kind === "Agent" ? t.details.agentType : t.common.app}</dd>
        <dt>{t.details.status}</dt>
        <dd>
          <StatusBadge project={project} />
        </dd>
        <dt>{t.details.owner}</dt>
        <dd>{project.isMine ? t.common.you : (project.ownerName ?? t.common.unknown)}</dd>
        <dt>{t.details.created}</dt>
        <dd>{day(project.createdAt)}</dd>
        {project.liveSince && (
          <>
            <dt>{t.details.liveSince}</dt>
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
  const t = useText();
  const live = useLive();
  const [asking, setAsking] = useState(false);
  const isLive = project.liveSince !== null;

  if (!asking) {
    return (
      <div className="status-change">
        <button type="button" className="button-quiet" onClick={() => setAsking(true)}>
          {isLive ? <Hammer aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
          {isLive ? t.details.moveBack : t.details.markLive}
        </button>
        {live.isError && (
          <p className="error" role="alert">
            {t.details.statusFailed(live.error.message)}
          </p>
        )}
      </div>
    );
  }

  return (
    <fieldset className="confirm-box" aria-labelledby="status-question">
      <p id="status-question">
        {isLive ? t.details.askBack(project.name) : t.details.askLive(project.name)}{" "}
        {t.details.labelOnly}
      </p>
      <div className="actions">
        <button
          type="button"
          className="button"
          disabled={live.isPending}
          onClick={() => live.mutate(project, { onSettled: () => setAsking(false) })}
        >
          {isLive ? t.details.moveToProgress : t.details.markLive}
        </button>
        <button type="button" className="button-quiet" onClick={() => setAsking(false)}>
          {t.common.cancel}
        </button>
      </div>
    </fieldset>
  );
}
