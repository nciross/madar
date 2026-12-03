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
};

export type Share = { userId: string; name: string; email: string };
