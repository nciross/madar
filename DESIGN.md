---
name: Madar
description: A sober enterprise workspace with a mauve header.
colors:
  background: "#f7f5f9"
  surface: "#ffffff"
  header: "#7d4f93"
  on-header: "#ffffff"
  text: "#231a2b"
  text-muted: "#5f5468"
  line: "#ded7e4"
  border: "#8d7f97"
  primary: "#6d3f85"
  primary-strong: "#54306a"
  on-primary: "#ffffff"
  selected: "#f0e6f5"
  live-tint: "#e3f0fb"
  live-ink: "#1f5a8a"
  agent-tint: "#fbe6f0"
  agent-ink: "#93305f"
  danger: "#b3261e"
  sky: "#2b1636"
  sky-text: "#f5eefa"
  sky-dust: "#c9b3d6"
  app: "#ffc857"
  agent: "#f2a0c4"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  md: "10px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  header:
    backgroundColor: "{colors.header}"
    textColor: "{colors.on-header}"
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.primary-strong}"
  button-quiet:
    textColor: "{colors.primary}"
    height: "44px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "24px"
  row-selected:
    backgroundColor: "{colors.selected}"
---

# Design System: Madar

## Overview

An enterprise work tool: familiar, quiet and quick to scan. The owner asked for an enterprise look with a mauve header and rejected an earlier dark galaxy interface. The galaxy remains only as an optional view.

## Colors

### Primary
- **Mauve** (#7d4f93): the header, and nothing else at that size.
- **Deep Mauve** (#6d3f85): buttons, switches that are on, links, focus.

### Neutral
- Pale mauve-gray ground (#f7f5f9), white surfaces, thin lines (#ded7e4). Control borders are darker (#8d7f97) so they reach 3:1.
- The dark sky colors belong to the galaxy view.

## Typography

The device's system font. Reem Kufi appears only in the Madar wordmark.

## Layout

Mobile first. Mauve header, workspace menu, page title with one main action, then the lists. The menu is a row that scrolls on a phone and a column from 60rem. A chosen project opens in a panel: beside the lists from 80rem, a drawer over them below that. Tables follow the width of their own area: columns from 44rem, short blocks below that.

## Elevation & Depth

Surfaces are white with a thin line and one soft shadow. The drawer casts a deeper one to the side it came from.

## Shapes

Controls and surfaces use a 10px radius. In lists, an app is a window icon on mauve and an agent a robot icon on rose. In the galaxy, an app is an eight-pointed star and an agent the same star with a companion.

## Components

- **Switch**: for every choice between two states, with both states named when on and off are not enough (App, Agent). Radio buttons are not used.
- **Table**: the default view of projects. The name opens the project.
- **Dashboard**: the latest five of each section, with a link to the rest. No counters or charts without a decision behind them.
- **Favorite**: a bookmark, outlined or filled, with a pressed state.
- **Status**: an icon and a word, mauve for in progress and blue for live. Never color alone.
- **Panel**: create form, or a project's facts and sharing.
- **Builder**: conversation on the left, one view at a time on the right. On a phone the view follows the conversation. A notice states when nothing is connected.
- **Galaxy view**: optional, off by default, inside its own dark surface.
- **Icons**: Lucide only, one stroke, 20px. Decorative beside a label; an icon-only button has an accessible name.
- **Logo**: star, tilted orbit, satellite. The satellite travels once when the page opens.

### Motion

One authored moment: the galaxy forms on the sign-in page. Everywhere else motion shows state and lasts 120 to 320ms:

- The menu marker slides to the chosen section and the page cross-fades (view transitions).
- Rows arrive in order, at most 120ms apart in total. The panel slides in. A new project's row lights up.
- A bookmark pops only when clicked; a count lights up only when it changes.
- Loading shows placeholder rows.

With reduced motion nothing travels; color and opacity still confirm what happened.

## Do's and Don'ts

- Do keep text at 4.5:1 and control borders at 3:1.
- Do honor reduced motion.
- Don't use radio buttons, green, gradient text, purple gradients or decorative shadows.
- Don't make anything reachable only through the galaxy.
