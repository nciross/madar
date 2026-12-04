import { useText } from "../i18n";
import { StageIcon } from "../ui/StageIcon";
import type { Project } from "./types";

/** In progress is the build stage; live is production. The icon names the stage. */
export function StatusBadge({ project }: { project: Project }) {
  const t = useText();
  const live = project.liveSince !== null;
  return (
    <span className={live ? "status status-live" : "status"}>
      <StageIcon stage={live ? "production" : "build"} size={16} />
      {live ? t.status.live : t.status.inProgress}
    </span>
  );
}
