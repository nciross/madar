import { RotateCw, TriangleAlert, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useText } from "../i18n";
import { AppSpot } from "../icons/MadarSpots";
import type { Bundle, SourceFile } from "../preview/bundle";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import { Switch } from "../ui/Switch";
import type { Builder } from "./types";
import { useBuilderAction, useView } from "./useBuilder";

type Built = { bundle?: Bundle; problem?: string };

export function Preview({ builder }: { builder: Builder }) {
  const t = useText();
  const sources = useView<SourceFile[]>(builder.id, "preview");
  const [built, setBuilt] = useState<Built>();
  const [problem, setProblem] = useState<string>();
  const [round, setRound] = useState(0);
  const [phone, setPhone] = useState(false);
  const fix = useBuilderAction<{ text: string }>(builder.id, "messages");
  const frame = useRef<HTMLIFrameElement>(null);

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
          setBuilt({ bundle: next });
          setProblem(undefined);
          setRound((value) => value + 1);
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

  // The frame has no origin of its own, so it is recognized by its window and never trusted with more.
  const bundle = built?.bundle;
  useEffect(() => {
    function receive(event: MessageEvent<{ type?: string; message?: string }>) {
      if (event.source !== frame.current?.contentWindow) {
        return;
      }
      if (event.data.type === "madar:ready" && bundle) {
        frame.current?.contentWindow?.postMessage({ type: "madar:render", ...bundle }, "*");
      } else if (event.data.type === "madar:error") {
        setProblem(String(event.data.message).slice(0, 300));
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [bundle]);

  if (sources.isPending) {
    return <Skeleton label={t.preview.loading} shape="preview" />;
  }
  if (sources.isError) {
    return (
      <p className="error" role="alert">
        {sources.error.message}
      </p>
    );
  }
  if (sources.data.length === 0) {
    return <Empty icon={AppSpot} text={t.preview.empty} />;
  }

  const shown = built?.problem ?? problem;
  const fixRequest = `The preview shows this error. Fix it: ${shown}`;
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
              disabled={fix.isPending || (fix.isSuccess && fix.variables.text === fixRequest)}
              onClick={() => fix.mutate({ text: fixRequest })}
            >
              <Wrench aria-hidden="true" />
              {t.preview.fix}
            </button>
          )}
        </p>
      )}
      {built?.bundle && (
        <figure className={phone ? "preview-window preview-phone" : "preview-window"}>
          <figcaption className="preview-caption">
            <span>
              <strong>{builder.name}</strong>
              <span className="muted">{t.preview.temporary}</span>
            </span>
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
            src="/preview/index.html"
            sandbox="allow-scripts allow-forms"
          />
        </figure>
      )}
    </div>
  );
}
