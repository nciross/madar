import { Search, SearchX } from "lucide-react";
import { useState } from "react";
import { Galaxy } from "../galaxy/Galaxy";
import { ProjectTable } from "../projects/ProjectTable";
import type { Project } from "../projects/types";
import { Empty } from "../ui/Empty";
import { Switch } from "../ui/Switch";
import type { Section } from "./sections";

type Props = {
  section: Section;
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

export function SectionPage({ section, projects, selectedId, bornId, onSelect }: Props) {
  const [search, setSearch] = useState("");
  // The chosen view is remembered, so someone who prefers the galaxy keeps it.
  const [galaxy, setGalaxyState] = useState(() => localStorage.getItem("madar:galaxy") === "on");
  const setGalaxy = (on: boolean) => {
    localStorage.setItem("madar:galaxy", on ? "on" : "off");
    setGalaxyState(on);
  };

  if (projects.length === 0) {
    return <Empty icon={section.icon} text={section.empty} />;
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
            aria-label={`Search ${section.title}`}
            placeholder="Search by name or owner"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </span>
        <Switch label="Galaxy view" checked={galaxy} onChange={setGalaxy} />
      </div>
      {shown.length === 0 ? (
        <Empty icon={SearchX} text="No project matches." />
      ) : galaxy ? (
        <Galaxy
          projects={shown.toReversed()}
          selectedId={selectedId}
          bornId={bornId}
          onSelect={onSelect}
        />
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
