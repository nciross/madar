import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, RotateCw, TriangleAlert, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { previewOrigin } from "../app/auth";
import { useText } from "../i18n";
import { AppSpot } from "../icons/MadarSpots";
import type { Bundle, SourceFile } from "../preview/bundle";
import { cachedBundle, keepBundle } from "../preview/cache";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import { Switch } from "../ui/Switch";
import type { Builder } from "./types";
import {
  useBuilderAction,
  usePreviewFrame,
  usePreviewServer,
  usePreviewSources,
  usePreviewVersion,
  useSavedScreens,
} from "./useBuilder";

type Built = { bundle?: Bundle; problem?: string };

/**
 * The app, running beside the chat. It follows the task the AI is writing, commit by commit, and
 * swaps each new version into the same frame, so the page and its temporary data stay in place.
 */
export function Preview({ builder }: { builder: Builder }) {
  const t = useText();
  const queryClient = useQueryClient();
  const version = usePreviewVersion(builder.id);
  const commit = version.data?.source === "task" ? version.data.commit : null;
  const sources = usePreviewSources<SourceFile[]>(builder.id, commit, version.isSuccess);
  const [built, setBuilt] = useState<Built>();
  const [problem, setProblem] = useState<string>();
  const [round, setRound] = useState(0);
  const [phone, setPhone] = useState(false);
  const page = usePreviewFrame(builder.id, round);
  const fix = useBuilderAction<{ text: string }>(builder.id, "messages");
  const frame = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  // Once the studio has bundled the sources itself, nothing older replaces that bundle.
  const live = useRef(false);

  // The whole app with sample data, when a sandbox pool exists and the preview has its own host to reach it.
  // Only for main: a task in progress may call what the running version doesn't have yet.
  const followsMain = version.data?.source === "main";
  const server = usePreviewServer(
    builder.id,
    Boolean(previewOrigin()) && version.data?.server != null && followsMain,
  );
  const whole = followsMain ? server.data : undefined;
  const serverReady = whole?.state === "Ready";
  const tellsServer = useRef(false);
  tellsServer.current = serverReady;
  useEffect(() => {
    if (ready.current) {
      frame.current?.contentWindow?.postMessage({ type: "madar:server", ready: serverReady }, "*");
    }
  }, [serverReady]);

  // Something at once: the last bundle kept on this device, then the version Madar saved.
  useEffect(() => {
    cachedBundle(builder.id).then((kept) => {
      if (kept && !live.current) {
        setBuilt((previous) => previous ?? { bundle: kept });
      }
    });
  }, [builder.id]);
  const saved = version.data?.saved?.state === "Ready" ? version.data.saved.commit : undefined;
  const savedScreens = useSavedScreens(builder.id, saved);
  useEffect(() => {
    const js = savedScreens.data;
    if (js && !live.current) {
      setBuilt({ bundle: { js, css: "" } });
    }
  }, [savedScreens.data]);

  // Back on main after a task: main has moved, so read it again.
  const following = `${version.data?.source}:${commit}`;
  useEffect(() => {
    if (version.data?.source === "main") {
      queryClient.invalidateQueries({ queryKey: ["builder", builder.id, "preview", "main"] });
    }
  }, [following]);

  const files = sources.data;
  useEffect(() => {
    if (!files?.length) {
      return;
    }
    let current = true;
    import("../preview/bundle").then(async ({ bundle, explain }) => {
      try {
        const next = await bundle(files);
        if (current) {
          live.current = true;
          setBuilt({ bundle: next });
          setProblem(undefined);
          keepBundle(builder.id, next);
        }
      } catch (error) {
        // The last working version stays on screen, with what went wrong above it.
        if (current) {
          setBuilt((previous) => ({ bundle: previous?.bundle, problem: explain(error) }));
        }
      }
    });
    return () => {
      current = false;
    };
  }, [files]);

  // A frame that is already running gets the new version in place; a new frame asks for it when ready.
  const bundle = built?.bundle;
  useEffect(() => {
    if (bundle && ready.current) {
      frame.current?.contentWindow?.postMessage({ type: "madar:render", ...bundle }, "*");
    }
  }, [bundle]);

  // The frame has no origin of its own, so it is recognized by its window and never trusted with more.
  useEffect(() => {
    function receive(event: MessageEvent<{ type?: string; message?: string }>) {
      if (event.source !== frame.current?.contentWindow) {
        return;
      }
      if (event.data.type === "madar:ready") {
        ready.current = true;
        frame.current?.contentWindow?.postMessage(
          { type: "madar:server", ready: tellsServer.current },
          "*",
        );
        if (bundle) {
          frame.current?.contentWindow?.postMessage({ type: "madar:render", ...bundle }, "*");
        }
      } else if (event.data.type === "madar:error") {
        setProblem(String(event.data.message).slice(0, 300));
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [bundle]);

  // A kept or saved version shows while the rest loads; only with nothing to show is there a wait.
  const shownEarly = Boolean(built?.bundle) && !page.isPending;
  if (!shownEarly && (version.isPending || sources.isPending || page.isPending)) {
    return <Skeleton label={t.preview.loading} shape="preview" />;
  }
  const failure = version.error ?? sources.error ?? page.error;
  if (failure && !shownEarly) {
    return (
      <p className="error" role="alert">
        {failure.message}
      </p>
    );
  }
  if (!shownEarly && !sources.data?.length) {
    return <Empty icon={AppSpot} text={t.preview.empty} />;
  }

  const shown =
    built?.problem ??
    problem ??
    (whole?.state === "Failed" ? (whole.error ?? undefined) : undefined);
  const fixRequest = `The preview shows this error. Fix it: ${shown}`;
  // The studio takes one request at a time: while it works, the fix waits for the end of the run.
  const busy = version.data?.running ?? false;
  return (
    <div className="preview">
      {shown && (
        <p className="error run-error" role="alert">
          <TriangleAlert aria-hidden="true" />
          {shown}
          {builder.isMine && (
            <button
              type="button"
              className="button-quiet"
              disabled={
                busy || fix.isPending || (fix.isSuccess && fix.variables.text === fixRequest)
              }
              title={busy ? t.preview.fixLater : undefined}
              onClick={() => fix.mutate({ text: fixRequest })}
            >
              <Wrench aria-hidden="true" />
              {t.preview.fix}
            </button>
          )}
          {builder.isMine && busy && <span className="muted">{t.preview.fixLater}</span>}
        </p>
      )}
      {built?.bundle && (
        <figure className={phone ? "preview-window preview-phone" : "preview-window"}>
          <figcaption className="preview-caption">
            <span>
              <strong>{builder.name}</strong>
              <span className="muted">
                {serverReady ? t.preview.wholeApp : t.preview.temporary}
              </span>
            </span>
            {commit ? (
              <span className="preview-progress" role="status">
                <LoaderCircle className="spin" aria-hidden="true" />
                {t.preview.writing}
              </span>
            ) : (
              (whole?.state === "Starting" || whole?.state === "Waiting") && (
                <span className="preview-progress" role="status">
                  <LoaderCircle className="spin" aria-hidden="true" />
                  {whole.state === "Starting"
                    ? t.preview.starting
                    : t.preview.waiting(whole.position)}
                </span>
              )
            )}
            <span className="preview-controls">
              <span className="preview-width">
                <Switch label={t.preview.phone} checked={phone} onChange={setPhone} />
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label={t.preview.restart}
                title={t.preview.restart}
                onClick={() => {
                  ready.current = false;
                  setProblem(undefined);
                  setRound((value) => value + 1);
                }}
              >
                <RotateCw aria-hidden="true" />
              </button>
            </span>
          </figcaption>
          <iframe
            key={round}
            ref={frame}
            className="preview-frame"
            title={t.preview.title(builder.name)}
            src={page.data}
            sandbox="allow-scripts allow-forms"
          />
        </figure>
      )}
    </div>
  );
}
