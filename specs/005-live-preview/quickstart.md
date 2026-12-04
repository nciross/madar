# Quickstart: validating the live preview

## Prerequisites

- .NET 11 SDK, Bun, a container runtime; `dotnet run --project src/Madar.AppHost` running.
- `DevOps:Mode` = `Local` for phases A and C locally; Azure DevOps for phase B (the pipeline artifact).

## Phase A — work in progress (US1)

1. Create an app and send "a page to book the training room".
2. Watch the studio without clicking anything.
   - Expected: the first screen shows while the status bar still says the task is running, before its pull request merges.
3. Ask "make the book button green". Expected: the preview changes within 2 seconds of the commit; the page shown stays the same.
4. Ask for a change that breaks the build (for testing, edit the task branch by hand with a syntax error). Expected: the preview keeps the last working screen and shows the error with "Ask to fix".
5. `dotnet test --project tests/Madar.Tests --filter-class "*PreviewTests"`: version endpoint reads the run's commit; `commit` parameter refused for an unknown commit; 404 for a project not shared.

## Phase B — opening at once (US2)

1. With Azure DevOps, merge one task of an app. Expected: the pipeline run has a `preview` artifact with `screens.js` and `picture.png`; within a minute `GET /api/projects/{id}/builder/preview/version` shows `saved.state = Ready`.
2. Reload the studio. Expected: screens within 1 second, before any bundling.
3. Open the workspace. Expected: the app's card shows its picture; an app with no version keeps its logo.

## Phase C — the whole app (US3, US4)

1. Locally, open the preview of an app with a form and a list. Expected: "Starting the whole app" for a few seconds, then adding an entry shows it in the list; the header of the app says "Preview person".
2. Wait 15 minutes, reopen. Expected: screens at once, the whole app back within 10 seconds, with fresh sample data.
3. Security, with a test app whose code tries each of these:
   - read `localStorage` of Madar's origin → nothing;
   - `fetch` Madar's `/api/me` → blocked by the frame's policy;
   - `fetch` an internet address from the server side → fails (egress disabled);
   - use another project's ticket → 404.
4. Unshare the project from a colleague who has its preview open. Expected: their preview stops within a minute.
5. `dotnet test --filter-class "*SecurityTests"`: the preview host has no route outside `/p/{ticket}/`; Madar's policy frames only the preview host.
