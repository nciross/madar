/** The five stages every app goes through, in order. */
export const stages = [
  { id: "idea", title: "Idea", points: 1 },
  { id: "questions", title: "Questions", points: 2 },
  { id: "build", title: "Build", points: 4 },
  { id: "test", title: "Test", points: 6 },
  { id: "production", title: "Production", points: 8 },
] as const;

export type Stage = (typeof stages)[number]["id"];

// The eight points of the khatam star in Madar's logo, clockwise from the top.
const points = [
  "M24 3l5.2 10.4H18.8z",
  "M38.8 9.2l-3.7 11-7.4-7.4z",
  "M45 24l-10.4 5.2V18.8z",
  "M38.8 38.8l-11-3.7 7.4-7.4z",
  "M24 45l-5.2-10.4h10.4z",
  "M9.2 38.8l3.7-11 7.4 7.4z",
  "M3 24l10.4-5.2v10.4z",
  "M9.2 9.2l11 3.7-7.4 7.4z",
];

/** An app's stage at a glance: the star fills point by point as the app moves on. */
export function StageStar({ stage, size = 36 }: { stage: Stage; size?: number }) {
  const current = stages.find((candidate) => candidate.id === stage) ?? stages[0];
  return (
    <svg
      className={`stage-star stage-${stage}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={`Stage: ${current.title}`}
    >
      {points.map((path, index) => (
        <path
          key={path}
          d={path}
          className={index < current.points ? "stage-point stage-point-on" : "stage-point"}
          style={{ transitionDelay: `${index * 40}ms` }}
        />
      ))}
      <circle className="stage-core" cx="24" cy="24" r="8.5" />
    </svg>
  );
}
