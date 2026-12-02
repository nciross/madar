---
name: Madar
description: Design direction for the Madar platform. No visual identity chosen yet.
---

# Design System: Madar

## Overview

Madar has no chosen visual identity, so this file sets no colors or typefaces. The interface in `src/web` still has the template's default tokens. Run `/impeccable shape <surface>` with the owner before building the first screen, then `/impeccable document` to record the resulting tokens here.

Generated apps do not use this file. They start from `app/DESIGN.md` in the `madar-template` repository.

## Layout

Mobile first: base styles target phones, and wider layouts are added with `min-width` queries. The builder's chat and preview must both be usable on a phone.

## Do's and Don'ts

- Do show optional steps, such as the pitch and the vote, as optional.
- Don't choose a palette or typeface for Madar without the owner.
