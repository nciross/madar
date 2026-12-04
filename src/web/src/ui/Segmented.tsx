import type { ReactNode } from "react";

type Props<T extends string> = {
  choices: { value: T; label: string; icon: ReactNode }[];
  chosen: T;
  onChoose: (value: T) => void;
  /** Names the group, when nothing on the page already does. */
  label?: string;
  /** Show only the icons; each label stays as a tooltip and for screen readers. */
  iconsOnly?: boolean;
};

/** A few exclusive choices side by side, as in Edge's appearance setting. */
export function Segmented<T extends string>({
  choices,
  chosen,
  onChoose,
  label,
  iconsOnly,
}: Props<T>) {
  return (
    <fieldset className="seg" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={chosen === choice.value}
          aria-label={iconsOnly ? choice.label : undefined}
          title={iconsOnly ? choice.label : undefined}
          onClick={() => onChoose(choice.value)}
        >
          {choice.icon}
          {!iconsOnly && choice.label}
        </button>
      ))}
    </fieldset>
  );
}
