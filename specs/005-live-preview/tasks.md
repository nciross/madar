---
description: "Tasks for the live preview, always available"
---

# Tasks: Live preview, always available

**Input**: Design documents from `specs/005-live-preview/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/preview-api.md](contracts/preview-api.md)

**Tests**: Included where the constitution requires them (principle VI: authorization, validation and business rules), inside the task that changes the rule.

**Work items**: feature #66; specs #67.

**Organization**: One phase per user story, in delivery order (plan: A → US1, B → US2, C → US4 then US3). Each task is one work item and one pull request. Tasks marked *madar-template* or *madar-gitops* are done in those repositories; a template task is released as a new template version before the Madar task that uses it.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story from spec.md

---

## Phase 1: Setup

- [x] T001 (#68) Add the `Previews` folders and register empty `IPreviewStore` and `IPreviewSessions` ports with a not-configured implementation that answers "not available" in `src/Madar.Application/Previews/` and `src/Madar.Infrastructure/DependencyInjection.cs`

---

## Phase 2: Foundational

- [x] T002 (#69) Add `PreviewBranch` and `PreviewCommit` to `BuildRun` (data-model.md `BuildRun.PreviewBranch`, `BuildRun.PreviewCommit`), its EF configuration, and migration `AddPreviewCommit` in `src/Madar.Domain/Building/BuildRun.cs`, `src/Madar.Infrastructure/Persistence/`
- [x] T003 (#70) Record the branch and commit after each commit to a task branch (first attempt and repairs) and clear them when the task ends, with tests in `BuilderTests`, in `src/Madar.Application/Building/BuildExecutor.cs`; `IRepositories.OpenPullRequestAsync` and `UpdatePullRequestAsync` return the commit id in `src/Madar.Application/DevOps/` and both implementations in `src/Madar.Infrastructure/DevOps/`

**Checkpoint**: a run knows which commit of which branch the AI last wrote.

---

## Phase 3: User Story 1 — Watch the app appear while the AI builds it (P1) 🎯 MVP

**Goal**: the preview follows the task branch and changes within 2 seconds of each commit.

**Independent Test**: quickstart.md, Phase A.

- [x] T004 (#71) [US1] `GetPreviewVersion` query and `GET /api/projects/{id}/builder/preview/version` (contracts/preview-api.md), reading only the database through `ProjectsVisibleTo`, with tests: task commit shown during a run, `main` otherwise, 404 for a project not shared; in `src/Madar.Application/Previews/GetPreviewVersion.cs`, `src/Madar.Api/Endpoints/PreviewEndpoints.cs`, `tests/Madar.Tests/PreviewTests.cs`
- [x] T005 (#72) [US1] Optional `commit` on `GET /api/projects/{id}/builder/preview`: accepted only when it is the run's `PreviewCommit` (data-model.md `BuildRun.PreviewCommit`) or a stored version, else 404; `IRepositories.ReadFolderAsync` reads at a commit; tests in `tests/Madar.Tests/PreviewTests.cs`; code in `src/Madar.Application/Building/ProjectViews.cs`, `src/Madar.Infrastructure/DevOps/`
- [x] T006 (#73) [P] [US1] Keep one esbuild-wasm context alive and rebundle only changed files; keep the last working bundle when a bundle fails; `bun test` cases in `src/web/src/preview/bundle.ts`, `src/web/src/preview/bundle.test.ts`
- [x] T007 (#74) [US1] Poll the version every second while a run is active and every 15 seconds otherwise, refetch sources only on a new commit, keep the frame's current page across updates, and show "Building: task in progress" beside the preview in `src/web/src/builder/Preview.tsx`, `src/web/src/builder/useBuilder.ts`, i18n keys in the five catalogues under `src/web/src/i18n/`
- [x] T008 (#75) [US1] When a task ends, show exactly the merged commit (FR-004), and the error panel with "Ask to fix" keeps working on task commits, in `src/web/src/builder/Preview.tsx`

**Checkpoint**: US1 works locally with `DevOps:Mode=Local`.

---

## Phase 4: User Story 2 — Open any project and see it at once (P1)

**Goal**: saved screens open within 1 second; the card shows a picture of the app.

**Independent Test**: quickstart.md, Phase B.

- [x] T009 (#76) [US2] *madar-template* v0.5.0: a preview-mode build of the screens (sign-in stub and temporary API, as Madar's in-browser bundler uses) and a 390×844 picture of the first screen with the agent's headless Chrome; `pipelines/ci.yml` publishes the `preview` artifact (`screens.js`, `picture.png`, `commit.txt`) from a job without credentials (contracts/preview-api.md); release the version
- [x] T010 (#77) [US2] Take template v0.5.0: replace the zip and the name in `src/Madar.Infrastructure/Templates/` and `TemplateGenerator`
- [ ] T011 (#78) [US2] *madar-gitops*, **after the owner approves**: Storage account with shared keys turned off, one private container, Madar's identity as *Storage Blob Data Contributor* on that container only, in `platform/`
- [x] T012 (#79) [US2] `PreviewVersion` entity (data-model.md `PreviewVersion.Commit`, `PreviewVersion.Kind`, `PreviewVersion.State`, `PreviewVersion.ScreensBlob`, `PreviewVersion.PictureBlob`, `PreviewVersion.Error`), configuration and migration `AddPreviewVersions` in `src/Madar.Domain/Previews/PreviewVersion.cs`, `src/Madar.Infrastructure/Persistence/`
- [x] T013 (#80) [US2] `BlobPreviewStore` (managed identity) and a local folder store for Development in `src/Madar.Infrastructure/Previews/`
- [x] T014 (#81) [US2] `StorePreviewVersion` command: after a merge, download the run's `preview` artifact with Madar's identity, store it, mark `Ready`, or `Failed` after 30 minutes (data-model.md `PreviewVersion.State`); keep 3 merged versions per project and delete the rest with their blobs; tests for transitions and retention; in `src/Madar.Application/Previews/StorePreviewVersion.cs`, `src/Madar.Application/Building/BuildExecutor.cs`, `tests/Madar.Tests/PreviewTests.cs`
- [x] T015 (#82) [US2] `GET /api/projects/{id}/builder/preview/saved` and `GET /api/projects/{id}/builder/picture` with `ETag` = commit, 404 when none or not shared, tests in `tests/Madar.Tests/PreviewTests.cs`, code in `src/Madar.Application/Previews/`, `src/Madar.Api/Endpoints/PreviewEndpoints.cs`
- [x] T016 (#83) [P] [US2] Show saved screens first, then switch to the live bundle; keep the last bundle per project in IndexedDB in `src/web/src/builder/Preview.tsx`, `src/web/src/preview/cache.ts`
- [x] T017 (#84) [P] [US2] `ProjectDto.PictureUrl` from the latest ready merged version, and the card shows it, falling back to the logo, in `src/Madar.Application/Projects/`, `src/web/src/projects/ProjectAvatar.tsx`, `src/web/src/projects/ProjectCards.tsx`

**Checkpoint**: US1 and US2 work; nothing paid besides the Storage account.

---

## Phase 5: User Story 4 — Safe for everyone (P1)

**Goal**: generated code is served only from the preview host, which checks a ticket and access on every request.

**Independent Test**: quickstart.md, Phase C, steps 3 and 4 (with the temporary in-memory API until US3).

- [x] T018 (#85) [US4] `PreviewTicket` (data-model.md `PreviewTicket.Hash`, `PreviewTicket.ProjectId`, `PreviewTicket.UserId`, `PreviewTicket.ExpiresAt`), migration `AddPreviewTickets`, `IssuePreviewTicket` command for the signed-in person only, hourly clean-up in the worker; tests: expiry, scope to one person and project, unshared project refused; in `src/Madar.Domain/Previews/`, `src/Madar.Application/Previews/`, `tests/Madar.Tests/PreviewTests.cs`
- [x] T019 (#86) [US4] `preview-host` command of `Madar.Api`: serves the frame and `frame.js` under `/p/{ticket}/` with the policy of contracts/preview-api.md, checks the ticket and `ProjectsVisibleTo` (cached 60 seconds) on every request, answers 404 to everything else; `SecurityTests` cases for the host; in `src/Madar.Api/PreviewHost/`, `tests/Madar.Tests/SecurityTests.cs`
- [x] T020 (#87) [US4] Madar's page frames only the preview host (`frame-src`), the studio loads the frame from the ticket address, and `SecurityHeaders.PreviewPolicy` moves to the host; reword the preview rule in `AGENTS.md` with the owner's decision; in `src/Madar.Api/Security/SecurityHeaders.cs`, `src/web/src/builder/Preview.tsx`, `AGENTS.md`
- [x] T021 (#88) [US4] Aspire runs the preview host as a second resource on its own port in `src/Madar.AppHost/Program.cs`

**Checkpoint**: the preview of screens runs on its own origin; Madar's origin never serves generated code.

---

## Phase 6: User Story 3 — Use the whole app, data included (P2)

**Goal**: the app's API runs with sample data in an isolated session.

**Independent Test**: quickstart.md, Phase C, steps 1 and 2.

- [x] T022 (#89) [US3] *madar-template* v0.6.0: `MadarApp.PreviewHost` (labelled preview person, fresh sample data seeded at start, never in the production image); the pipeline adds `server.zip` to the `preview` artifact; the *runner* image (ASP.NET runtime, PostgreSQL, the routes of contracts/preview-api.md "Session runner", 100 MB package limit); `ChangePolicy` allows the sample-data folder; release the version and push the runner image
- [x] T023 (#90) [US3] Take template v0.6.0 in `src/Madar.Infrastructure/Templates/`, `TemplateGenerator`, and the allowed paths in `src/Madar.Application/Building/ChangePolicy.cs` with a `BuilderTests` case
- [ ] T024 (#91) [US3] *madar-gitops*, **after the owner approves the cost**: session pool (custom container, runner image, 5 ready, 30 at most, 900-second cooldown, egress disabled), Madar's identity as *Azure ContainerApps Session Executor* on the pool only, and `ca-madar-preview` running the `preview-host` command, in `platform/`
- [x] T025 (#92) [US3] `PreviewSession` (data-model.md `PreviewSession.Commit`, `PreviewSession.State`, `PreviewSession.StartedAt`, `PreviewSession.LastUsedAt`, `PreviewSession.Error`), migration `AddPreviewSessions`; `AzureSessions` (pool management endpoint, managed identity, session id = project id) and `LocalSessions` (runner in the local container runtime, Development only) in `src/Madar.Domain/Previews/`, `src/Madar.Infrastructure/Previews/`
- [x] T026 (#93) [US3] `StartPreviewServer` command and `POST /api/projects/{id}/builder/preview/server`: send the stored `server.zip` of the version, report `Starting`, `Ready`, `Waiting` with a position when the pool is full, `Failed` in plain words; one call per person and project every 5 seconds; tests in `tests/Madar.Tests/PreviewTests.cs`; code in `src/Madar.Application/Previews/StartPreviewServer.cs`, `src/Madar.Api/Endpoints/PreviewEndpoints.cs`
- [x] T027 (#94) [US3] The preview host relays `/p/{ticket}/api/*` to the project's session (5 MB, 30 seconds, only content type and accept forwarded) and updates `LastUsedAt` at most once a minute, in `src/Madar.Api/PreviewHost/Relay.cs`
- [x] T028 (#95) [US3] The frame calls the relay instead of the temporary API when the server is ready; the studio shows "Starting the whole app", "Waiting for a free place" and the server's errors, in `src/web/src/preview/frame.ts`, `src/web/src/builder/Preview.tsx`, i18n catalogues

**Checkpoint**: all four stories work locally; on Azure after T024.

---

## Phase 7: Polish & cross-cutting

- [x] T029 (#96) [P] `GET /api/admin/previews` and a "Previews" card in administration (running, ready, at most, idle minutes) under `Policies.Admin`, in `src/Madar.Api/Endpoints/`, `src/web/src/admin/`
- [ ] T030 (#97) Security review of the whole feature (`/security-review`), Impeccable audit of the studio, then the quickstart end to end on Azure

---

## Dependencies & execution order

- Setup (T001) → Foundational (T002–T003) → US1 (T004–T008).
- US2 needs T009 released before T010, and T011 approved before T013 runs on Azure (it runs locally without it).
- US4 needs only Foundational; it can start after US1.
- US3 needs US4 (the relay lives in the preview host) and T022 released before T023.
- Polish after US3.

Owner approvals: T011 (Storage account), T024 (session pool and second container app).

## Parallel opportunities

- US1: T006 (web bundling) beside T004–T005 (API).
- US2: T016 and T017 beside T014–T015 once T012 is merged; T009 (template) beside any Madar task.
- US4: T021 beside T018.
- Under the workflow, pull requests still merge one at a time; parallel means the work can be prepared side by side.

## Implementation strategy

1. **MVP**: Setup, Foundational and US1 (T001–T008): the preview follows the AI as it works, free, locally testable now.
2. US2 (T009–T017): instant opening and card pictures, after the template release and the Storage account.
3. US4 then US3 (T018–T028): the separate preview host first, then the sessions, after the cost approval.
4. Polish (T029–T030).
