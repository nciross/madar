export type ProjectKind = "App" | "Agent";

export type Project = {
  id: string;
  name: string;
  description: string;
  kind: ProjectKind;
  isMine: boolean;
  isFavorite: boolean;
  ownerName: string | null;
  createdAt: string;
  /** Null while the project is in progress. */
  liveSince: string | null;
  /** The emblem the AI chose from the description; see icons/ProjectEmblems. */
  logo?: string;
};

export type Share = { userId: string; name: string; email: string };
