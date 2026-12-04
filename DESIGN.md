---
name: Madar
description: The enterprise's application factory, in an Outlook-like Fluent theme.
colors:
  page-white: "#ffffff"
  subtle-grey: "#f5f5f5"
  card-white: "#ffffff"
  wash: "#fafafa"
  ink: "#242424"
  ink-muted: "#616161"
  hairline: "#e0e0e0"
  control-edge: "#8a8a8a"
  outlook-blue: "#0f6cbd"
  outlook-blue-deep: "#115ea3"
  blue-wash: "#ebf3fc"
  live-green: "#0e700e"
  agent-amber: "#a3521b"
  danger: "#c50f1f"
  persona-gold: "#8a650a"
  persona-blue: "#0f6cbd"
  persona-brown: "#8e562e"
  persona-teal: "#03787c"
  persona-purple: "#5c2e91"
  persona-orange: "#b0470b"
  persona-green: "#407005"
  persona-indigo: "#3b55d6"
  dark-page: "#141414"
  dark-card: "#292929"
  dark-header: "#1f1f1f"
  dark-ink: "#ffffff"
  dark-ink-muted: "#adadad"
  dark-blue: "#479ef5"
  sky: "#12172e"
  logo: "#0f6cbd"
  dark-logo: "#479ef5"
  logo-ring: "#5aa8f0"
  galaxy-gold: "#f2c35b"
typography:
  display:
    fontFamily: "Segoe UI, -apple-system, system-ui, Roboto, Helvetica Neue, sans-serif"
    fontSize: "clamp(1.75rem, 2.4vw + 1rem, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Segoe UI, -apple-system, system-ui, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Segoe UI, -apple-system, system-ui, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Segoe UI, -apple-system, system-ui, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Segoe UI, -apple-system, system-ui, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  wordmark:
    fontFamily: "Reem Kufi Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  control: "4px"
  card: "8px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.outlook-blue}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.outlook-blue-deep}"
  button-quiet:
    textColor: "{colors.outlook-blue}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  header:
    backgroundColor: "{colors.outlook-blue}"
    textColor: "{colors.card-white}"
  tab-pill-current:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.outlook-blue}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
  input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    height: "44px"
---

# Design System: Madar

## Overview

**Creative North Star: "Your inbox for ideas"**

The owner asked for Madar to look like the Outlook app: the Microsoft 365 tool every employee opens each morning. A blue header edge to edge, pill tabs with the current one white, white rows that each start with a coloured initials avatar, Fluent's small-cornered buttons, and a charcoal dark mode. Each person chooses a light, dark or system theme; every colour is defined once with both values.

Madar keeps two things of its own: the logo, an orbit that is also a robot's head (eyes inside, an antenna on top, an amber moon on the orbit: the AI and the app it builds), and the sign-in sky, where that robot flies after the pointer among the stars. Madar draws its own icons in the logo's language: a line in the text colour and one solid accent in the icon's colour, like the moon. The kit and its rules are in docs/brand/README.md.

**Key Characteristics:**
- A blue header in light, charcoal in dark, with white text.
- Pill tabs; the current one white with blue text.
- Rows led by a round initials avatar in a persona colour.
- Blue actions with 4px corners; cards with 8px corners and Fluent's low shadow.

## Colors

Outlook's: neutral greys and white, one blue for the header and every action. Each token pairs a light and a dark value through `light-dark()`.

### Primary
- **Outlook Blue** (outlook-blue; dark-blue in dark): the header bar, primary buttons, links, quiet buttons, focus rings, selection, the person's chat messages and the stage icons.

### Secondary
- **Persona colours** (persona-gold to persona-indigo): one per project for its initials avatar, chosen from the name so it never changes; dark enough for white initials at 4.5:1 in both themes.
- **Live Green** and **Agent Amber**: the Live status chip and the agent badge.

### Neutral
- **Page White** (page-white; dark-page): the page, white as in today's Outlook.
- **Subtle Grey** (subtle-grey): only inside cards, for chat bubbles, counters and hover; never the page.
- **Card White** (card-white; dark-card): cards, panels, the folder pane, inputs.
- **Ink** and **Muted Ink**: text, at 4.5:1 or more on every surface.
- **Hairline** and **Control Edge**: rules, and input borders at 3:1.

### Named Rules
**The One Blue Rule.** The header and everything you can act on share one blue; nothing decorative is blue.

**The Gold Belongs To The Galaxy Rule.** Gold appears in the sign-in galaxy only. The logo is Outlook blue, white on the header.

## Typography

**Body Font:** Segoe UI, with the device's interface font as fallback.
**Wordmark:** Reem Kufi, only in the Madar wordmark.

### Hierarchy
- **Display** (600, clamp 1.75rem to 2.375rem): the home question, centred.
- **Headline** (600, 1.75rem): page titles.
- **Title** (600, 1.25rem): section titles.
- **Body** (400, 1rem, 1.5): everything read; row titles in 600.
- **Label** (400, 0.875rem): hints, dates, counts.

## Layout

Mobile first. On a phone, the blue header continues into a strip of section pills, like Outlook's Prioritaire and Autres. From 60rem each person chooses: a flat 16rem folder pane on the left (the default), or the same pill strip under the header as a top menu. The home block is centred at 56rem. The project panel sits beside the lists from 80rem and is a drawer with a backdrop below that. Spacing is one scale: 8, 16, 24, 40px.

## Elevation & Depth

Fluent's low elevation for cards and panels: `0 0 2px rgb(0 0 0 / 12%), 0 1px 2px rgb(0 0 0 / 14%)`, doubled in opacity in the dark theme. The header and folder pane are flat.

## Shapes

Buttons and the folder pane's items have 4px corners; cards and inputs 8px; tabs, language choices and segmented choices are pills; colour swatches are round; avatars and icon buttons are round.

## Components

### Buttons
- **Primary:** Outlook blue, white text, 4px corners, 44px tall, bold; deeper blue on hover.
- **Quiet:** blue text, no background; a pale blue wash on hover.

### Header
Blue (charcoal in dark), white text: the wordmark; for administrators, Workspace and Administration as pill tabs, the current one white with blue text; then the person's avatar and name, which open the account menu.

### Account Menu
Only the avatar shows, never the name beside it. With the left sidebar layout on a wide screen, the avatar sits at the foot of the sidebar and the menu opens upward beside it; otherwise it is the header's last item. The white popover, as in Microsoft 365: the person's name and email, Preferences, Administration for administrators, Help, then Sign out. It closes on Escape or a click outside. Help is a page: how an app is made (the five stages), sharing, language and look, and who to ask.

### Preferences
A page saved on the device at once. Language: English, Français, Español, العربية or 中文, each written in itself; Arabic turns the whole interface right to left. Theme: Light, Dark or System, as choice cards with a miniature of their result. Colour: eight round swatches, as in Outlook (blue, indigo, purple, pink, orange, green, teal, graphite); the header, buttons, links, selection and logo take it, and the dark theme keeps its charcoal header. Layout (wider screens only): the left sidebar or the top menu. The sign-in page has no controls but Sign in.

### Folder Pane and Section Pills
From 60rem: a flat white pane, icon, label and count per section, the current one on a pale blue wash in blue. On a phone: pills on the blue strip, the current one white with blue text, counts on a darker blue chip.

### Rows, Lists and Tables
White cards of ruled rows. Each row starts with a 40px round initials avatar in the project's persona colour; an agent's avatar wears a small robot badge.

### Idea Box
A white card: a borderless 1.125rem textarea, the App/Agent pill choice, a one-line hint, and the blue Start button; its edge turns blue while it has focus.

### Madar's Icons
Madar's own two-tone icons (docs/brand/README.md): a 2-unit line on a 24-unit grid in the text colour, and one solid accent in the icon's colour, like the logo's moon. Stages: a lightbulb with an amber glow for idea, a speech bubble with a violet dot for questions, a hammer with a blue head for build, a flask with teal liquid for test, a rocket with a green flame for production; always paired with their word. Workspace sections, the studio's views, app and agent have theirs. Generic actions (close, arrows, sign out) stay with Lucide at the same weight.

## Do's and Don'ts

### Do:
- **Do** keep the header blue (charcoal in dark) and the current tab a white pill.
- **Do** start every project row with its initials avatar.
- **Do** define every new colour once with `light-dark()` and check it in both themes.

### Don't:
- **Don't** use mauve, purple gradients or gradient text.
- **Don't** use gold outside the sign-in galaxy.
- **Don't** use pill shapes for action buttons; actions have 4px corners, tabs are pills.
- **Don't** make anything reachable only through the galaxy.
