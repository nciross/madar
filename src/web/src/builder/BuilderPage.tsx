import { ArrowLeft, Code as CodeIcon, Eye, Globe, Info, ListTodo, Workflow } from "lucide-react";
import { Link } from "../app/navigation";
import { Skeleton } from "../ui/Skeleton";
import { Board } from "./Board";
import { Chat } from "./Chat";
import { Code } from "./Code";
import { Pipelines } from "./Pipelines";
import { Preview } from "./Preview";
import type { Builder, Live } from "./types";
import { useBuilder, useView } from "./useBuilder";

const tabs = [
  { path: "", title: "Preview", icon: Eye, view: Preview },
  { path: "/code", title: "Code", icon: CodeIcon, view: Code },
  { path: "/board", title: "Board", icon: ListTodo, view: Board },
  { path: "/pipelines", title: "Pipelines", icon: Workflow, view: Pipelines },
] as const;

type Props = { projectId: string; tab: string };

export default function BuilderPage({ projectId, tab }: Props) {
  const builder = useBuilder(projectId);
  const base = `/projects/${projectId}`;
  const current = tabs.find((candidate) => candidate.path === tab) ?? tabs[0];

  return (
    <main className="builder">
      <header className="builder-header">
        <Link to="/" className="icon-button" label="Back to the workspace">
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h1>{builder.data?.name ?? "Builder"}</h1>
        <nav className="tabs" aria-label="Project">
          {tabs.map((entry) => (
            <Link key={entry.title} to={`${base}${entry.path}`} current={entry === current}>
              <entry.icon aria-hidden="true" />
              <span>{entry.title}</span>
            </Link>
          ))}
        </nav>
        {builder.data && !builder.data.isLocal && <LiveLink builder={builder.data} />}
      </header>

      {builder.isPending && <Skeleton label="Loading the builder" />}
      {builder.isError && (
        <p className="error builder-problem" role="alert">
          {builder.error.message}
        </p>
      )}
      {builder.data && (
        <div className="builder-body">
          <Chat builder={builder.data} />
          <section className="builder-view" aria-label={current.title}>
            {builder.data.isLocal && (
              <p className="notice">
                <Info aria-hidden="true" />
                Development mode: this project is in a local folder, not in Azure DevOps.
              </p>
            )}
            <current.view builder={builder.data} />
          </section>
        </div>
      )}
    </main>
  );
}

/** Shown only when the last deployment succeeded and its address is known. */
function LiveLink({ builder }: { builder: Builder }) {
  const { data } = useView<Live>(builder.id, "live");
  return data?.live?.status === "succeeded" && data.live.url ? (
    <a className="button" href={data.live.url} target="_blank" rel="noreferrer">
      <Globe aria-hidden="true" />
      Open {data.live.version}
    </a>
  ) : null;
}
