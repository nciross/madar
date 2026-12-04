# Madar logo and icons

![The Madar lockup](png/madar-lockup-horizontal-1200.png)

## 1. The logo

**Idea.** Madar means *orbit*. The mark is an orbit that is also a robot's head: the AI that builds the apps, with its eyes inside and an antenna on top. The amber moon on the orbit is the app it builds. Every app goes round the same path, in the same place.

**Versions.**

| File | Use it for |
|---|---|
| `svg/madar-lockup-horizontal.svg` | The default: headers, documents, slides |
| `svg/madar-lockup-stacked.svg` | Square spaces: a sign-in card, a poster |
| `svg/madar-symbol.svg` | Where the name is already written nearby, and as an avatar |
| `svg/madar-wordmark.svg` | Rarely: when the symbol is shown elsewhere on the same surface |
| `svg/madar-lockup-horizontal-reversed.svg`, `svg/madar-symbol-reversed.svg` | On Madar blue or any dark ground |
| `svg/madar-symbol-small.svg` | Below 32 px: heavier orbit, bigger eyes and moon |
| `svg/madar-symbol-black.svg`, `svg/madar-symbol-white.svg`, `svg/madar-symbol-mono-0f6cbd.svg` | One colour: stamps, embroidery, single-colour print |
| `svg/madar-app-icon.svg`, `svg/madar-app-icon-square.svg` | App and browser icons; the square one for platforms that round the corners themselves |

PNG exports are in `png/`. The web icon set (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`) is in `src/web/public`.

The wordmark is drawn, not typed: its letters are built from the mark's own strokes and circles. Never retype "madar" in a font to stand in for it.

## 2. Clear space

Keep clear, on every side, the height of one eye of the robot. It scales with the logo.

## 3. Minimum size

| Version | Screen |
|---|---|
| Horizontal lockup | 96 px wide |
| Symbol | 24 px; from 16 to 31 px use `madar-symbol-small.svg` |

## 4. Colour

| Name | HEX | Role |
|---|---|---|
| Madar blue | `#0f6cbd` | The robot and the wordmark; the default interface colour |
| Moon amber | `#f2a93b` | The moon on light grounds |
| Moon amber, on blue | `#ffc65c` | The moon on Madar blue and on dark grounds |
| Night | `#12172e` | The sign-in sky |

**Approved pairs:** blue and amber on white · white and light amber on Madar blue · white and light amber on dark · black, or white, alone.

In the app, the logo follows each person's chosen colour (Preferences), and the moon stays amber.

## 5. Icons

![Madar's icons in light and dark](png/madar-icons.png)

Madar has its own icons, in the logo's language: a 2-unit line on a 24-unit grid with round ends, in the text colour, and **one solid accent** in the icon's own colour, like the moon on the orbit. They live in `src/web/src/icons/MadarIcons.tsx`.

| Accent | Icons |
|---|---|
| Amber | Idea, In progress, Favorites, Board |
| Blue (the person's colour) | Build, Workspace, My projects, App, Chat |
| Green | Production, Live, Pipelines |
| Violet | Questions, Shared with me, Code |
| Teal | Test, Preview, Preferences |
| Coral | Agent |

A new icon keeps the same grid, line and single accent, and takes the accent of its family. Generic actions (close, arrows, external link, sign out) stay with Lucide, at the same weight.

## 6. Don'ts

Don't stretch, rotate or recolour the logo outside these pairs · don't add shadows, outlines or gradients · don't move the moon or change the parts of a lockup · don't put the full-colour logo on a busy picture: use the white version on a calm area · don't type the wordmark in a font.

## 7. Rebuilding

Every file here, and `src/web/src/brand/geometry.ts`, comes from one script. Change the geometry in `build.py`, then run it from `docs/brand/svg`:

```bash
python ../build.py
cp geometry.ts ../../../src/web/src/brand/geometry.ts && rm geometry.ts
```

The icon and test sheets were made with the logo-design skill's `svg_audit.py`, `preview_sheet.py`, `concept_sheet.py`, `render_png.py` and `export_variants.py`.
