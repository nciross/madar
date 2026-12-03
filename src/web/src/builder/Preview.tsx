import { Eye, Monitor, RotateCw, Smartphone, TriangleAlert, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Bundle, SourceFile } from "../preview/bundle";
import { Empty } from "../ui/Empty";
import { Skeleton } from "../ui/Skeleton";
import { Switch } from "../ui/Switch";
import type { Builder } from "./types";
import { useBuilderAction, useView } from "./useBuilder";

type Built = { bundle?: Bundle; problem?: string };

export function Preview({ builder }: { builder: Builder }) {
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
      let result: Built;
      try {
        result = { bundle: await bundle(files) };
      } catch (error) {
        result = { problem: explain(error) };
      }
      if (current) {
        setBuilt(result);
        setProblem(undefined);
        setRound((value) => value + 1);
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
    return <Skeleton label="Loading the preview" />;
  }
  if (sources.isError) {
    return (
      <p className="error" role="alert">
        {sources.error.message}
      </p>
    );
  }
  if (sources.data.length === 0) {
    return <Empty icon={Eye} text="The preview appears after your first message." />;
  }

  const shown = built?.problem ?? problem;
  const fixRequest = `The preview shows this error. Fix it: ${shown}`;
  return (
    <div className="preview">
      <div className="toolbar">
        <Switch label="Phone width" checked={phone} onChange={setPhone} />
        {phone ? <Smartphone aria-hidden="true" /> : <Monitor aria-hidden="true" />}
        <button
          type="button"
          className="icon-button"
          aria-label="Restart the preview"
          title="Restart the preview"
          onClick={() => {
            setProblem(undefined);
            setRound((value) => value + 1);
          }}
        >
          <RotateCw aria-hidden="true" />
        </button>
        <p className="muted preview-note">Temporary data. Signed in as a preview user.</p>
      </div>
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
              Ask the builder to fix it
            </button>
          )}
        </p>
      )}
      {built?.bundle && (
        <iframe
          key={round}
          ref={frame}
          className={phone ? "preview-frame preview-phone" : "preview-frame"}
          title={`Preview of ${builder.name}`}
          src="/preview/index.html"
          sandbox="allow-scripts allow-forms"
        />
      )}
    </div>
  );
}
