import {
  BuildIcon,
  type Icon,
  IdeaIcon,
  ProductionIcon,
  QuestionsIcon,
  TestIcon,
} from "../icons/MadarIcons";

/** The five stages every app goes through, in order, each with its standard icon. */
export const stages = [
  { id: "idea", icon: IdeaIcon },
  { id: "questions", icon: QuestionsIcon },
  { id: "build", icon: BuildIcon },
  { id: "test", icon: TestIcon },
  { id: "production", icon: ProductionIcon },
] as const satisfies { id: string; icon: Icon }[];

export type Stage = (typeof stages)[number]["id"];

/** An app's stage as one of Madar's own icons; always shown with its word. */
export function StageIcon({ stage, size = 20 }: { stage: Stage; size?: number }) {
  const current = stages.find((candidate) => candidate.id === stage) ?? stages[0];
  return (
    <current.icon
      className={`stage-icon stage-${stage}`}
      width={size}
      height={size}
      aria-hidden="true"
    />
  );
}
