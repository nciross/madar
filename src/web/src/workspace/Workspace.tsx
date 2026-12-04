import { PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AccountMenu } from "../app/AccountMenu";
import { Link, navigate, usePath } from "../app/navigation";
import { useText } from "../i18n";
import { WorkspaceIcon } from "../icons/MadarIcons";
import { sectionSpots } from "../icons/MadarSpots";
import { CreateProject, type Draft } from "../projects/CreateProject";
import { ProjectDetails } from "../projects/ProjectDetails";
import type { Project } from "../projects/types";
import { useProjects, useRefreshProjects } from "../projects/useProjects";
import { applyCollapsed, storedCollapsed } from "../ui/Layout";
import { Skeleton } from "../ui/Skeleton";
import { useMedia } from "../ui/useMedia";
import { Dashboard } from "./Dashboard";
import { SectionPage } from "./SectionPage";
import { sections } from "./sections";

type Props = {
  userName: string | undefined;
  email: string | undefined;
  isAdmin: boolean;
  /** The person chose the sidebar layout and the screen is wide enough: their menu goes at its foot. */
  accountInSidebar: boolean;
  /** With the top layout on a wide screen: the header's place for the sections, on its one line. */
  barSlot: HTMLElement | null;
};

export function Workspace({ userName, email, isAdmin, accountInSidebar, barSlot }: Props) {
  const t = useText();
  const path = usePath();
  const projects = useProjects();
  const refresh = useRefreshProjects();
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [selectedId, setSelectedId] = useState<string>();
  const [bornId, setBornId] = useState<string>();
  const [collapsed, setCollapsed] = useState(storedCollapsed);
  // Only the sidebar folds; in the header or as a phone's tabs the menu keeps its words.
  const folded = collapsed && accountInSidebar;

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

  function fold() {
    applyCollapsed(!collapsed);
    setCollapsed(!collapsed);
  }

  const menu = (
    <nav className="side-nav" aria-label={t.nav.workspace} inert={panelOpen && drawer}>
      {accountInSidebar && (
        <button
          type="button"
          className="side-fold"
          aria-expanded={!collapsed}
          aria-label={collapsed ? t.nav.expand : t.nav.collapse}
          title={collapsed ? t.nav.expand : t.nav.collapse}
          onClick={fold}
        >
          {collapsed ? (
            <PanelLeftOpen className="flip-rtl" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="flip-rtl" aria-hidden="true" />
          )}
        </button>
      )}
      <Link to="/" current={!section} title={folded ? t.nav.workspace : undefined}>
        {!section && <span className="side-marker" />}
        <WorkspaceIcon aria-hidden="true" />
        <span className="side-label">{t.nav.workspace}</span>
      </Link>
      {sections.map((entry) => (
        <Link
          key={entry.path}
          to={entry.path}
          current={entry === section}
          title={folded ? t.sections[entry.key].title : undefined}
        >
          {entry === section && <span className="side-marker" />}
          <entry.icon aria-hidden="true" />
          <span className="side-label">{t.sections[entry.key].title}</span>
          {projects.data && <Count value={all.filter(entry.includes).length} />}
        </Link>
      ))}
      {accountInSidebar && (
        <AccountMenu name={userName} email={email} isAdmin={isAdmin} placement="side" />
      )}
    </nav>
  );

  return (
    <div className="workspace">
      {barSlot ? createPortal(menu, barSlot) : menu}

      <main className="workspace-main">
        {/* The home page opens with the idea box instead; section pages keep their title. */}
        {section && (
          <header className="page-header" inert={panelOpen && drawer}>
            <h1 className="section-title">
              <SectionSpot section={section.key} />
              {t.sections[section.key].title}
            </h1>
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

/** Flashes when the number changes, not when it first appears. */
function Count({ value }: { value: number }) {
  const [first] = useState(value);
  return (
    <span key={value} className={value === first ? "count" : "count count-changed"}>
      {value}
    </span>
  );
}

function SectionSpot({ section }: { section: keyof typeof sectionSpots }) {
  const Spot = sectionSpots[section];
  return <Spot size={44} />;
}
