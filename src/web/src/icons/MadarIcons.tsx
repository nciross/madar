import type { FC, ReactNode, SVGProps } from "react";

/*
 * Madar's own icon set, in the manner of Fluent's colour icons but in one colour: every icon is
 * drawn in three tones (light, base, dark) of the person's accent, on a 24-unit grid with clean
 * rounded geometry, so a menu reads calm, as in Outlook. The logo's amber moon is the only other
 * colour, and only where the logo's robot appears. The tones live in shell.css; on a coloured bar
 * the same drawings turn single-colour, in the bar's text colour.
 * Control glyphs (chevrons, close, check, arrows) stay plain lines: they are not pictures.
 */

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };
export type Icon = FC<IconProps>;

function icon(name: string, drawing: ReactNode): Icon {
  const Drawn = ({ size, className, width, height, ...rest }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      width={width ?? size ?? 24}
      height={height ?? size ?? 24}
      className={["lucide", "micon", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      {...rest}
    >
      {drawing}
    </svg>
  );
  Drawn.displayName = `${name}Icon`;
  return Drawn;
}

/* Tones: shapes take light, base or dark; cut is a detail cut out of a shape (white in colour). */
const l = "mi-l";
const b = "mi-b";
const d = "mi-d";
const cut = "mi-cut";
const moon = "mi-moon";
/* The same tones as lines. */
const lineB = "mi-line-b";
const lineD = "mi-line-d";
const lineCut = "mi-line-cut";

// Stages

export const IdeaIcon = icon(
  "Idea",
  <>
    <path
      className={l}
      d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.6.5 1 1.2 1 2V17h5.8v-.8c0-.8.4-1.5 1-2A6.5 6.5 0 0 0 12 2.5Z"
    />
    <path className={b} d="M12 2.5a6.5 6.5 0 0 1 3.9 11.7c-.6.5-1 1.2-1 2V17H12Z" />
    <rect className={d} x="9" y="18.2" width="6" height="1.8" rx="0.9" />
    <rect className={d} x="10" y="20.8" width="4" height="1.6" rx="0.8" />
  </>,
);

export const QuestionsIcon = icon(
  "Questions",
  <>
    <path
      className={l}
      d="M13 9h6.5A2.5 2.5 0 0 1 22 11.5v5a2.5 2.5 0 0 1-2.5 2.5H19v2.5L15.8 19H13Z"
    />
    <path
      className={b}
      d="M4.5 3h10A2.5 2.5 0 0 1 17 5.5v7a2.5 2.5 0 0 1-2.5 2.5H9.4L5.5 18.5V15h-1A2.5 2.5 0 0 1 2 12.5v-7A2.5 2.5 0 0 1 4.5 3Z"
    />
    <path className={lineCut} d="M7.7 7.4a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.2" />
    <circle className={cut} cx="9.5" cy="12.4" r="1" />
  </>,
);

export const BuildIcon = icon(
  "Build",
  <>
    <rect className={l} x="7.75" y="2.5" width="8.5" height="8.5" rx="2" />
    <rect className={b} x="2.5" y="13" width="8.5" height="8.5" rx="2" />
    <rect className={d} x="13" y="13" width="8.5" height="8.5" rx="2" />
  </>,
);

export const TestIcon = icon(
  "Test",
  <>
    <path
      className={l}
      d="M9.5 3h5v6l5.3 9.2A1.9 1.9 0 0 1 18.1 21H5.9a1.9 1.9 0 0 1-1.7-2.8L9.5 9Z"
    />
    <path className={b} d="M7.4 14h9.2l3.2 4.2A1.9 1.9 0 0 1 18.1 21H5.9a1.9 1.9 0 0 1-1.7-2.8Z" />
    <rect className={d} x="8" y="2" width="8" height="2.2" rx="1.1" />
    <circle className={cut} cx="10.4" cy="17.4" r="1.1" />
    <circle className={cut} cx="13.8" cy="16" r="0.8" />
  </>,
);

export const ProductionIcon = icon(
  "Production",
  <>
    <path className={d} d="M7.5 11 4 15.2v3.3l3.5-1.8ZM16.5 11l3.5 4.2v3.3l-3.5-1.8Z" />
    <path className={l} d="M12 2c3.1 2.5 4.8 5.9 4.8 9.8V17H7.2v-5.2C7.2 7.9 8.9 4.5 12 2Z" />
    <path className={b} d="M12 2c3.1 2.5 4.8 5.9 4.8 9.8V17H12Z" />
    <circle className={d} cx="12" cy="9.5" r="2.1" />
    <path className={l} d="M9.8 18h4.4L12 22.2Z" />
  </>,
);

// Workspace sections

export const WorkspaceIcon = icon(
  "Workspace",
  <>
    <rect className={b} x="2.5" y="2.5" width="8.5" height="8.5" rx="2.2" />
    <rect className={l} x="13" y="2.5" width="8.5" height="8.5" rx="2.2" />
    <rect className={l} x="2.5" y="13" width="8.5" height="8.5" rx="2.2" />
    <circle className={d} cx="17.25" cy="17.25" r="4.25" />
  </>,
);

export const InProgressIcon = icon(
  "InProgress",
  <>
    <circle className={l} cx="12" cy="12" r="9.5" />
    <path className={b} d="M12 2.5a9.5 9.5 0 1 1-9.5 9.5H12Z" />
    <path className={lineCut} d="M12 6.8V12l3.4 2.2" />
  </>,
);

export const LiveIcon = icon(
  "Live",
  <>
    <path className={lineB} d="M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4" />
    <path className={lineD} d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" />
    <circle className={d} cx="12" cy="12" r="2.6" />
  </>,
);

export const MineIcon = icon(
  "Mine",
  <>
    <path
      className={d}
      d="M2.5 6.5A2.5 2.5 0 0 1 5 4h3.8a2 2 0 0 1 1.4.6L12 6.5h7A2.5 2.5 0 0 1 21.5 9v1h-19Z"
    />
    <path className={b} d="M2.5 9h19v8.5A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5Z" />
    <circle className={cut} cx="12" cy="12.6" r="2" />
    <path className={cut} d="M8.6 18.2a3.4 3.4 0 0 1 6.8 0Z" />
  </>,
);

export const FavoritesIcon = icon(
  "Favorites",
  <>
    <path
      className={b}
      d="M6.5 2.5h11a1.5 1.5 0 0 1 1.5 1.5v17.2l-7-4.6-7 4.6V4a1.5 1.5 0 0 1 1.5-1.5Z"
    />
    <path className={d} d="M12 2.5h5.5A1.5 1.5 0 0 1 19 4v17.2l-7-4.6Z" opacity="0.35" />
    <path
      className={cut}
      d="m12 6.3 1.2 2.4 2.7.4-2 1.9.5 2.6-2.4-1.3-2.4 1.3.5-2.6-2-1.9 2.7-.4Z"
    />
  </>,
);

export const SharedIcon = icon(
  "Shared",
  <>
    <circle className={b} cx="16.5" cy="7.5" r="3" />
    <path className={b} d="M11 18.2a5.5 5.5 0 0 1 11 0v.8H11Z" />
    <circle className={`${d} mi-ring`} cx="8.5" cy="9" r="3.6" />
    <path className={`${d} mi-ring`} d="M2 20a6.5 6.5 0 0 1 13 0v1H2Z" />
  </>,
);

// Kinds of project

export const AppIcon = icon(
  "App",
  <>
    <rect className={l} x="2" y="3.5" width="20" height="17" rx="2.5" />
    <path className={b} d="M2 6a2.5 2.5 0 0 1 2.5-2.5h15A2.5 2.5 0 0 1 22 6v2H2Z" />
    <circle className={cut} cx="5" cy="5.8" r="0.9" />
    <circle className={cut} cx="7.8" cy="5.8" r="0.9" />
    <rect className={d} x="4.5" y="10.5" width="6.5" height="7.5" rx="1.3" />
    <rect className={b} x="13" y="11" width="6.5" height="1.8" rx="0.9" />
    <rect className={b} x="13" y="14.6" width="4.5" height="1.8" rx="0.9" />
  </>,
);

/** The logo's robot, small: an orbit for a head, its eyes, its antenna and its moon. */
export const AgentIcon = icon(
  "Agent",
  <>
    <path className={lineD} d="M11.6 7.4V4.8" />
    <circle className={d} cx="11.6" cy="3.6" r="1.5" />
    <ellipse className={b} cx="11" cy="13.6" rx="8.8" ry="6.4" transform="rotate(-10 11 13.6)" />
    <rect className={cut} x="7" y="11.8" width="2.3" height="3.8" rx="1.15" />
    <rect className={cut} x="12.4" y="10.9" width="2.3" height="3.8" rx="1.15" />
    <circle className={moon} cx="20.3" cy="15.6" r="2.5" />
  </>,
);

// The studio's views

export const PreviewIcon = icon(
  "Preview",
  <>
    <rect className={d} x="2" y="3" width="20" height="14" rx="2.2" />
    <rect className={l} x="3.8" y="4.8" width="16.4" height="10.4" rx="1" />
    <path className={b} d="M3.8 15.2 9 9.8l3.2 3.2 2.3-2.3 5.7 4.5Z" />
    <circle className={b} cx="16.2" cy="8" r="1.6" />
    <path className={d} d="M10.5 17h3l.6 3h-4.2Z" />
    <rect className={d} x="7.5" y="19.6" width="9" height="1.9" rx="0.95" />
  </>,
);

export const CodeIcon = icon(
  "Code",
  <>
    <rect className={d} x="2" y="3" width="20" height="18" rx="3" />
    <path className={lineCut} d="M8.5 8.5 5.3 12l3.2 3.5M15.5 8.5l3.2 3.5-3.2 3.5" />
    <path className={`${lineB} mi-light-line`} d="m13.2 7.3-2.4 9.4" />
  </>,
);

export const BoardIcon = icon(
  "Board",
  <>
    <rect className={l} x="2" y="2.5" width="20" height="19" rx="2.5" />
    <rect className={d} x="4.2" y="5" width="4.6" height="8" rx="1.2" />
    <rect className={b} x="9.7" y="5" width="4.6" height="5" rx="1.2" />
    <rect className={b} x="9.7" y="11.2" width="4.6" height="6" rx="1.2" />
    <rect className={b} x="15.2" y="5" width="4.6" height="11.5" rx="1.2" />
  </>,
);

export const PipelinesIcon = icon(
  "Pipelines",
  <>
    <path className={lineB} d="M5 12h3.2c3.2 0 3.2-6 6.6-6h1.4M8.2 12c3.2 0 3.2 6 6.6 6h1.4" />
    <circle className={b} cx="5" cy="12" r="3" />
    <circle className={d} cx="18.8" cy="6" r="3" />
    <path className={lineCut} d="m17.4 6 1 1 1.8-1.9" />
    <circle className={b} cx="18.8" cy="18" r="3" />
  </>,
);

export const ChatIcon = icon(
  "Chat",
  <>
    <path
      className={l}
      d="M12 9h7.5A2.5 2.5 0 0 1 22 11.5v5.5a2.5 2.5 0 0 1-2.5 2.5H19v2.5L15.6 19.5H12Z"
    />
    <path
      className={b}
      d="M4.5 2.5h10A2.5 2.5 0 0 1 17 5v7a2.5 2.5 0 0 1-2.5 2.5H9.4L5.5 18v-3.5h-1A2.5 2.5 0 0 1 2 12V5a2.5 2.5 0 0 1 2.5-2.5Z"
    />
    <circle className={cut} cx="6.3" cy="8.5" r="1.2" />
    <circle className={cut} cx="9.5" cy="8.5" r="1.2" />
    <circle className={cut} cx="12.7" cy="8.5" r="1.2" />
  </>,
);

// The person's menu

export const PreferencesIcon = icon(
  "Preferences",
  <>
    <rect className={l} x="2.5" y="5.8" width="19" height="2.8" rx="1.4" />
    <rect className={l} x="2.5" y="15.4" width="19" height="2.8" rx="1.4" />
    <circle className={d} cx="15.5" cy="7.2" r="3.3" />
    <circle className={b} cx="8.5" cy="16.8" r="3.3" />
    <circle className={cut} cx="15.5" cy="7.2" r="1.2" />
    <circle className={cut} cx="8.5" cy="16.8" r="1.2" />
  </>,
);

export const AdministrationIcon = icon(
  "Administration",
  <>
    <path className={b} d="M12 2 20 5.2v6.3c0 4.9-3.3 8.8-8 10.5-4.7-1.7-8-5.6-8-10.5V5.2Z" />
    <path className={d} d="M12 2v20c4.7-1.7 8-5.6 8-10.5V5.2Z" opacity="0.35" />
    <path className={lineCut} d="m8.4 11.9 2.5 2.5 4.8-5" />
  </>,
);

export const HelpIcon = icon(
  "Help",
  <>
    <circle className={b} cx="12" cy="12" r="9.5" />
    <path className={d} d="M12 2.5a9.5 9.5 0 0 1 0 19Z" opacity="0.35" />
    <path className={lineCut} d="M9.3 9.6a2.8 2.8 0 1 1 3.8 2.6c-.7.3-1.1.8-1.1 1.6v.3" />
    <circle className={cut} cx="12" cy="17.2" r="1.25" />
  </>,
);

export const SignOutIcon = icon(
  "SignOut",
  <>
    <rect className={l} x="2.5" y="2.5" width="11.5" height="19" rx="2" />
    <path className={b} d="M2.5 4.4a2 2 0 0 1 2.4-2L11 3.8v17.7H4.5a2 2 0 0 1-2-2Z" />
    <circle className={cut} cx="8.5" cy="12.4" r="1.1" />
    <path className={lineD} d="M13.5 12h8m-3.5-3.6 3.6 3.6-3.6 3.6" />
  </>,
);

export const NotificationsIcon = icon(
  "Notifications",
  <>
    <path
      className={b}
      d="M12 2.2a6.4 6.4 0 0 0-6.4 6.4v3.8L4 15.7V17h16v-1.3l-1.6-3.3V8.6A6.4 6.4 0 0 0 12 2.2Z"
    />
    <path className={d} d="M12 2.2a6.4 6.4 0 0 1 6.4 6.4v3.8l1.6 3.3V17h-8Z" opacity="0.3" />
    <path className={d} d="M9.4 18.5a2.6 2.6 0 0 0 5.2 0Z" />
  </>,
);
