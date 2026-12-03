import { ArrowRight, Hammer, Wrench } from "lucide-react";
import { Link } from "../app/navigation";
import { KindIcon } from "../projects/KindIcon";
import { ProjectTable } from "../projects/ProjectTable";
import type { Project } from "../projects/types";
import { Empty } from "../ui/Empty";
import { when } from "../ui/format";
import { sections } from "./sections";

const PREVIEW = 5;

// After "Continue building", each project appears once, in the first of these that holds it.
const order = ["/favorites", "/live", "/shared"];

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

/** What to pick up next, then the rest of the workspace without repeating a project. */
export function Dashboard({ projects, selectedId, bornId, onSelect }: Props) {
  const building = projects.filter((project) => project.isMine && project.liveSince === null);
  const placed = new Set(building.map((project) => project.id));
  const rest = order.flatMap((path) => {
    const section = sections.find((candidate) => candidate.path === path);
    if (!section) {
      return [];
    }
    const included = projects.filter(
      (project) => section.includes(project) && !placed.has(project.id),
    );
    for (const project of included) {
      placed.add(project.id);
    }
    return [{ section, included, total: projects.filter(section.includes).length }];
  });

  return (
    <div className="dashboard">
      <section aria-labelledby="continue-title">
        <header className="section-header">
          <h2 id="continue-title">
            <Hammer aria-hidden="true" />
            Continue building
          </h2>
        </header>
        {building.length === 0 ? (
          <Empty icon={Hammer} text="Nothing in progress. Create a project to start building." />
        ) : (
          <ul className="continue">
            {building.map((project) => (
              <li key={project.id}>
                <KindIcon kind={project.kind} />
                <span className="continue-text">
                  <strong>{project.name}</strong>
                  <span className="muted continue-description">{project.description}</span>
                  <span className="muted">Created {when(project.createdAt)}</span>
                </span>
                {project.kind === "App" ? (
                  <Link to={`/projects/${project.id}`} className="button-quiet continue-action">
                    <Wrench aria-hidden="true" />
                    Continue
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="button-quiet continue-action"
                    onClick={() => onSelect(project.id)}
                  >
                    Details
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {rest.map(({ section, included, total }) =>
        included.length === 0 ? null : (
          <section key={section.path} aria-labelledby={`title${section.path}`}>
            <header className="section-header">
              <h2 id={`title${section.path}`}>
                <section.icon aria-hidden="true" />
                {section.title}
              </h2>
              <Link to={section.path} className="more">
                View all {total}
                <ArrowRight aria-hidden="true" />
              </Link>
            </header>
            <ProjectTable
              projects={included.slice(0, PREVIEW)}
              selectedId={selectedId}
              bornId={bornId}
              onSelect={onSelect}
            />
          </section>
        ),
      )}
    </div>
  );
}
