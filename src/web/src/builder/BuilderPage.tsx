import {
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Cloud,
  FolderGit2,
  GitBranch,
  Info,
  LoaderCircle,
} from "lucide-react";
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
import { type Builder, isWorking } from "./types";
import { useBuilder, useConversation } from "./useBuilder";

const tabs = [
  { path: "", key: "preview", icon: PreviewIcon, view: Preview },
  { path: "/code", key: "code", icon: CodeIcon, view: Code },
  { path: "/board", key: "board", icon: BoardIcon, view: Board },
  { path: "/pipelines", key: "pipelines", icon: PipelinesIcon, view: Pipelines },
] as const;

const CHAT = "madar:studio-chat";

type Props = { projectId: string; tab: string; isAdmin: boolean };

/**
 * The studio, laid out like Visual Studio Code on a wide screen: an activity bar of icons on the
 * far left, the conversation as the side panel (folded by its icon, remembered on this device),
 * the views as editor tabs, and a status bar in the accent colour along the bottom. On a phone,
 * the conversation and the view each take the whole screen.
 */
export default function BuilderPage({ projectId, tab, isAdmin }: Props) {
  const t = useText();
  const builder = useBuilder(projectId);
  const [pane, setPane] = useState<"chat" | "view">("chat");
  const [chatOpen, setChatOpen] = useState(() => localStorage.getItem(CHAT) !== "closed");
  const base = `/projects/${projectId}`;
  // Code, board and pipelines are for administrators; everyone else works from the chat and the preview.
  const shown = isAdmin ? tabs : tabs.slice(0, 1);
  const current = shown.find((candidate) => candidate.path === tab) ?? shown[0];

  function toggleChat() {
    localStorage.setItem(CHAT, chatOpen ? "closed" : "open");
    setChatOpen(!chatOpen);
  }

  return (
    <main className="builder" data-chat={chatOpen ? "open" : "closed"}>
      <header className="builder-header">
        <Link to="/" className="icon-button" label={t.nav.backToWorkspace}>
          <ArrowLeft className="flip-rtl" aria-hidden="true" />
        </Link>
        <h1 className="studio-title">
          <span className="studio-kind">{t.studio.kind}</span>
          {builder.data?.name ?? ""}
        </h1>
      </header>

      <nav className="activity" aria-label={t.studio.project}>
        <button
          type="button"
          className="activity-item"
          aria-pressed={chatOpen}
          aria-label={t.studio.toggleChat}
          title={t.studio.toggleChat}
          onClick={toggleChat}
        >
          <ChatIcon aria-hidden="true" />
        </button>
        <span className="activity-divider" />
        {shown.map((entry) => (
          <Link
            key={entry.key}
            to={`${base}${entry.path}`}
            current={entry === current}
            className="activity-item"
            label={t.studio.tabs[entry.key]}
            title={t.studio.tabs[entry.key]}
          >
            <entry.icon aria-hidden="true" />
          </Link>
        ))}
        <Link
          to="/"
          className="activity-item activity-home"
          label={t.nav.backToWorkspace}
          title={t.nav.backToWorkspace}
        >
          <ArrowLeft className="flip-rtl" aria-hidden="true" />
        </Link>
      </nav>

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
            <section className="editor" aria-label={t.studio.tabs[current.key]}>
              <div className="editor-tabs">
                {shown.map((entry) => (
                  <Link key={entry.key} to={`${base}${entry.path}`} current={entry === current}>
                    <entry.icon aria-hidden="true" />
                    <span>{t.studio.tabs[entry.key]}</span>
                  </Link>
                ))}
                {!builder.data.isLocal && (
                  <span className="editor-actions">
                    <Delivery builder={builder.data} />
                  </span>
                )}
              </div>
              <p className="editor-crumbs">
                <span>{t.studio.kind}</span>
                <ChevronRight className="flip-rtl" aria-hidden="true" />
                <span>{builder.data.name}</span>
                <ChevronRight className="flip-rtl" aria-hidden="true" />
                <strong>{t.studio.tabs[current.key]}</strong>
              </p>
              <div className="builder-view">
                {builder.data.isLocal && (
                  <p className="notice">
                    <Info aria-hidden="true" />
                    {t.studio.local}
                  </p>
                )}
                <current.view builder={builder.data} />
              </div>
            </section>
          </div>
          <StatusBar builder={builder.data} />
        </>
      )}
    </main>
  );
}

/** Where the project lives and what the studio is doing, along the bottom as in VS Code. */
function StatusBar({ builder }: { builder: Builder }) {
  const t = useText();
  const conversation = useConversation(builder.id);
  const run = conversation.data?.run;

  return (
    <section className="statusbar" aria-label={t.studio.status}>
      <span className="statusbar-item">
        {builder.isLocal ? <FolderGit2 aria-hidden="true" /> : <Cloud aria-hidden="true" />}
        {builder.isLocal ? t.studio.localShort : t.studio.azure}
      </span>
      <span className="statusbar-item">
        <GitBranch aria-hidden="true" />
        main
      </span>
      <span className="statusbar-item statusbar-run" role="status">
        {isWorking(run) ? (
          <>
            <LoaderCircle className="spin" aria-hidden="true" />
            {run?.step || t.studio.working}
          </>
        ) : run?.status === "Failed" ? (
          <>
            <CircleAlert aria-hidden="true" />
            {t.studio.failed}
          </>
        ) : (
          <>
            <CircleCheck aria-hidden="true" />
            {t.studio.ready}
          </>
        )}
      </span>
      {builder.repositoryUrl && (
        <a
          className="statusbar-item statusbar-end"
          href={builder.repositoryUrl}
          target="_blank"
          rel="noreferrer"
        >
          {t.studio.repository}
        </a>
      )}
    </section>
  );
}
