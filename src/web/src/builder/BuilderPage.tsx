import { ArrowLeft, Info } from "lucide-react";
import { useState } from "react";
import { Link } from "../app/navigation";
import { useText } from "../i18n";
import { BoardIcon, ChatIcon, CodeIcon, PipelinesIcon, PreviewIcon } from "../icons/MadarIcons";
import { Skeleton } from "../ui/Skeleton";
import { Board } from "./Board";
import { Chat } from "./Chat";
import { Code } from "./Code";
import { Delivery } from "./Delivery";
import { Pipelines } from "./Pipelines";
import { Preview } from "./Preview";
import { useBuilder } from "./useBuilder";

const tabs = [
  { path: "", key: "preview", icon: PreviewIcon, view: Preview },
  { path: "/code", key: "code", icon: CodeIcon, view: Code },
  { path: "/board", key: "board", icon: BoardIcon, view: Board },
  { path: "/pipelines", key: "pipelines", icon: PipelinesIcon, view: Pipelines },
] as const;

type Props = { projectId: string; tab: string; isAdmin: boolean };

export default function BuilderPage({ projectId, tab, isAdmin }: Props) {
  const t = useText();
  const builder = useBuilder(projectId);
  const [pane, setPane] = useState<"chat" | "view">("chat");
  const base = `/projects/${projectId}`;
  // Code, board and pipelines are for administrators; everyone else works from the chat and the preview.
  const shown = isAdmin ? tabs : tabs.slice(0, 1);
  const current = shown.find((candidate) => candidate.path === tab) ?? shown[0];

  return (
    <main className="builder">
      <header className="builder-header">
        <Link to="/" className="icon-button" label={t.nav.backToWorkspace}>
          <ArrowLeft className="flip-rtl" aria-hidden="true" />
        </Link>
        <h1 className="studio-title">
          <span className="studio-kind">{t.studio.kind}</span>
          {builder.data?.name ?? ""}
        </h1>
        {builder.data && !builder.data.isLocal && <Delivery builder={builder.data} />}
        {shown.length > 1 && (
          <nav className="tabs" aria-label={t.studio.project}>
            {shown.map((entry) => (
              <Link key={entry.key} to={`${base}${entry.path}`} current={entry === current}>
                <entry.icon aria-hidden="true" />
                <span>{t.studio.tabs[entry.key]}</span>
              </Link>
            ))}
          </nav>
        )}
      </header>

      {builder.isPending && <Skeleton label={t.studio.loading} shape="studio" />}
      {builder.isError && (
        <p className="error builder-problem" role="alert">
          {builder.error.message}
        </p>
      )}
      {builder.data && (
        <>
          <fieldset className="panes">
            <legend className="visually-hidden">{t.studio.show}</legend>
            <button type="button" aria-pressed={pane === "chat"} onClick={() => setPane("chat")}>
              <ChatIcon aria-hidden="true" />
              {t.studio.chat}
            </button>
            <button type="button" aria-pressed={pane === "view"} onClick={() => setPane("view")}>
              <current.icon aria-hidden="true" />
              {t.studio.tabs[current.key]}
            </button>
          </fieldset>
          <div className="builder-body" data-pane={pane}>
            <Chat builder={builder.data} onShowPreview={() => setPane("view")} />
            <section className="builder-view" aria-label={t.studio.tabs[current.key]}>
              {builder.data.isLocal && (
                <p className="notice">
                  <Info aria-hidden="true" />
                  {t.studio.local}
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
