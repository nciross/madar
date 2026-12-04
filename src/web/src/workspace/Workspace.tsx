import { Plus } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, navigate, usePath } from "../app/navigation";
import { useText } from "../i18n";
import { WorkspaceIcon } from "../icons/MadarIcons";
import { CreateProject, type Draft } from "../projects/CreateProject";
import { ProjectDetails } from "../projects/ProjectDetails";
import type { Project } from "../projects/types";
import { useProjects, useRefreshProjects } from "../projects/useProjects";
import { Skeleton } from "../ui/Skeleton";
import { Dashboard } from "./Dashboard";
import { SectionPage } from "./SectionPage";
import { sections } from "./sections";

export function Workspace({ userName }: { userName: string | undefined }) {
  const t = useText();
  const path = usePath();
  const projects = useProjects();
  const refresh = useRefreshProjects();
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [selectedId, setSelectedId] = useState<string>();
  const [bornId, setBornId] = useState<string>();

  const all = projects.data ?? [];
  const firstName = userName?.split(/\s+/)[0];
  // Below this width the panel is a drawer over the lists, so the lists step aside.
  const drawer = useMedia("(max-width: 79.99rem)");
  const section = sections.find((candidate) => candidate.path === path);
  const selected = all.find((project) => project.id === selectedId);
  const panelOpen = creating || selected !== undefined;

  // Focus follows the panel in, and returns to what opened it.
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    if (!panelOpen) {
      return;
    }
    opener.current = document.activeElement;
    return () => {
      if (opener.current instanceof HTMLElement) {
        opener.current.focus({ preventScroll: true });
      }
    };
  }, [panelOpen]);

  useEffect(() => {
    if (creating || selectedId) {
      panel.current?.focus({ preventScroll: true });
    }
  }, [creating, selectedId]);

  function select(id: string) {
    setCreating(false);
    setSelectedId(id);
  }

  function close() {
    setCreating(false);
    setDraft(undefined);
    setSelectedId(undefined);
  }

  function start(idea?: Draft) {
    setSelectedId(undefined);
    setDraft(idea);
    setCreating(true);
  }

  // A panel left open would cover the section just chosen on a small screen.
  useEffect(close, [path]);

  async function created(project: Project) {
    await refresh();
    if (project.kind === "App") {
      navigate(`/projects/${project.id}`);
      return;
    }
    setBornId(project.id);
    select(project.id);
  }

  return (
    <div className="workspace">
      <nav className="side-nav" aria-label={t.nav.workspace} inert={panelOpen && drawer}>
        <Link to="/" current={!section}>
          {!section && <span className="side-marker" />}
          <WorkspaceIcon aria-hidden="true" />
          <span>{t.nav.workspace}</span>
        </Link>
        {sections.map((entry) => (
          <Link key={entry.path} to={entry.path} current={entry === section}>
            {entry === section && <span className="side-marker" />}
            <entry.icon aria-hidden="true" />
            <span>{t.sections[entry.key].title}</span>
            {projects.data && <Count value={all.filter(entry.includes).length} />}
          </Link>
        ))}
      </nav>

      <main className="workspace-main">
        {/* The home page opens with the idea box instead; section pages keep their title. */}
        {section && (
          <header className="page-header" inert={panelOpen && drawer}>
            <h1>{t.sections[section.key].title}</h1>
            <button type="button" className="button" onClick={() => start()}>
              <Plus aria-hidden="true" />
              {t.workspace.newProject}
            </button>
          </header>
        )}

        <div className={panelOpen ? "split split-open" : "split"}>
          <div className="content" inert={panelOpen && drawer}>
            {projects.isPending && <Skeleton label={t.workspace.loading} />}
            {projects.isError && (
              <p className="error" role="alert">
                {t.workspace.loadFailed(projects.error.message)}
              </p>
            )}
            {projects.data &&
              (section ? (
                <SectionPage
                  key={section.path}
                  section={section}
                  projects={all.filter(section.includes)}
                  selectedId={selectedId}
                  bornId={bornId}
                  onSelect={select}
                />
              ) : (
                <Dashboard
                  firstName={firstName}
                  onStart={start}
                  projects={all}
                  selectedId={selectedId}
                  bornId={bornId}
                  onSelect={select}
                />
              ))}
          </div>

          {panelOpen && drawer && (
            // Escape closes the panel from the keyboard; the backdrop is for a pointer.
            <button
              type="button"
              className="scrim"
              tabIndex={-1}
              aria-label={t.workspace.closePanel}
              onClick={close}
            />
          )}
          {panelOpen && (
            <aside
              ref={panel}
              className="panel"
              tabIndex={-1}
              aria-label={t.workspace.panel}
              onKeyDown={(event) => event.key === "Escape" && close()}
            >
              {creating ? (
                <CreateProject
                  key={draft?.description ?? "blank"}
                  draft={draft}
                  onCreated={created}
                  onCancel={close}
                />
              ) : (
                selected && <ProjectDetails key={selected.id} project={selected} onClose={close} />
              )}
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}

/** Whether a media query matches, following changes. */
function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Flashes when the number changes, not when it first appears. */
function Count({ value }: { value: number }) {
  const [first] = useState(value);
  return (
    <span key={value} className={value === first ? "count" : "count count-changed"}>
      {value}
    </span>
  );
}
