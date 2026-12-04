import { LayoutGrid, List, Network, Search } from "lucide-react";
import { useState } from "react";
import { useText } from "../i18n";
import { SearchSpot, sectionSpots } from "../icons/MadarSpots";
import { ProjectCards } from "../projects/ProjectCards";
import { ProjectGraph } from "../projects/ProjectGraph";
import { ProjectTable } from "../projects/ProjectTable";
import type { Project } from "../projects/types";
import { Empty } from "../ui/Empty";
import { Segmented } from "../ui/Segmented";
import type { Section } from "./sections";

const views = ["list", "cards", "graph"] as const;
type View = (typeof views)[number];
const VIEW = "madar:view";

const storedView = (): View => views.find((view) => view === localStorage.getItem(VIEW)) ?? "list";

type Props = {
  section: Section;
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

export function SectionPage({ section, projects, selectedId, bornId, onSelect }: Props) {
  const t = useText();
  const words = t.sections[section.key];
  const [search, setSearch] = useState("");
  // The chosen view is remembered on this device, for every section.
  const [view, setViewState] = useState<View>(storedView);
  const setView = (next: View) => {
    localStorage.setItem(VIEW, next);
    setViewState(next);
  };

  if (projects.length === 0) {
    return <Empty icon={sectionSpots[section.key]} text={words.empty} />;
  }

  const wanted = search.trim().toLowerCase();
  const shown = projects.filter((project) =>
    `${project.name} ${project.ownerName ?? ""}`.toLowerCase().includes(wanted),
  );

  return (
    <div className="stack">
      <div className="toolbar">
        <span className="search">
          <Search aria-hidden="true" />
          <input
            type="search"
            aria-label={t.workspace.search(words.title)}
            placeholder={t.workspace.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </span>
        <Segmented
          label={t.workspace.view}
          iconsOnly
          chosen={view}
          onChoose={setView}
          choices={[
            { value: "list", label: t.workspace.list, icon: <List aria-hidden="true" /> },
            { value: "cards", label: t.workspace.cards, icon: <LayoutGrid aria-hidden="true" /> },
            { value: "graph", label: t.workspace.graph, icon: <Network aria-hidden="true" /> },
          ]}
        />
      </div>
      {shown.length === 0 ? (
        <Empty icon={SearchSpot} text={t.workspace.noMatch} />
      ) : view === "cards" ? (
        <ProjectCards
          projects={shown}
          selectedId={selectedId}
          bornId={bornId}
          onSelect={onSelect}
        />
      ) : view === "graph" ? (
        <ProjectGraph projects={shown} selectedId={selectedId} onSelect={onSelect} />
      ) : (
        <ProjectTable
          projects={shown}
          selectedId={selectedId}
          bornId={bornId}
          onSelect={onSelect}
        />
      )}
    </div>
  );
}
