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
- A LinkedIn-like look with blue pill buttons (replaces the earlier Zellige and gold choice). Motion is welcome where it shows state.
- Home asks "I have an idea", then app or agent, then 3 to 6 questions the AI adapts to the idea, then a summary to confirm, then building with the live preview. Agent ideas are saved until agents have a builder.
- The galaxy stays on sign-in, with a golden core.

## Direction contract

THESIS: Madar reads like LinkedIn, the professional network every employee already knows; refuses a novel world they would have to learn.

OWN-WORLD: Light: page grey #f4f2ee, white cards with a hairline ring and 8px corners, white top bar, LinkedIn blue #0a66c2 for pill buttons and links. Dark: black page, charcoal cards, blue #71b7fb. Gold only in the logo star and the sign-in galaxy.

STORY: The visitor sees what to build next, starts an idea in one box, watches it built, deploys it, and knows each app's stage at a glance.

FIRST VIEWPORT: White top bar (wordmark, icons over labels for administrators, theme switch, person); menu card in the left column; centred "What should we build, <name>?", the idea box with App/Agent and a blue Start pill; the five stages; Continue building as one card of ruled rows.

FORM: seed: none (pinned). The owner pinned the look in words: "i want like linkedin theme", with blue pill buttons chosen over gold.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
