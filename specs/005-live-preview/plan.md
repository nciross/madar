# Implementation Plan: Live preview, always available

**Branch**: `005-live-preview` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-live-preview/spec.md`

## Summary

Make the studio's preview behave like Lovable's, in three phases that each ship on their own:

- **A. Work in progress** (US1, no Azure change): the preview follows the task branch as the AI commits, through a light version endpoint polled every second, and the browser rebundles only when the commit changes.
- **B. Opening at once** (US2, one Storage account): the app's pipeline builds a screens bundle and a picture of the first screen; Madar stores them per merged commit, serves them instantly, and shows the picture on the project card.
- **C. The whole app** (US3, US4, session pool and preview host): each project's API runs with sample data in a Hyper-V-isolated session from a ready pool, reached only through a separate preview host that checks a short-lived ticket and the person's access.

Details and alternatives are in [research.md](research.md).

## Technical Context

**Language/Version**: C# on .NET 11 (Madar), .NET 10 (generated apps, template), TypeScript with React 19

**Primary Dependencies**: ASP.NET Core minimal APIs, Mediator, FluentValidation, EF Core with Npgsql, esbuild-wasm (already used by the preview), Azure SDK for Blob Storage and Entra tokens; Azure Container Apps dynamic sessions (Phase C)

**Storage**: PostgreSQL (Madar's schema: versions, sessions, tickets); Azure Blob Storage for bundles, pictures and server packages (Phase B, managed identity); each session's own PostgreSQL inside the session (Phase C)

**Testing**: `dotnet test` (xUnit, `TestApp` with fakes for `IPreviewStore` and `IPreviewSessions`), `bun test` for the web bundling and version polling

**Target Platform**: Azure Container Apps (France Central); local development with Aspire and the container runtime

**Project Type**: Web application (API + React web) plus changes to the app template

**Performance Goals**: screens change within 2 s of a commit (SC-002); saved screens within 1 s of opening (SC-003); whole app within 10 s when a session is free (SC-004)

**Constraints**: no secret anywhere (managed identity, tickets stored hashed); no other origin for Madar's page except framing the preview host; generated code never served from Madar's origin in Phase C; nothing paid created before the owner approves; employee text never in generated code

**Scale/Scope**: about 100 builders at once; pool of 5 ready, 30 at most; 3 saved versions per project

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Security by Design | Managed identity for Blob Storage, Azure DevOps and the session pool; no password or signing key; tickets are random and stored hashed; every new endpoint signed in except the preview host, which checks a ticket and `ProjectsVisibleTo` on every request; Madar's identity gets *Session Executor* on the pool only | Pass. The preview host is a new public surface: it gets its own `SecurityTests` cases (no route outside `/p/{ticket}/`, invalid ticket = 404) |
| II. One Stack | .NET, React/TypeScript, Bun, PostgreSQL, Azure. The session runs the app's own .NET API and PostgreSQL; the picture uses the Chrome already on the pipeline agent | Pass. No new language, framework or database |
| III. Clean Architecture and CQRS | `IPreviewStore`, `IPreviewSessions` in Application, implementations in Infrastructure; one query per read (`GetPreviewVersion`, `GetSavedScreens`, `GetPicture`), one command per write (`StartPreviewServer`, `StorePreviewVersion`) | Pass |
| IV. Schema Isolation | New tables in Madar's schema; each preview's data in its session's own database | Pass |
| V. Mobile First | The studio's panes already switch chat and preview on a phone; loading, waiting-for-a-place, error and empty states are specified | Pass |
| VI. Tested Changes | Access (404 for a project not shared), ticket expiry and scope, commit parameter limits, retention, policy headers | Pass |
| Workflow | Template changes (preview build, picture, `PreviewHost`, runner image) are released in `madar-template` first, then the zip and name in `TemplateGenerator` | Pass |
| AGENTS.md rule "the preview frame: no same-origin, no network, no navigation" | Phase C allows the frame to reach its own preview host, by the owner's decision of 2026-12-04 (FR-013). The frame keeps no same-origin and no navigation | Justified below; AGENTS.md is reworded in the same pull request |

## Project Structure

### Documentation (this feature)

```text
specs/005-live-preview/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/preview-api.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── Madar.Domain/Previews/                 # PreviewVersion, PreviewSession, PreviewTicket
├── Madar.Application/Previews/            # queries and commands, IPreviewStore, IPreviewSessions
├── Madar.Application/Building/            # BuildExecutor records PreviewBranch/PreviewCommit
├── Madar.Infrastructure/Previews/         # BlobPreviewStore, AzureSessions, LocalSessions, artifact download
├── Madar.Infrastructure/Persistence/      # configurations and one migration per phase
├── Madar.Api/Endpoints/PreviewEndpoints.cs
├── Madar.Api/PreviewHost/                 # the preview-host command: frame, ticket check, relay
├── Madar.Api/Security/SecurityHeaders.cs  # frame-src for the preview host
├── Madar.AppHost/                         # preview host as a second resource
└── web/src/
    ├── builder/Preview.tsx                # version polling, saved screens first, server state
    ├── preview/                           # incremental bundling, IndexedDB cache
    └── projects/ProjectAvatar.tsx         # picture on the card

tests/Madar.Tests/                         # PreviewTests, SecurityTests cases

madar-template (released first, v0.5.0 then v0.6.0)
├── app/src/web/preview/                   # preview-mode build (stubs) and picture script
├── app/src/MadarApp.PreviewHost/          # preview sign-in and sample data, never in the production image
├── app/pipelines/ci.yml                   # publishes the "preview" artifact
└── runner/                                # session runner image

madar-gitops
└── platform/                              # Storage account (B), session pool and ca-madar-preview (C)
```

**Structure Decision**: Madar's existing layers, one `Previews` folder per layer as for other features. The preview host is a command of the existing API image, like `provision-databases`, so no new project or image.

## Delivery order

| Phase | Ships | Needs |
|---|---|---|
| A | US1 | Madar only |
| B | US2 | Template v0.5.0 (preview build, picture, artifact); Storage account in `madar-gitops`, after the owner approves |
| C | US3, US4 | Template v0.6.0 (`PreviewHost`, runner image); session pool and `ca-madar-preview` in `madar-gitops`, after the owner approves the cost |

Madar's Azure resources are deleted at the moment; A can be built and tested locally, B and C need them recreated.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| The preview frame may reach the network (its own preview host only) | The whole app needs its server side (FR-008); decided by the owner (FR-013) | No network at all leaves data screens untestable before Deploy |
| A second public host (`ca-madar-preview`) | Generated code must not be served from Madar's origin | Serving the frame from Madar's origin with `connect-src` open keeps generated documents on Madar's origin |
| Sample data reset when a session is released | Keeping it needs export and import through Madar | Deferred; the spec's assumption changes to "reset when released", to confirm with the owner |
