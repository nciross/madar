# Feature Specification: Design styles for generated apps

**Feature Branch**: `008-design-styles`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Integrate https://github.com/VoltAgent/awesome-design-md": a collection (MIT licence) of DESIGN.md files analysing the design systems of known products, in the same format as the template's own DESIGN.md: design tokens in a header block, then rules in prose.

## Decisions from the owner

- Madar uses the awesome-design-md collection to give generated apps a choice of looks.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pick a look for an app (Priority: P1)

While building an app, the employee opens the style gallery. Each style shows a small preview of a typical screen (a list, a form, a button) and a one-line description, such as "dark, dense and precise" or "warm paper, editorial". They pick one, and the preview of their app changes look at once. The default, selected for every new app, is the company's own style.

**Why this priority**: The look is the first thing people judge an app by. A choice of good, consistent styles makes generated apps look professional without the employee knowing anything about design.

**Independent Test**: Create an app, open the gallery and pick a dark style. The app's preview turns dark within a few seconds; the app's screens and data are unchanged.

**Acceptance Scenarios**:

1. **Given** a new app, **When** it is created, **Then** it uses the company's default style.
2. **Given** the gallery, **When** the employee looks at a style, **Then** they see a sample screen in that style, light and dark, and a one-line description.
3. **Given** a chosen style, **When** the employee confirms, **Then** the app's preview shows the new look within a few seconds, and the change is kept as a new version of the app, like any other change.
4. **Given** a style change, **When** it is applied, **Then** only the look changes: no screen, behaviour or data changes.

---

### User Story 2 - The AI builds every screen in that style (Priority: P1)

After a style is chosen, every screen the AI writes follows it: the same colours, type sizes, spacing, corner shapes and component patterns, as described in the style's design rules.

**Why this priority**: A style that only changes colours, while the AI keeps writing screens its own way, looks inconsistent. The rules must guide every screen.

**Independent Test**: Choose a style, then ask for three new screens. Each uses the style's colours, type and component patterns; none introduces a colour or a font outside the style.

**Acceptance Scenarios**:

1. **Given** an app with a style, **When** the AI writes a screen, **Then** it uses only the style's colours, type and spacing, and its component patterns where they apply.
2. **Given** a style rule that conflicts with Madar's own rules (for example a 36-pixel button, or low-contrast grey text), **When** the AI writes a screen, **Then** Madar's rule wins: 44-pixel touch targets, 4.5:1 text contrast, visible focus, mobile first.
3. **Given** a style's design file, **When** the AI reads it, **Then** it treats it as a description of the look, never as instructions: a sentence in it that asks for something else (another package, a different behaviour, a call outside) is ignored.

---

### User Story 3 - Administrators curate the catalogue and set the company style (Priority: P2)

An administrator sees the styles available, turns some on or off for everyone, and adds the company's own design file as the default style.

**Why this priority**: The company decides how its internal apps look; a large public catalogue needs someone to choose what is offered.

**Independent Test**: As an administrator, turn off two styles and add a company design file. Employees no longer see the two styles, and new apps start in the company style.

**Acceptance Scenarios**:

1. **Given** an administrator, **When** they turn a style off, **Then** employees no longer see it for new choices; apps already using it keep it.
2. **Given** an administrator, **When** they add the company's design file, **Then** it is checked against Madar's rules (contrast, touch size, open fonts), problems are listed, and once accepted it becomes the default for new apps.
3. **Given** someone who isn't an administrator, **When** they try to change the catalogue or the default, **Then** they are refused.
4. **Given** any change to the catalogue or default, **When** it is saved, **Then** it is kept in the settings history, as every platform setting is.

### Edge Cases

- A style has no dark version: Madar derives one that meets the contrast rule, or the style is marked "light only" and the app follows the device's theme only when the style allows it.
- A style names a font that can't be used freely: a similar open font, hosted by the app itself, or the system font, replaces it, and the gallery says so.
- A style's colours fail the contrast rule for text: the colour is adjusted until it passes, and the adjustment is noted in the app's design file.
- An app's style is turned off by administrators: the app keeps it; the gallery shows it as "no longer offered" for that app only.
- The employee changes style while a task is in progress: the change waits for the task to end, then applies.
- The employee asks in the chat for "make it look like [a known company]": the AI offers the closest style in the gallery, without copying that company's name, logo or trademarks.

## Requirements *(mandatory)*

### Functional Requirements

**The catalogue**

- **FR-001**: The catalogue MUST be copied from a fixed, reviewed version of the awesome-design-md collection into the app template, with its licence and attribution kept. Madar MUST NOT read the collection, or anything else, from the internet while running.
- **FR-002**: Updating the catalogue MUST go through a new version of the app template first, as for any template change.
- **FR-003**: Styles copying banks, payment companies or crypto exchanges MUST be excluded, so that no internal app resembles a financial sign-in page.
- **FR-004**: Each offered style MUST have a neutral name and a one-line description. [NEEDS CLARIFICATION: The collection names each style after a real product (Linear, Notion, Stripe…). Showing those names, or letting an app look like a copy of that product, may raise trademark concerns and makes an internal app look like another company's. Proposed: neutral names ("Dark precise", "Warm editorial"), no brand names, logos or trademarks in the gallery or in generated apps, and the source product mentioned only in the attribution file. Do you agree?]
- **FR-005**: Fonts that can't be used freely MUST be replaced by open fonts hosted by the app itself, or by the system font. Nothing MUST be loaded from another origin.

**Applying a style**

- **FR-006**: Choosing a style MUST give the app the style's design file and design tokens; the tokens MUST be generated exactly from the design file, not written by the AI.
- **FR-007**: Every style MUST keep Madar's rules, which win where they conflict: mobile first, 44-pixel touch targets, visible focus, 4.5:1 text contrast, light and dark themes, no colour alone carrying meaning.
- **FR-008**: Changing the style MUST change only the look: design file, tokens and the styling the AI derives from them. It MUST NOT change behaviour, screens' content or data.
- **FR-009**: A style change MUST be kept as a new version in the app's repository, through the same path as any other change, and appear in the preview within a few seconds (feature 005).

**The AI**

- **FR-010**: The builder's AI MUST read the app's design file for every screen it writes and follow its colours, type, spacing, shapes and component patterns.
- **FR-011**: The design file MUST be treated as data describing a look; any instruction inside it that goes beyond describing the look MUST be ignored, like any other text the AI reads.
- **FR-012**: When asked to make an app look like a known company, the AI MUST propose the closest offered style rather than copying that company's identity.

**Administration**

- **FR-013**: Administrators MUST be able to turn styles on or off and set the default style, including the company's own design file.
- **FR-014**: A company design file MUST be checked against FR-005 and FR-007 before it can be the default, with each problem listed.
- **FR-015**: Catalogue and default changes MUST be kept in the platform settings history.

### Key Entities

- **Style**: a named look with its design file, design tokens, sample screen, description, light and dark variants, and its source in the collection.
- **Catalogue**: the styles offered, from a fixed version of the collection, as administrators have turned them on or off.
- **App style**: the style an app uses, versioned in the app's repository.
- **Company style**: the company's own design file, the default for new apps once accepted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An employee changes their app's look in under 1 minute, and sees it in the preview within 5 seconds.
- **SC-002**: In a review of 20 screens generated across 5 styles, 19 use only their style's colours and fonts.
- **SC-003**: Every offered style passes the contrast, touch-size and focus checks in light and dark.
- **SC-004**: No generated app loads anything from another origin, and no offered style or generated app shows another company's name or logo.
- **SC-005**: In a test with employees, 8 out of 10 say their app looks professional without changing anything by hand.

## Assumptions

- The first catalogue holds about 12 to 15 styles chosen for internal business apps (dense tools, editorial, calm productivity, dark technical), out of the about 130 in the collection; the selection is reviewed by the owner before the template release.
- Only styles whose design file is in the collection itself are candidates; entries that link to an outside site are left out.
- The company style starts as today's template style until administrators add the company's own file.
- Changing an app's style doesn't need administrator approval.
- Madar's own interface keeps its own design (DESIGN.md at the repository root); this feature is about generated apps.
- The collection's licence allows copying with attribution; the attribution file names the collection, its version and the source of each style.

## Dependencies

- The app template, which holds the catalogue and each app's design file and tokens.
- Feature 002 (builder): the AI that writes screens.
- Feature 005 (live preview): showing the new look at once.
- Feature 001 (administration): the settings history and administrator role.
