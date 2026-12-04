import { ArrowRight, Wrench } from "lucide-react";
import { Link } from "../app/navigation";
import { useText } from "../i18n";
import { BuildIcon } from "../icons/MadarIcons";
import { BuildSpot, stageSpots } from "../icons/MadarSpots";
import type { Draft } from "../projects/CreateProject";
import { ProjectAvatar } from "../projects/ProjectAvatar";
import { ProjectTable } from "../projects/ProjectTable";
import type { Project } from "../projects/types";
import { Empty } from "../ui/Empty";
import { when } from "../ui/format";
import { stages } from "../ui/StageIcon";
import { BuildScene } from "./BuildScene";
import { IdeaBox } from "./IdeaBox";
import { sections } from "./sections";

const PREVIEW = 5;

// After "Continue building", each project appears once, in the first of these that holds it.
const order = ["/favorites", "/live", "/shared"];

type Props = {
  firstName: string | undefined;
  onStart: (idea: Draft) => void;
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

/** What to pick up next, then the rest of the workspace without repeating a project. */
export function Dashboard({ firstName, onStart, projects, selectedId, bornId, onSelect }: Props) {
  const t = useText();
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
      <section className="home" aria-labelledby="home-title">
        <BuildScene />
        <h1 id="home-title">{t.workspace.greeting(firstName)}</h1>
        <IdeaBox onStart={onStart} />
        <ol className="stages" aria-label={t.stages.label}>
          {stages.map((stage) => (
            <li key={stage.id}>
              <StageSpotIcon stage={stage.id} />
              {t.stages[stage.id]}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="continue-title">
        <header className="section-header">
          <h2 id="continue-title">
            <BuildIcon aria-hidden="true" />
            {t.workspace.continueBuilding}
          </h2>
        </header>
        {building.length === 0 ? (
          <Empty icon={BuildSpot} text={t.workspace.nothingBuilding} />
        ) : (
          <ul className="continue">
            {building.map((project) => (
              <li key={project.id}>
                <ProjectAvatar project={project} />
                <span className="continue-text">
                  <strong dir="auto">{project.name}</strong>
                  <span className="muted continue-description" dir="auto">
                    {project.description}
                  </span>
                  <span className="muted">{t.workspace.created(when(project.createdAt))}</span>
                </span>
                {project.kind === "App" ? (
                  <Link to={`/projects/${project.id}`} className="button-quiet continue-action">
                    <Wrench aria-hidden="true" />
                    {t.workspace.continue}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="button-quiet continue-action"
                    onClick={() => onSelect(project.id)}
                  >
                    {t.workspace.details}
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
                {t.sections[section.key].title}
              </h2>
              <Link to={section.path} className="more">
                {t.workspace.viewAll(total)}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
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

/** A stage in the home page's strip, as its spot icon. */
function StageSpotIcon({ stage }: { stage: keyof typeof stageSpots }) {
  const Spot = stageSpots[stage];
  return <Spot size={34} />;
}
