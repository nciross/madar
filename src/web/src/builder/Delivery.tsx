import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Rocket } from "lucide-react";
import { useRef, useState } from "react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { type Messages, text, useText } from "../i18n";
import { toast } from "../ui/Toasts";
import type { Builder, Live, PipelineRun } from "./types";
import { useView } from "./useBuilder";

const POLL_MS = 15_000;

/** Where the app runs, and the one action that moves it forward. */
export function Delivery({ builder }: { builder: Builder }) {
  const t = useText();
  const [requested, setRequested] = useState<string>();
  const live = useQuery({
    queryKey: ["builder", builder.id, "live"],
    queryFn: () => request<Live>(`/api/projects/${builder.id}/builder/live`, getAccessToken),
    refetchInterval: requested ? POLL_MS : false,
  });
  const runs = useView<PipelineRun[]>(builder.id, "pipelines");
  const queryClient = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);
  const deploy = useMutation({
    mutationFn: (version: string) =>
      request(`/api/projects/${builder.id}/builder/deployments`, getAccessToken, {
        method: "POST",
        body: { version },
      }),
    onSuccess: (_, version) => {
      setRequested(version);
      toast(text().delivery.started(version));
      return queryClient.invalidateQueries({ queryKey: ["builder", builder.id] });
    },
    onError: (error) => toast(error.message, { tone: "error" }),
    onSettled: () => dialog.current?.close(),
  });

  const test = live.data?.live ?? null;
  const ready = runs.data?.find((run) => run.name === builder.slug && run.status === "succeeded");
  const deploying = requested !== undefined && test?.version !== requested;
  const newer = ready && ready.version !== test?.version && !deploying ? ready.version : undefined;

  return (
    <div className="delivery">
      <span className="delivery-place">
        <span className="delivery-label">{t.delivery.test}</span>
        {deploying ? (
          <span className="status">{t.delivery.deploying(requested)}</span>
        ) : test ? (
          <span className={test.status === "succeeded" ? "status status-live" : "status"}>
            {test.version} · {state(test.status, t)}
          </span>
        ) : (
          <span className="muted">{t.delivery.notDeployed}</span>
        )}
      </span>
      {test?.status === "succeeded" && test.url && !deploying && (
        <a className="button-quiet" href={test.url} target="_blank" rel="noreferrer">
          <ExternalLink aria-hidden="true" />
          {t.delivery.open}
        </a>
      )}
      {builder.isMine && newer && (
        <button type="button" className="button" onClick={() => dialog.current?.showModal()}>
          <Rocket aria-hidden="true" />
          {t.delivery.deploy(newer)}
        </button>
      )}

      <dialog ref={dialog} className="confirm" aria-labelledby="deploy-title">
        <h2 id="deploy-title">{t.delivery.ask(newer ?? "")}</h2>
        <p>
          {test ? t.delivery.replaces(test.version, newer ?? "") : t.delivery.first}{" "}
          {t.delivery.reach}
        </p>
        <div className="actions">
          <button
            type="button"
            className="button"
            disabled={deploy.isPending}
            onClick={() => newer && deploy.mutate(newer)}
          >
            <Rocket aria-hidden="true" />
            {deploy.isPending ? t.delivery.working : t.delivery.confirm}
          </button>
          <button type="button" className="button-quiet" onClick={() => dialog.current?.close()}>
            {t.common.cancel}
          </button>
        </div>
      </dialog>
    </div>
  );
}

function state(status: string, t: Messages) {
  if (status === "succeeded") {
    return t.delivery.running;
  }
  return status === "failed" ? t.delivery.failed : t.delivery.inProgress;
}
