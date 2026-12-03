import { CircleCheck, Hammer } from "lucide-react";
import type { Project } from "./types";

export function StatusBadge({ project }: { project: Project }) {
  return project.liveSince ? (
    <span className="status status-live">
      <CircleCheck aria-hidden="true" />
      Live
    </span>
  ) : (
    <span className="status">
      <Hammer aria-hidden="true" />
      In progress
    </span>
  );
}
