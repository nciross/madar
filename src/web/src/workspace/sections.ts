import { Bookmark, CircleCheck, FolderKanban, Hammer, type LucideIcon, Users } from "lucide-react";
import type { Project } from "../projects/types";

export type Section = {
  path: string;
  title: string;
  icon: LucideIcon;
  empty: string;
  includes: (project: Project) => boolean;
};

export const sections = [
  {
    path: "/in-progress",
    title: "In progress",
    icon: Hammer,
    empty: "Nothing is in progress.",
    includes: (project) => project.liveSince === null,
  },
  {
    path: "/live",
    title: "Live",
    icon: CircleCheck,
    empty: "No project is live yet. Its owner marks it live from the project's details.",
    includes: (project) => project.liveSince !== null,
  },
  {
    path: "/mine",
    title: "My projects",
    icon: FolderKanban,
    empty: "You have no projects yet. Create one to start.",
    includes: (project) => project.isMine,
  },
  {
    path: "/favorites",
    title: "Favorites",
    icon: Bookmark,
    empty: "Nothing here yet. Use the bookmark beside a project to keep it at hand.",
    includes: (project) => project.isFavorite,
  },
  {
    path: "/shared",
    title: "Shared with me",
    icon: Users,
    empty: "No colleague has shared a project with you yet.",
    includes: (project) => !project.isMine,
  },
] as const satisfies Section[];
