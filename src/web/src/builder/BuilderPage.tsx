import {
  ArrowLeft,
  Code as CodeIcon,
  Eye,
  Info,
  ListTodo,
  MessageSquare,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { Link } from "../app/navigation";
import { Skeleton } from "../ui/Skeleton";
import { Board } from "./Board";
import { Chat } from "./Chat";
import { Code } from "./Code";
import { Delivery } from "./Delivery";
import { Pipelines } from "./Pipelines";
import { Preview } from "./Preview";
import { useBuilder } from "./useBuilder";

const tabs = [
  { path: "", title: "Preview", icon: Eye, view: Preview },
  { path: "/code", title: "Code", icon: CodeIcon, view: Code },
  { path: "/board", title: "Board", icon: ListTodo, view: Board },
  { path: "/pipelines", title: "Pipelines", icon: Workflow, view: Pipelines },
] as const;

type Props = { projectId: string; tab: string; isAdmin: boolean };

export default function BuilderPage({ projectId, tab, isAdmin }: Props) {
  const builder = useBuilder(projectId);
  const [pane, setPane] = useState<"chat" | "view">("chat");
  const base = `/projects/${projectId}`;
  // Code, board and pipelines are for administrators; everyone else works from the chat and the preview.
  const shown = isAdmin ? tabs : tabs.slice(0, 1);
  const current = shown.find((candidate) => candidate.path === tab) ?? shown[0];

  return (
    <main className="builder">
      <header className="builder-header">
        <Link to="/" className="icon-button" label="Back to the workspace">
          <ArrowLeft aria-hidden="true" />
        </Link>
        <h1 className="studio-title">
          <span className="studio-kind">Studio</span>
          {builder.data?.name ?? ""}
        </h1>
        {builder.data && !builder.data.isLocal && <Delivery builder={builder.data} />}
        {shown.length > 1 && (
          <nav className="tabs" aria-label="Project">
            {shown.map((entry) => (
              <Link key={entry.title} to={`${base}${entry.path}`} current={entry === current}>
                <entry.icon aria-hidden="true" />
                <span>{entry.title}</span>
              </Link>
            ))}
          </nav>
        )}
      </header>

      {builder.isPending && <Skeleton label="Loading the studio" />}
      {builder.isError && (
        <p className="error builder-problem" role="alert">
          {builder.error.message}
        </p>
      )}
      {builder.data && (
        <>
          <fieldset className="panes">
            <legend className="visually-hidden">Show</legend>
            <button type="button" aria-pressed={pane === "chat"} onClick={() => setPane("chat")}>
              <MessageSquare aria-hidden="true" />
              Chat
            </button>
            <button type="button" aria-pressed={pane === "view"} onClick={() => setPane("view")}>
              <current.icon aria-hidden="true" />
              {current.title}
            </button>
          </fieldset>
          <div className="builder-body" data-pane={pane}>
            <Chat builder={builder.data} onShowPreview={() => setPane("view")} />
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
        </>
      )}
    </main>
  );
}
