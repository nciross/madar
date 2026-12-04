---
version: 1
slug: "src-web"
primary_target: "src/web"
related_targets: []
---

## Scope

Madar's web app: sign-in, workspace, idea flow, builder, administration. Operate mode (the galaxy sign-in is the one Experience moment).

## Audience and job

Employees, most without a development background, turning an idea into an app: describe it, answer a few questions, watch it built with a live preview, deploy to test. Administrators also see code, board and pipelines.

## Decisions from the owner

- No mauve. Light, dark and system themes, chosen by each person.
- An Outlook-app look (replaces the earlier Zellige and LinkedIn requests). Motion is welcome where it shows state.
- Home asks "I have an idea", then app or agent, then 3 to 6 questions the AI adapts to the idea, then a summary to confirm, then building with the live preview. Agent ideas are saved until agents have a builder.
- The galaxy stays on sign-in, with a golden core.

## Direction contract

THESIS: Madar reads like the Outlook app every employee opens each morning; refuses a novel look they would have to learn.

OWN-WORLD: Light: white page, white cards with hairline and Fluent shadow, soft grey only inside cards (8px, Fluent low shadow), Outlook blue #0f6cbd header edge to edge with white text, pill tabs with the current one white, blue 4px-corner buttons, rows led by persona-coloured initials avatars. Dark: charcoal header and cards on near-black, blue #479ef5. Logo: an orbit that is also a blue robot's head, with an amber moon on the orbit; own two-tone icons, white on the header. Gold only in the sign-in galaxy.

STORY: The visitor sees what to build next, starts an idea in one box, watches it built, deploys it, and knows each app's stage at a glance.

FIRST VIEWPORT: Blue header (wordmark, pill tabs for administrators, theme switch, person); folder pane on the left (section pills on the blue strip on a phone); centred "What should we build, <name>?", the idea box with App/Agent and a blue Start; the five stages; Continue building as rows led by initials avatars.

FORM: seed: none (pinned). The owner pinned the look in words: "make theme like outlook app", with a screenshot of the Outlook mobile app; it replaces the LinkedIn-like request.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
