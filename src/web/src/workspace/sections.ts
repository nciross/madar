import { Bookmark, CircleCheck, FolderKanban, Hammer, type LucideIcon, Users } from "lucide-react";
import type { Messages } from "../i18n";
import type { Project } from "../projects/types";

export type Section = {
  path: string;
  /** Its title and empty message in the catalogue. */
  key: keyof Messages["sections"];
  icon: LucideIcon;
  includes: (project: Project) => boolean;
};

export const sections = [
  {
    path: "/in-progress",
    key: "inProgress",
    icon: Hammer,
    includes: (project) => project.liveSince === null,
  },
  {
    path: "/live",
    key: "live",
    icon: CircleCheck,
    includes: (project) => project.liveSince !== null,
  },
  {
    path: "/mine",
    key: "mine",
    icon: FolderKanban,
    includes: (project) => project.isMine,
  },
  {
    path: "/favorites",
    key: "favorites",
    icon: Bookmark,
    includes: (project) => project.isFavorite,
  },
  {
    path: "/shared",
    key: "shared",
    icon: Users,
    includes: (project) => !project.isMine,
  },
] as const satisfies Section[];
