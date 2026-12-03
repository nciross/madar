import { ArrowRight } from "lucide-react";
import { Link } from "../app/navigation";
import { ProjectTable } from "../projects/ProjectTable";
import type { Project } from "../projects/types";
import { Empty } from "../ui/Empty";
import { sections } from "./sections";

const PREVIEW = 5;

type Props = {
  projects: Project[];
  selectedId: string | undefined;
  bornId: string | undefined;
  onSelect: (id: string) => void;
};

/** The latest of each section, and the way into the rest. */
export function Dashboard({ projects, selectedId, bornId, onSelect }: Props) {
  return (
    <div className="dashboard">
      {sections.map((section) => {
        const included = projects.filter(section.includes);
        return (
          <section key={section.path} aria-labelledby={`title${section.path}`}>
            <header className="section-header">
              <h2 id={`title${section.path}`}>
                <section.icon aria-hidden="true" />
                {section.title}
              </h2>
              {included.length > PREVIEW && (
                <Link to={section.path} className="more">
                  View all {included.length}
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </header>
            {included.length === 0 ? (
              <Empty icon={section.icon} text={section.empty} />
            ) : (
              <ProjectTable
                projects={included.slice(0, PREVIEW)}
                selectedId={selectedId}
                bornId={bornId}
                onSelect={onSelect}
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
