import { CircleCheck, CircleX, ExternalLink, LoaderCircle, Workflow } from "lucide-react";
import { Empty } from "../ui/Empty";
import { runState, when } from "../ui/format";
import { Skeleton } from "../ui/Skeleton";
import type { Builder, PipelineRun } from "./types";
import { useView } from "./useBuilder";

/** Every pipeline run, for administrators. Deploying happens from the builder's header. */
export function Pipelines({ builder }: { builder: Builder }) {
  const runs = useView<PipelineRun[]>(builder.id, "pipelines", !builder.isLocal);

  if (builder.isLocal) {
    return (
      <Empty
        icon={Workflow}
        text="Pipelines and deployment need Azure DevOps. This project is in a local folder, so nothing runs or deploys."
      />
    );
  }
  if (runs.isPending) {
    return <Skeleton label="Loading the pipelines" />;
  }
  if (runs.isError) {
    return (
      <p className="error" role="alert">
        {runs.error.message}
      </p>
    );
  }
  if (runs.data.length === 0) {
    return <Empty icon={Workflow} text="No pipeline has run yet." />;
  }

  return (
    <ol className="list">
      {runs.data.map((run) => (
        <li key={`${run.name}-${run.version}-${run.startedAt}`} className="pipeline-run">
          <RunIcon status={run.status} />
          <span className="person">
            <strong>
              {run.name === builder.slug ? "Build" : "Deployment"} {run.version}
            </strong>
            <span className="muted">
              {runState(run.status)}, <time dateTime={run.startedAt}>{when(run.startedAt)}</time> ·{" "}
              {run.name}
            </span>
          </span>
          {run.url && (
            <a
              className="icon-button"
              href={run.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${run.name} ${run.version} in Azure DevOps`}
            >
              <ExternalLink aria-hidden="true" />
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}

function RunIcon({ status }: { status: string }) {
  if (status === "succeeded") {
    return <CircleCheck className="run-ok" aria-hidden="true" />;
  }
  return status === "failed" || status === "canceled" ? (
    <CircleX className="run-failed" aria-hidden="true" />
  ) : (
    <LoaderCircle aria-hidden="true" />
  );
}
