import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX, ExternalLink, LoaderCircle, Rocket, Workflow } from "lucide-react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import type { Builder, PipelineRun } from "./types";
import { useView } from "./useBuilder";

type PullRequest = { id: number; url: string | null };

export function Pipelines({ builder }: { builder: Builder }) {
  const runs = useView<PipelineRun[]>(builder.id, "pipelines", !builder.isLocal);
  const queryClient = useQueryClient();
  const deploy = useMutation({
    mutationFn: (version: string) =>
      request<PullRequest>(`/api/projects/${builder.id}/builder/deployments`, getAccessToken, {
        method: "POST",
        body: { version },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["builder", builder.id] }),
  });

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
    <div className="stack">
      {deploy.isError && (
        <p className="error" role="alert">
          {deploy.error.message}
        </p>
      )}
      {deploy.data && (
        <p role="status">
          Deployment requested.{" "}
          {deploy.data.url && (
            <a href={deploy.data.url} target="_blank" rel="noreferrer">
              Follow pull request {deploy.data.id}
            </a>
          )}
        </p>
      )}
      <ol className="list">
        {runs.data.map((run) => (
          <li key={`${run.name}-${run.version}-${run.startedAt}`} className="pipeline-run">
            <RunIcon status={run.status} />
            <span className="person">
              <strong>
                {run.name} {run.version}
              </strong>
              <span className="muted">
                {run.status}, {new Date(run.startedAt).toLocaleString()}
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
            {builder.isMine && run.name === builder.slug && run.status === "succeeded" && (
              <button
                type="button"
                className="button"
                disabled={deploy.isPending}
                onClick={() => deploy.mutate(run.version)}
              >
                <Rocket aria-hidden="true" />
                Deploy to test
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function RunIcon({ status }: { status: string }) {
  if (status === "succeeded") {
    return <CircleCheck aria-hidden="true" />;
  }
  return status === "failed" || status === "canceled" ? (
    <CircleX aria-hidden="true" />
  ) : (
    <LoaderCircle aria-hidden="true" />
  );
}
