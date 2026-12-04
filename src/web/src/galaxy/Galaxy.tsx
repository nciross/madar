import { useText } from "../i18n";
import type { Project } from "../projects/types";
import { Dust } from "./Dust";
import { starPosition } from "./layout";
import { Star } from "./Star";

// More names than this would cover one another, on a phone and on a wide screen.
const PHONE_NAMES = 8;
const WIDE_NAMES = 24;

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

export function Galaxy({ projects, selectedId, bornId, onSelect }: Props) {
  const t = useText();
  return (
    <div className="galaxy">
      <Dust />
      <ul className={`stars ${crowding(projects.length)}`} aria-label={t.workspace.galaxy}>
        {projects.map((project, index) => {
          const { x, y } = starPosition(index, projects.length);
          return (
            <li key={project.id} style={{ left: `${50 + x * 46}%`, top: `${50 + y * 46}%` }}>
              <button
                type="button"
                className={[
                  "star",
                  project.id === bornId && "star-born",
                  project.liveSince && "star-live",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-label={t.workspace.star(
                  project.name,
                  project.kind === "Agent",
                  project.liveSince !== null,
                )}
                aria-pressed={project.id === selectedId}
                onClick={() => onSelect(project.id)}
              >
                <Star kind={project.kind} />
                <span className="star-name">{project.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function crowding(count: number): string {
  if (count > WIDE_NAMES) {
    return "stars-dense stars-busy";
  }
  return count > PHONE_NAMES ? "stars-busy" : "";
}
