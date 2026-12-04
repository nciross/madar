import type { FC, ReactNode, SVGProps } from "react";

/*
 * Madar's own icons, drawn for it in the logo's language: a line in the text colour, round ends,
 * and one solid accent in the icon's own colour, like the amber moon on the logo's orbit.
 * 24-unit grid, 2-unit line. The accent colours live in tokens.css and follow light and dark.
 */

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };
export type Icon = FC<IconProps>;

type Tone = "amber" | "blue" | "green" | "violet" | "teal" | "coral";

function icon(name: string, tone: Tone, drawing: ReactNode): Icon {
  const Drawn = ({ size, className, width, height, ...rest }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      width={width ?? size ?? 24}
      height={height ?? size ?? 24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={["lucide", "micon", `micon-${tone}`, className].filter(Boolean).join(" ")}
      aria-hidden="true"
      {...rest}
    >
      {drawing}
    </svg>
  );
  Drawn.displayName = `${name}Icon`;
  return Drawn;
}

/** The one coloured shape in each icon. */
const accent = "micon-accent";

// Stages

export const IdeaIcon = icon(
  "Idea",
  "amber",
  <>
    <circle className={accent} cx="12" cy="9.5" r="2.6" />
    <path d="M12 3a6.5 6.5 0 0 0-3.9 11.7c.6.5.9 1.1.9 1.8v.5h6v-.5c0-.7.3-1.3.9-1.8A6.5 6.5 0 0 0 12 3Z" />
    <path d="M9.5 20h5" />
  </>,
);

export const QuestionsIcon = icon(
  "Questions",
  "violet",
  <>
    <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
    <path d="M10 8.6a2.1 2.1 0 1 1 3 1.9c-.6.3-1 .8-1 1.4" />
    <circle className={accent} cx="12" cy="14.3" r="1.4" />
  </>,
);

export const BuildIcon = icon(
  "Build",
  "blue",
  <>
    <path d="m13 11-8.3 8.3a1.8 1.8 0 0 1-2.5-2.5L10.5 8.5" />
    <path className={accent} d="m11.7 6.3 4-4 6 6-4 4Z" />
  </>,
);

export const TestIcon = icon(
  "Test",
  "teal",
  <>
    <path className={accent} d="M7.6 14h8.8l2.3 4.4a1 1 0 0 1-.9 1.6H6.2a1 1 0 0 1-.9-1.6Z" />
    <path d="M9 3h6M10 3v6.2l-5.6 9.6A1.5 1.5 0 0 0 5.7 21h12.6a1.5 1.5 0 0 0 1.3-2.2L14 9.2V3" />
  </>,
);

export const ProductionIcon = icon(
  "Production",
  "green",
  <>
    <path className={accent} d="M10 18.5h4L12 22Z" />
    <path d="M12 2.5c2.9 2.4 4.5 5.7 4.5 9.5v4.5h-9V12c0-3.8 1.6-7.1 4.5-9.5Z" />
    <circle cx="12" cy="9.5" r="1.6" />
    <path d="m7.5 12.5-2.5 3v3l2.5-1.5M16.5 12.5l2.5 3v3l-2.5-1.5" />
  </>,
);

// Workspace sections

export const WorkspaceIcon = icon(
  "Workspace",
  "blue",
  <>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect className={accent} x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </>,
);

export const InProgressIcon = icon(
  "InProgress",
  "amber",
  <>
    <path d="M20 12a8 8 0 1 1-3.3-6.5" />
    <circle className={accent} cx="19.3" cy="7.3" r="2.3" />
    <path d="M12 8v4l2.5 2" />
  </>,
);

export const LiveIcon = icon(
  "Live",
  "green",
  <>
    <circle className={accent} cx="12" cy="12" r="2.6" />
    <path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" />
  </>,
);

export const MineIcon = icon(
  "Mine",
  "blue",
  <>
    <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5Z" />
    <circle className={accent} cx="12" cy="13" r="2.6" />
  </>,
);

export const FavoritesIcon = icon(
  "Favorites",
  "amber",
  <path
    className={`${accent} micon-outlined`}
    d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1Z"
  />,
);

export const SharedIcon = icon(
  "Shared",
  "violet",
  <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20a6 6 0 0 1 12 0" />
    <circle className={accent} cx="17" cy="9" r="2.7" />
    <path d="M16.3 14.1A5 5 0 0 1 21 19" />
  </>,
);

// Kinds of project

export const AppIcon = icon(
  "App",
  "blue",
  <>
    <path className={accent} d="M5 4h14a2 2 0 0 1 2 2v3H3V6a2 2 0 0 1 2-2Z" />
    <rect x="3" y="4" width="18" height="16" rx="2" />
  </>,
);

/** The logo's robot, small: an orbit with eyes, an antenna and its moon. */
export const AgentIcon = icon(
  "Agent",
  "coral",
  <>
    <path d="M18.45 17.31A8.6 5.9-10 1 1 17.91 9.99" />
    <path d="M12.6 8.5V5.5" />
    <circle cx="12.6" cy="4.3" r="1.2" fill="currentColor" stroke="none" />
    <path d="M9.3 13.1v2M13.7 12.3v2" />
    <circle className={accent} cx="20" cy="13.4" r="1.9" />
  </>,
);

// The studio's views

export const PreviewIcon = icon(
  "Preview",
  "teal",
  <>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle className={accent} cx="12" cy="12" r="3.2" />
  </>,
);

export const CodeIcon = icon(
  "Code",
  "violet",
  <>
    <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
    <path className="micon-accent-line" d="m13.5 5-3 14" />
  </>,
);

export const BoardIcon = icon(
  "Board",
  "amber",
  <>
    <rect x="3" y="4" width="5" height="16" rx="1.5" />
    <rect x="9.5" y="4" width="5" height="11" rx="1.5" />
    <rect x="16" y="4" width="5" height="13" rx="1.5" />
    <rect className={accent} x="9.5" y="4" width="5" height="5" rx="1.5" />
  </>,
);

export const PipelinesIcon = icon(
  "Pipelines",
  "green",
  <>
    <circle cx="4.5" cy="12" r="2" />
    <path d="M6.5 12H9c3 0 3-6 6.5-6h1.5M9 12c3 0 3 6 6.5 6h1.5" />
    <circle className={accent} cx="19.5" cy="6" r="2.2" />
    <circle cx="19.5" cy="18" r="2" />
  </>,
);

export const ChatIcon = icon(
  "Chat",
  "blue",
  <>
    <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
    <circle className={accent} cx="8.5" cy="10.5" r="1.3" />
    <circle className={accent} cx="12" cy="10.5" r="1.3" />
    <circle className={accent} cx="15.5" cy="10.5" r="1.3" />
  </>,
);

export const PreferencesIcon = icon(
  "Preferences",
  "teal",
  <>
    <path d="M4 7h8.5M18.5 7H20M4 17h2.5M12.5 17H20" />
    <circle className={accent} cx="15.5" cy="7" r="2.5" />
    <circle cx="9.5" cy="17" r="2.5" />
  </>,
);
