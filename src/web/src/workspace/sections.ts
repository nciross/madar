import type { Messages } from "../i18n";
import {
  FavoritesIcon,
  type Icon,
  InProgressIcon,
  LiveIcon,
  MineIcon,
  SharedIcon,
} from "../icons/MadarIcons";
import type { Project } from "../projects/types";

export type Section = {
  path: string;
  /** Its title and empty message in the catalogue. */
  key: keyof Messages["sections"];
  icon: Icon;
  includes: (project: Project) => boolean;
};

export const sections = [
  {
    path: "/in-progress",
    key: "inProgress",
    icon: InProgressIcon,
    includes: (project) => project.liveSince === null,
  },
  {
    path: "/live",
    key: "live",
    icon: LiveIcon,
    includes: (project) => project.liveSince !== null,
  },
  {
    path: "/mine",
    key: "mine",
    icon: MineIcon,
    includes: (project) => project.isMine,
  },
  {
    path: "/favorites",
    key: "favorites",
    icon: FavoritesIcon,
    includes: (project) => project.isFavorite,
  },
  {
    path: "/shared",
    key: "shared",
    icon: SharedIcon,
    includes: (project) => !project.isMine,
  },
] as const satisfies Section[];
