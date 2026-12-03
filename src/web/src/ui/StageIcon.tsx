import {
  FlaskConical,
  Hammer,
  Lightbulb,
  type LucideIcon,
  MessageCircleQuestion,
  Rocket,
} from "lucide-react";

/** The five stages every app goes through, in order, each with its standard icon. */
export const stages = [
  { id: "idea", title: "Idea", icon: Lightbulb },
  { id: "questions", title: "Questions", icon: MessageCircleQuestion },
  { id: "build", title: "Build", icon: Hammer },
  { id: "test", title: "Test", icon: FlaskConical },
  { id: "production", title: "Production", icon: Rocket },
] as const satisfies { id: string; title: string; icon: LucideIcon }[];

export type Stage = (typeof stages)[number]["id"];

/** An app's stage as an icon from the same set as the rest of Madar; always shown with its word. */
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
