import { StageStar } from "../ui/StageStar";
import type { Project } from "./types";

/** In progress is the build stage; live is production. The star shows how far along that is. */
export function StatusBadge({ project }: { project: Project }) {
  const live = project.liveSince !== null;
  return (
    <span className={live ? "status status-live" : "status"}>
      <StageStar stage={live ? "production" : "build"} size={20} />
      {live ? "Live" : "In progress"}
    </span>
  );
}
