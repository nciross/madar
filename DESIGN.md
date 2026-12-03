---
name: Madar
description: The enterprise's application factory, in a LinkedIn-like professional theme.
colors:
  page-grey: "#f4f2ee"
  card-white: "#ffffff"
  wash: "#f3f6f8"
  ink: "#191919"
  ink-muted: "#5e5e5e"
  hairline: "#e0dfdc"
  control-edge: "#7f7f7f"
  linkedin-blue: "#0a66c2"
  linkedin-blue-deep: "#004182"
  blue-wash: "#e8f1fb"
  live-green: "#1d6b3a"
  agent-amber: "#915907"
  danger: "#b24020"
  dark-page: "#000000"
  dark-card: "#1b1f23"
  dark-raised: "#22272c"
  dark-ink: "#e9e6e1"
  dark-ink-muted: "#a8a8a8"
  dark-hairline: "#33383d"
  dark-blue: "#71b7fb"
  sky: "#12172e"
  logo-gold: "#f2c35b"
typography:
  display:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.75rem, 2.4vw + 1rem, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  wordmark:
    fontFamily: "Reem Kufi Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  card: "8px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.linkedin-blue}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.linkedin-blue-deep}"
  button-quiet:
    textColor: "{colors.linkedin-blue}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
  top-bar:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    height: "44px"
---

# Design System: Madar

## Overview

**Creative North Star: "The professional network's feed"**

The owner asked for Madar to look like LinkedIn: a place every employee already knows how to read. A light grey page, white rounded cards, a white top bar with icons above their labels, blue pill buttons, and a charcoal dark mode. Each person chooses a light, dark or system theme; every colour is defined once with both values.

Madar keeps two things of its own: the gold logo star with its orbit, and the galaxy that forms on the sign-in page. The logo's eight-pointed star also shows each app's stage, filling point by point through idea, questions, build, test and production.

**Key Characteristics:**
- Grey page, white cards with a hairline ring, 8px corners.
- Blue pill buttons for actions; gold only in the logo.
- A white top bar with icons above labels; the workspace menu as a card in the left column.
- The stage star beside every app, always with a word.

## Colors

Restrained, like LinkedIn: neutral grey and white, one blue for actions and links. Each token pairs a light and a dark value through `light-dark()`.

### Primary
- **LinkedIn Blue** (linkedin-blue; dark-blue in dark): primary buttons, links, quiet buttons, focus rings, selected items, the person's own chat messages, and the filled points of the stage star.

### Secondary
- **Live Green** (live-green): the Live status chip. **Agent Amber** (agent-amber): agent icons and the star's core in production.

### Neutral
- **Page Grey** (page-grey; dark-page): the page.
- **Card White** (card-white; dark-card): cards, the top bar, panels, inputs.
- **Ink** and **Muted Ink**: text, at 4.5:1 or more on every surface.
- **Hairline** (hairline): rules between rows. **Control Edge** (control-edge): input borders at 3:1.

### Named Rules
**The One Blue Rule.** Blue means "you can act here": buttons, links, selection. Nothing decorative is blue.

**The Gold Belongs To The Logo Rule.** Gold appears in the logo star and the sign-in galaxy only.

## Typography

**Body Font:** the device's interface font (-apple-system, Segoe UI, Roboto).
**Wordmark:** Reem Kufi, only in the Madar wordmark.

### Hierarchy
- **Display** (600, clamp 1.75rem to 2.375rem): the home question, centred, in ink.
- **Headline** (600, 1.75rem): page titles.
- **Title** (600, 1.25rem): card and section titles.
- **Body** (400, 1rem, 1.5): everything read.
- **Label** (400, 0.75rem): the top bar's labels under their icons; 0.875rem for hints and dates.

## Layout

Mobile first. From 60rem the workspace is a 17rem left column holding the menu card, beside the work area; below that the menu scrolls across the top. The home block is centred at 56rem. The project panel sits beside the lists from 80rem and is a drawer with a backdrop below that. Spacing is one scale: 8, 16, 24, 40px.

## Elevation & Depth

Flat, like LinkedIn. Cards are separated from the grey page by a hairline ring (`0 0 0 1px rgb(140 140 140 / 20%)`), never a cast shadow. The top bar carries a bottom hairline.

## Shapes

Cards and inputs have 8px corners; buttons, the theme switch, segmented choices and chips are pills; icon buttons and avatars are round.

## Components

### Buttons
- **Primary:** LinkedIn blue, white text, pill, 44px tall, bold; deeper blue on hover.
- **Quiet:** blue text, no background; a pale blue wash on hover; pill.

### Top Bar
White (charcoal in dark), the wordmark at the left; for administrators, Workspace and Administration as icons above 12px labels with an underline under the current one; then the theme switch, the person, and Sign out.

### Workspace Menu
A white card in the left column: icon, label and count per section; the current section in blue on a pale blue wash.

### Cards and Lists
White, 8px corners, hairline ring. "Continue building" is one card with ruled rows; tables are cards that become stacked facts below 44rem.

### Idea Box
A white card: a borderless 1.125rem textarea, the App/Agent pill choice, a one-line hint, and the blue Start pill. Its edge turns blue while it has focus.

### Theme Switch
Light, Dark and System as a pill segmented control with icons; on a phone, icons alone with the names kept for screen readers.

### Stage Star
The logo's eight-pointed star, outlined in blue around a dark core: one, two, four, six or eight points filled for idea, questions, build, test and production; the core turns amber in production. Always paired with its word.

## Do's and Don'ts

### Do:
- **Do** keep buttons as blue pills and cards as white 8px rectangles with a hairline ring.
- **Do** define every new colour once with `light-dark()` and check it in both themes.
- **Do** pair the stage star with its word.

### Don't:
- **Don't** use mauve, purple gradients or gradient text.
- **Don't** use gold outside the logo star and the sign-in galaxy.
- **Don't** cast shadows under cards; use the hairline ring.
- **Don't** make anything reachable only through the galaxy.
