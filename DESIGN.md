---
name: Madar
description: The enterprise's application factory, in zellige and gold.
colors:
  lime-wash: "#eef1f5"
  tile-white: "#ffffff"
  wash-raised: "#f5f7fa"
  ink: "#1b1f2e"
  ink-muted: "#535a6c"
  hairline: "#d8dde7"
  control-edge: "#7d8597"
  indigo-rail: "#1c2a52"
  rail-active: "#2c3d71"
  cobalt: "#2f4a8a"
  wash-selected: "#e2e8f4"
  gold: "#c8952a"
  gold-strong: "#b07f1a"
  on-gold: "#221804"
  terracotta: "#b4533a"
  danger: "#b3261e"
  night-ground: "#0e1424"
  night-tile: "#161e36"
  night-raised: "#1b2443"
  night-ink: "#ece6d8"
  night-ink-muted: "#a9b0c6"
  night-hairline: "#28325a"
  night-rail: "#0a1020"
  night-cobalt: "#a9bff2"
  night-gold: "#e8c46c"
  sky: "#12172e"
  galaxy-gold: "#f2c35b"
typography:
  display:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(1.75rem, 2.4vw + 1rem, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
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
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  wordmark:
    fontFamily: "Reem Kufi Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  md: "10px"
  box: "14px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.gold-strong}"
  button-quiet:
    textColor: "{colors.cobalt}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  idea-box:
    backgroundColor: "{colors.tile-white}"
    rounded: "{rounded.box}"
    padding: "16px"
  rail:
    backgroundColor: "{colors.indigo-rail}"
    textColor: "{colors.tile-white}"
  input:
    backgroundColor: "{colors.tile-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
---

# Design System: Madar

## Overview

**Creative North Star: "Zellige and gold"**

Every app is one tile of the same pattern: its own colours, one shared geometry. Madar is where employees turn an idea into an app, and every app is built the same way. The interface says so with one motif, the eight-pointed khatam star of the logo, which fills point by point as an app moves through its five stages: idea, questions, build, test, production.

It is a working tool first. A person should know where everything is before noticing the world, which enters through four things only: the indigo shell, golden actions, hairline-ruled lists, and the star. The galaxy that forms on the sign-in page is the one authored moment. Each person chooses a light, dark or system theme; every colour is defined once with both values.

The owner rejected mauve and asked for golden buttons and a dark theme alongside the light one.

**Key Characteristics:**
- An indigo shell, the same in both themes: the top bar and the workspace rail.
- Gold for actions and for the star, nothing else.
- Lists as hairline-ruled rows, not stacks of cards.
- The khatam star as the only motif.

## Colors

Restrained: a cool lime-wash ground, tile-white surfaces, an indigo shell, gold actions, terracotta as the one second accent. Each token pairs a light and a dark value through `light-dark()`.

### Primary
- **Saffron Gold** (gold; night-gold in dark): every primary action button, the Start of the idea box, and the filled points of the star. Its text is the near-black on-gold.
- **Zellige Indigo** (indigo-rail; night-rail in dark): the top bar and the workspace rail, in both themes, and the core of the star.

### Secondary
- **Cobalt Glaze** (cobalt; night-cobalt in dark): links, quiet buttons, icons, focus rings, and the person's own chat messages.

### Tertiary
- **Terracotta** (terracotta): the core of the star once an app is in production, and agent icons.

### Neutral
- **Lime Wash** (lime-wash; night-ground): the page ground.
- **Tile White** (tile-white; night-tile): surfaces: the idea box, panels, tables, inputs.
- **Ink** (ink; night-ink) and **Muted Ink** (ink-muted; night-ink-muted): text, at 4.5:1 or more on every surface.
- **Hairline** (hairline; night-hairline): rules between rows and around surfaces. **Control Edge** (control-edge): input borders at 3:1.

### Named Rules
**The Gold Is Earned Rule.** Gold marks what the person does next and how far an app has come: action buttons and the star. Never text, never decoration, never a background region.

**The Same Shell Rule.** The indigo top bar and rail do not change with the theme; only the work area does.

## Typography

**Body Font:** the device's system font (system-ui, Segoe UI, Roboto).
**Wordmark:** Reem Kufi, only in the Madar wordmark.

**Character:** a working tool's voice: the system face at a clear scale, with one larger, tighter line for the home question.

### Hierarchy
- **Display** (600, clamp 1.75rem to 2.375rem, 1.2, -0.015em): the home question, "What should we build, <name>?", centred.
- **Headline** (600, 1.75rem, 1.2): page titles.
- **Title** (600, 1.25rem, 1.3): section titles, led by an icon in cobalt.
- **Body** (400, 1rem, 1.5): everything read; paragraphs avoid a lone last word (`text-wrap: pretty`).
- **Label** (400, 0.875rem): hints, dates, captions, stage names.

## Layout

Mobile first. The workspace is the indigo rail and a work area; from 60rem the rail sits on the left at 15rem, below that it scrolls across the top. The home block is centred at 56rem: the question, the idea box, then the five-stage strip. The project panel sits beside the lists from 80rem and is a drawer with a backdrop below that. The builder puts the chat beside the preview from 60rem and switches between them on a phone.

Spacing is one eight-point scale (8, 16, 24, 40px), the same grid as the star's geometry. Groups are tight (8px), sections generous (40px).

## Elevation & Depth

Light theme: surfaces lift with one soft shadow (`0 1px 2px rgb(28 42 82 / 6%), 0 10px 28px rgb(28 42 82 / 8%)`) on the idea box and panels only. Dark theme: depth comes from the surface colours, with a one-pixel edge (`0 1px 0 rgb(0 0 0 / 40%)`) instead of a cast shadow. Lists and tables carry no shadow.

**The Flat Lists Rule.** Rows are separated by hairlines, never lifted.

## Shapes

Gently rounded controls and surfaces (10px); the idea box is a touch softer (14px). Stage stars, avatars and switch thumbs are the only round or star shapes.

## Components

### Buttons
- **Primary:** gold with near-black text, 44px tall, 10px radius, bold; the darker gold on hover; a 3px cobalt focus ring.
- **Quiet:** cobalt text on no background, the selected wash on hover.
- **Disabled:** 60% opacity.

### Idea Box
Tile-white, 14px radius, soft shadow; its border turns gold while it has focus. A borderless 1.125rem textarea, then the App/Agent segmented choice on a tinted well, a one-line hint, and the golden Start at the right edge.

### Inputs / Fields
Tile-white, control-edge border (3:1), 10px radius, 44px tall; the border turns cobalt on hover.

### Navigation
The top bar is indigo in both themes: wordmark, the administrator's menu, the theme switch, the person, quiet Sign out. The workspace rail continues it below: muted labels, the current item white on a lighter indigo marker that slides between items.

### Theme Switch
Three choices, Light, Dark and System, as a segmented control with icons; on a phone the icons alone, with the names kept for screen readers. The choice is kept on the device; System follows it.

### Stage Star
The khatam star: eight gold-outlined points around an indigo core. It fills one, two, four, six and eight points for idea, questions, build, test and production, each point easing in with a 40ms stagger; in production the core turns terracotta. It leads every app row and the status badge, with a text label beside it.

### Lists and Tables
Hairline-ruled rows on the ground; tables keep a thin frame on a tile surface and become stacked cards of facts below 44rem.

## Do's and Don'ts

### Do:
- **Do** use gold (gold, night-gold) only for primary actions and the star.
- **Do** pair the star with words: a stage is never shown by the star alone.
- **Do** define every new colour once with `light-dark()`, and check it at 4.5:1 for text and 3:1 for control edges in both themes.
- **Do** keep the galaxy on the sign-in page, and in the optional galaxy view, with its golden core.

### Don't:
- **Don't** use mauve, purple gradients or gradient text.
- **Don't** spread the zellige pattern beyond the star and the sign-in galaxy.
- **Don't** fake material: no bevels, embossing or glazed edges in CSS.
- **Don't** box each list item in its own card.
- **Don't** make anything reachable only through the galaxy.
