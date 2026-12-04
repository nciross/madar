import type { FC, ReactNode, SVGProps } from "react";

/*
 * Madar's spot icons: small illustrations in the home illustration's style, flat and rounded on a
 * soft round backdrop, in the same warm palette. For moments with room to enjoy them (stages,
 * section titles, empty lists, help, not found). Menus and buttons keep the line icons.
 * 64-unit grid. Blue follows the person's colour; the backdrop follows the theme.
 */

type SpotProps = SVGProps<SVGSVGElement> & { size?: number };
export type Spot = FC<SpotProps>;

const BLUE = "var(--color-primary)";
const AMBER = "#f2a93b";
const AMBER_LIGHT = "#ffd36b";
const AMBER_DEEP = "#d68a00";
const TEAL = "#26a68f";
const CORAL = "#e8735a";
const GREEN = "#5ec75a";
const INK = "#1d2740";
const GREY = "#c9d1e1";
const SLATE = "#8a96ad";
const WHITE = "#ffffff";

function spot(name: string, drawing: ReactNode): Spot {
  const Drawn = ({ size = 48, className, ...rest }: SpotProps) => (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={["spot", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      {...rest}
    >
      <circle className="spot-backdrop" cx="32" cy="34" r="27" />
      {drawing}
    </svg>
  );
  Drawn.displayName = `${name}Spot`;
  return Drawn;
}

const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

// Stages

export const IdeaSpot = spot(
  "Idea",
  <>
    <circle cx="32" cy="25" r="15" fill={AMBER_LIGHT} opacity="0.35" />
    <path d="M14 22h4M46 22h4M18 10l3 3M46 10l-3 3" stroke={AMBER} strokeWidth="2.5" {...round} />
    <path
      d="M32 12a13 13 0 0 0-8 23c1.6 1.4 2.4 3 2.4 5v2h11.2v-2c0-2 .8-3.6 2.4-5A13 13 0 0 0 32 12Z"
      fill={AMBER_LIGHT}
      stroke={AMBER}
      strokeWidth="2"
    />
    <path d="M28 30l2-4 2 4 2-4 2 4" fill="none" stroke={AMBER_DEEP} strokeWidth="2" {...round} />
    <rect x="26.5" y="44" width="11" height="4" rx="2" fill={GREY} />
    <rect x="28" y="50" width="8" height="3" rx="1.5" fill={SLATE} />
  </>,
);

export const QuestionsSpot = spot(
  "Questions",
  <>
    <path
      d="M12 14h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H24l-7 6v-6h-5a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z"
      fill={BLUE}
    />
    <path
      d="M22 24a4.5 4.5 0 1 1 6.2 4.2c-1.1.5-1.7 1.3-1.7 2.5"
      fill="none"
      stroke={WHITE}
      strokeWidth="2.6"
      {...round}
    />
    <circle cx="26.5" cy="35" r="1.7" fill={WHITE} />
    <path
      d="M38 34h16a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-2v5l-6-5h-8a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z"
      fill={CORAL}
    />
    <circle cx="42" cy="42" r="1.7" fill={WHITE} />
    <circle cx="46" cy="42" r="1.7" fill={WHITE} />
    <circle cx="50" cy="42" r="1.7" fill={WHITE} />
  </>,
);

export const BuildSpot = spot(
  "Build",
  <>
    <path d="M22 13l2 3M31 10v4M40 13l-2 3" stroke={SLATE} strokeWidth="2.5" {...round} />
    <rect x="13" y="38" width="17" height="16" rx="3.5" fill={BLUE} />
    <rect x="33" y="38" width="17" height="16" rx="3.5" fill={TEAL} />
    <rect
      x="23"
      y="19"
      width="17"
      height="16"
      rx="3.5"
      fill={AMBER}
      transform="rotate(-8 31.5 27)"
    />
    <circle cx="21.5" cy="46" r="2" fill={WHITE} opacity="0.7" />
    <circle cx="41.5" cy="46" r="2" fill={WHITE} opacity="0.7" />
  </>,
);

export const TestSpot = spot(
  "Test",
  <>
    <path
      d="M27 12h10M29 12v12L18 44a4 4 0 0 0 3.5 6h21a4 4 0 0 0 3.5-6L35 24V12"
      fill={WHITE}
      stroke={INK}
      strokeWidth="2.5"
      {...round}
    />
    <path d="M23.5 37h17l5 8.3a2.8 2.8 0 0 1-2.4 4.2H20.9a2.8 2.8 0 0 1-2.4-4.2Z" fill={TEAL} />
    <circle cx="29" cy="44" r="2" fill={WHITE} />
    <circle cx="35.5" cy="40.5" r="1.5" fill={WHITE} />
    <circle cx="33" cy="30" r="1.6" fill={TEAL} />
    <circle cx="30" cy="25" r="1.1" fill={TEAL} />
  </>,
);

export const ProductionSpot = spot(
  "Production",
  <>
    <path d="M26 44h12l-6 15Z" fill={AMBER} />
    <path d="M29 44h6l-3 8Z" fill={AMBER_LIGHT} />
    <path d="M20 32l-7 8v6l7-4ZM44 32l7 8v6l-7-4Z" fill={CORAL} />
    <path
      d="M32 7c8 6 12 15 12 24v13H20V31c0-9 4-18 12-24Z"
      fill={WHITE}
      stroke={INK}
      strokeWidth="2.5"
      {...round}
    />
    <circle cx="32" cy="25" r="5" fill={BLUE} stroke={INK} strokeWidth="2" />
  </>,
);

// Kinds of project

export const AppSpot = spot(
  "App",
  <>
    <rect x="9" y="14" width="46" height="38" rx="5" fill={WHITE} stroke={INK} strokeWidth="2.5" />
    <path d="M10.3 19a5 5 0 0 1 5-5h33.4a5 5 0 0 1 5 5v4H10.3Z" fill={BLUE} />
    <rect x="15" y="29" width="18" height="4" rx="2" fill={INK} />
    <rect x="15" y="36" width="24" height="3" rx="1.5" fill={GREY} />
    <rect x="15" y="42" width="14" height="5" rx="2.5" fill={AMBER} />
    <rect x="40" y="29" width="9" height="10" rx="2" fill={BLUE} opacity="0.3" />
  </>,
);

export const AgentSpot = spot(
  "Agent",
  <>
    <path
      d="M12 11h34a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H26l-8 7v-7h-6a6 6 0 0 1-6-6V17a6 6 0 0 1 6-6Z"
      fill={BLUE}
    />
    <circle cx="21" cy="24" r="2.7" fill={WHITE} />
    <circle cx="29" cy="24" r="2.7" fill={WHITE} />
    <circle cx="37" cy="24" r="2.7" fill={WHITE} />
    <path d="M18 53h28" stroke={GREY} strokeWidth="2.5" {...round} />
    <circle cx="14" cy="53" r="4.2" fill={WHITE} stroke={BLUE} strokeWidth="2.5" />
    <circle cx="32" cy="53" r="4.5" fill={AMBER} />
    <circle cx="50" cy="53" r="4.2" fill={WHITE} stroke={BLUE} strokeWidth="2.5" />
  </>,
);

// Workspace sections

export const WorkspaceSpot = spot(
  "Workspace",
  <>
    <rect x="13" y="15" width="17" height="17" rx="4.5" fill={BLUE} />
    <rect x="34" y="15" width="17" height="17" rx="4.5" fill={AMBER} />
    <rect x="13" y="36" width="17" height="17" rx="4.5" fill={TEAL} />
    <rect x="34" y="36" width="17" height="17" rx="4.5" fill={CORAL} />
  </>,
);

export const InProgressSpot = spot(
  "InProgress",
  <>
    <circle cx="32" cy="34" r="18" fill={WHITE} stroke={INK} strokeWidth="2.5" />
    <path d="M32 16A18 18 0 0 1 47.6 43" fill="none" stroke={AMBER} strokeWidth="5" {...round} />
    <path d="M32 34V24M32 34l7 4" stroke={INK} strokeWidth="2.8" {...round} />
    <circle cx="32" cy="34" r="2.4" fill={INK} />
  </>,
);

export const LiveSpot = spot(
  "Live",
  <>
    <path
      d="M16 18a22 22 0 0 0 0 32M48 18a22 22 0 0 1 0 32"
      fill="none"
      stroke={TEAL}
      strokeWidth="3"
      opacity="0.45"
      {...round}
    />
    <path
      d="M22.5 24.5a13 13 0 0 0 0 19M41.5 24.5a13 13 0 0 1 0 19"
      fill="none"
      stroke={TEAL}
      strokeWidth="3"
      {...round}
    />
    <circle cx="32" cy="34" r="7" fill={GREEN} />
    <circle cx="29.5" cy="31.5" r="2" fill={WHITE} opacity="0.7" />
  </>,
);

export const MineSpot = spot(
  "Mine",
  <>
    <path
      d="M10 20a4 4 0 0 1 4-4h11l4 4h21a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4Z"
      fill={AMBER}
    />
    <rect x="17" y="16" width="30" height="24" rx="2" fill={WHITE} transform="rotate(-4 32 28)" />
    <rect x="21" y="21" width="16" height="3" rx="1.5" fill={GREY} transform="rotate(-4 32 28)" />
    <path d="M10 29h44v17a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4Z" fill={AMBER_LIGHT} />
    <circle cx="32" cy="40" r="3.5" fill={BLUE} />
  </>,
);

export const FavoritesSpot = spot(
  "Favorites",
  <>
    <path d="M20 10h24a3 3 0 0 1 3 3v41l-15-9-15 9V13a3 3 0 0 1 3-3Z" fill={AMBER} />
    <path d="M32 19l2.7 5.4 6 .9-4.3 4.2 1 5.9-5.4-2.8-5.4 2.8 1-5.9-4.3-4.2 6-.9Z" fill={WHITE} />
  </>,
);

export const SharedSpot = spot(
  "Shared",
  <>
    <path d="M10 52c0-9 6-15 13-15s13 6 13 15Z" fill={BLUE} />
    <circle cx="23" cy="26" r="7.5" fill="#c98a5e" />
    <path d="M15.5 25c0-6 15-7 15 0-4-3-11-3-15 0Z" fill="#3b2a20" />
    <path d="M31 54c0-8 5-13 11.5-13S54 46 54 54Z" fill={CORAL} />
    <circle cx="42.5" cy="31" r="6.5" fill="#8d5a3b" />
    <path d="M36 30c0-5 13-6 13 0-3.5-2.5-9.5-2.5-13 0Z" fill="#1f1a17" />
  </>,
);

// Other moments

export const SearchSpot = spot(
  "Search",
  <>
    <path d="M37 37l12 12" stroke={INK} strokeWidth="6" {...round} />
    <circle cx="28" cy="28" r="13" fill={WHITE} stroke={BLUE} strokeWidth="4" />
    <path d="M21 25a8 8 0 0 1 6-6" fill="none" stroke={GREY} strokeWidth="2.5" {...round} />
  </>,
);

export const NotFoundSpot = spot(
  "NotFound",
  <>
    <path
      d="M9 19l14-5 17 5 15-5v34l-15 5-17-5-14 5Z"
      fill={WHITE}
      stroke={INK}
      strokeWidth="2.5"
      {...round}
    />
    <path d="M23 14v34M40 19v34" stroke={GREY} strokeWidth="2" />
    <path
      d="M13 41c6-8 12 2 18-6s9-9 14-12"
      fill="none"
      stroke={BLUE}
      strokeWidth="2.5"
      strokeDasharray="3 4"
      {...round}
    />
    <path
      d="M47 10a5.5 5.5 0 0 1 5.5 5.5c0 4.5-5.5 10-5.5 10s-5.5-5.5-5.5-10A5.5 5.5 0 0 1 47 10Z"
      fill={CORAL}
    />
    <circle cx="47" cy="15.5" r="2" fill={WHITE} />
  </>,
);

export const HelpSpot = spot(
  "Help",
  <>
    <circle cx="32" cy="34" r="14" fill="none" stroke={CORAL} strokeWidth="9" />
    <circle
      cx="32"
      cy="34"
      r="14"
      fill="none"
      stroke={WHITE}
      strokeWidth="9"
      strokeDasharray="11 11"
      transform="rotate(-20 32 34)"
    />
    <circle cx="32" cy="34" r="18.5" fill="none" stroke={INK} strokeWidth="1.5" opacity="0.25" />
  </>,
);

export const PreferencesSpot = spot(
  "Preferences",
  <>
    <rect x="12" y="13" width="40" height="40" rx="6" fill={WHITE} stroke={INK} strokeWidth="2.5" />
    <path d="M20 25h24M20 35h24M20 45h24" stroke={GREY} strokeWidth="3" {...round} />
    <circle cx="37" cy="25" r="4.5" fill={BLUE} />
    <circle cx="26" cy="35" r="4.5" fill={AMBER} />
    <circle cx="40" cy="45" r="4.5" fill={TEAL} />
  </>,
);

export const NotificationsSpot = spot(
  "Notifications",
  <>
    <path
      d="M12 20c-2.5 3.5-2.5 9 0 12.5M52 20c2.5 3.5 2.5 9 0 12.5"
      fill="none"
      stroke={AMBER}
      strokeWidth="2.5"
      {...round}
    />
    <circle cx="32" cy="11.5" r="2.6" fill={AMBER_DEEP} />
    <path d="M32 13c-8 0-13 6-13 14v8l-4 6h34l-4-6v-8c0-8-5-14-13-14Z" fill={AMBER} />
    <circle cx="32" cy="46" r="4.5" fill={AMBER_DEEP} />
    <path d="M24 24a8 8 0 0 1 5-5" fill="none" stroke={AMBER_LIGHT} strokeWidth="2.5" {...round} />
  </>,
);

/** Each stage of an app, as a spot icon. */
export const stageSpots = {
  idea: IdeaSpot,
  questions: QuestionsSpot,
  build: BuildSpot,
  test: TestSpot,
  production: ProductionSpot,
} as const;

/** Each workspace section, as a spot icon. */
export const sectionSpots = {
  inProgress: InProgressSpot,
  live: LiveSpot,
  mine: MineSpot,
  favorites: FavoritesSpot,
  shared: SharedSpot,
} as const;
