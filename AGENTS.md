# AGENTS.md

Madar is the enterprise's application factory: the single place where employees use AI to build apps and agents, with every step traced and every project built the same way. Everything runs on Azure.

Read [docs/product-brief.md](docs/product-brief.md) before architecture work, [PRODUCT.md](PRODUCT.md) before product work and [DESIGN.md](DESIGN.md) before interface work. [.specify/memory/constitution.md](.specify/memory/constitution.md) holds the rules a change may not break. The brief marks each choice as decided, assumed, proposed or open. Do not treat an assumed, proposed or open item as settled; ask.

## Status

Follows template v0.4.3. Built so far: the workspace (dashboard, in progress, live, my projects, favorites, shared with me), project creation and sharing, the builder (chat, preview, code, board, pipelines), and the administration panel. The builder has run end to end only with local folders and a scripted model: its Azure DevOps and Azure AI Foundry clients are tested against fakes, never against the real services. Madar ran in Azure (`rg-madar-factory`, `rg-madar-prod`) and was removed on 2026-12-03 to stop costs; `platform/deploy.sh`, `pipelines/deploy.sh` and `platform/devops.sh` in `madar-gitops` recreate it. There it created the first app's repositories, plan, work items and pull request against the real Azure DevOps and AI. The Azure DevOps organization is `madar-factory`, in the same Entra directory as the subscription. Apps are moving to one Azure DevOps project each; today the code still puts them in the `Madar` project.

## Repositories

| Repository | Holds |
|---|---|
| `madar-template` | The one template, versioned with tags. Generates both repositories of every project. |
| `madar` (this one), `madar-gitops` | Madar's code; Madar's infrastructure and deployed version |
| `<app>`, `<app>-gitops` | The same pair for each generated app |

Madar follows exactly the same structure as the apps. A structural improvement goes into `madar-template` first, with a new version, and then here. `.madar/template.json` records the version used; do not edit it by hand.

Generated apps never live in this repository. Madar creates their repositories through the Azure DevOps API.

## Commands

Run from the repository root unless a path is given. Requires the .NET 11 SDK, Bun, and a container runtime (Docker or Podman) for PostgreSQL.

| Task | Command |
|---|---|
| Run everything (database, API, web) | `dotnet run --project src/Madar.AppHost` |
| Build | `dotnet build` |
| Test | `dotnet test` |
| One test class | `dotnet test --project tests/Madar.Tests --filter-class "*SecurityTests"` |
| One test | `dotnet test --project tests/Madar.Tests --filter-method "*Administration_requires_sign_in"` |
| Add a migration | `dotnet ef migrations add <Name> -p src/Madar.Infrastructure -s src/Madar.Api -o Persistence/Migrations` |
| Web install | `bun install` in `src/web` |
| Web lint, test, build | `bun run lint`, `bun test`, `bun run build` in `src/web` |
| One web test | `bun test -t "<name>"` in `src/web` |

Run `dotnet tool restore` once for `dotnet ef`. Migration commands need `ASPNETCORE_ENVIRONMENT=Development`. Sign-in needs `AzureAd__TenantId`, `AzureAd__ClientId` and `AzureAd__Scope` as environment variables; they are not secrets.

## Architecture

Dependencies point inward: `Api` → `Infrastructure` → `Application` → `Domain`. `ArchitectureTests` enforces this.

| Project | Holds |
|---|---|
| `Domain` | Entities and their invariants. No framework references. |
| `Application` | One file per use case: command or query, validator, handler. Interfaces for anything external, such as Azure DevOps and Azure AI Foundry. |
| `Infrastructure` | EF Core, PostgreSQL, migrations, clients of external services |
| `Api` | Endpoints, authentication, security. No business rules. |
| `AppHost` | Aspire, local development only |
| `web` | React and TypeScript, one folder per feature |

In production the API serves the built web app from `wwwroot`, so both share one origin and CORS stays off. `Administration` is the slice to copy for a new feature.

## Builder

`specs/002-builder` holds its spec and plan.

- A message creates a `BuildRun`. `BuildWorker` takes it with a lease, and `BuildExecutor` plans, creates work items, then implements one task at a time, each through its own pull request. Failed checks are repaired on the same branch at most twice.
- `ChangePolicy` decides what generated code may touch. It is the security boundary of the builder: loosen it only with a reason in the pull request, and add a case to `BuilderTests`.
- `IPreviewSessions` runs a project's whole app for its preview: `AzureSessions` (the session pool, `Preview:SessionPoolUrl`, managed identity) or `LocalSessions` (the template's runner image in Docker or Podman, `Preview:RunnerImage`, Development only). Without either, the preview shows the screens with temporary data.
- `IRepositories`, `IBoards`, `IPipelines` and `IPlatformProjects` have two implementations: `AzureDevOps`, and `LocalDevOps` (git folders, Development only, selected by `DevOps:Mode`, always labelled in the interface).
- The preview runs generated code only in a sandboxed frame: no same-origin, no navigation. With `Preview:HostOrigin` set, the frame comes from the preview host (`Madar.Api preview-host`, `PreviewHost.cs`), opened with a 30-minute ticket checked against the person's access on every request, and Madar's own `/preview` answers 404; without it, the frame is served from Madar's origin under `SecurityHeaders.PreviewPolicy`. Both policies and the frame's `sandbox` attribute stay as strict as they are. The one exception, decided by the owner on 2026-12-04 (specs/005-live-preview, FR-013): the frame may reach its own preview host, never Madar or anything else.
- `src/web/public/preview/frame.js` is built by `bun run preview-frame`, which `dev` and `build` run first.
- `Templates/madar-template-<version>.zip` is the tagged template. Changing it means releasing the template first, then replacing the file and the name in `TemplateGenerator`.

## Rules

- **Secrets live in Azure Key Vault, with no exceptions in Azure.** The API refuses to start outside Development without `KeyVault:Uri`. **Prefer no secret at all**: PostgreSQL, Key Vault and the registry use the managed identity, and the API refuses a database password outside Development. Never put a secret in `appsettings*.json`, pipeline variables, Bicep parameters, `VITE_*` variables or the `/api/config` response.
- Every endpoint requires sign-in by default. Making one anonymous means adding it to `SecurityTests.AnonymousRoutes`, which needs a reason in the pull request.
- Filter every query by the signed-in user or an explicit permission. Take the user from `ICurrentUser`, never from request input.
- Each command that takes input has a FluentValidation validator. Queries use `AsNoTracking` and limit the number of rows.
- Administration endpoints require the Entra app role `Madar.Admin` (`Policies.Admin`). Hiding a link in the web app is not access control.
- People see only the projects they own or that were shared with them (`ListProjects`). Only the owner manages sharing; for anyone else the API answers 404, as if the project did not exist.
- A project is in progress until it has `LiveSince`. For now its owner sets that by hand; when deployment exists, the pipeline result must set it instead.
- `ProjectsVisibleTo` is the one definition of what a person may see. Build every project query on it. A favorite is personal and gives no access.
- Sharing finds a colleague by email among people who have signed in (`PUT /api/me`), then stores their Entra object ID. Never decide access on an email.
- `Madar.Api provision-databases` gives each project its own database role, limited to its schema. It runs as a job from `madar-gitops/platform`, as the database administrator identity. The API itself never has that right.
- Nothing may load from another origin or a `data:` URL; the content security policy blocks both. Fonts are self-hosted.
- Platform settings are only ever added, never changed, so their history is the audit trail.
- Never edit a migration that has been merged. Add a new one.
- Mobile first. Use the tokens in `src/web/src/styles/tokens.css`, not literal colors.
- Every pipeline runs gitleaks over the whole history and fails on a secret. Revoke the secret first; only then add the fingerprint gitleaks printed to `.gitleaksignore`, with the reason in the pull request. `gitleaks:allow` comments are ignored.
- In `pipelines/ci.yml`, a job that runs application code holds no credentials, and a job that holds credentials never runs it. The `quality` job holds only the SonarQube Cloud analysis token: it builds the code but never runs or tests it. The token lives in the pipeline vault of `madar-gitops` and only Madar's pipeline may read it; generated apps have no SonarQube analysis.
- Infrastructure and deployment live in `madar-gitops`, never here.
- Before creating an app, Madar must check that its schema name and resource name are unique: different app names can produce the same ones. See `madar-template/AGENTS.md`.
- Employee-typed text, such as an app description, never goes into generated source code, pipelines or agent instructions.

## Product rules that are easy to break

- Voting is **optional**. It boosts an idea and must never gate building or deploying.
- **Madar**: every merge to `main` is delivered straight to production, so `main` must always be releasable and each migration must stay compatible with the previous version.
- **Apps**: deploying to test is the owner's decision, made through a pull request in the app's GitOps repository. Merging app code never deploys.
- Repositories, boards and pipelines must be viewable from Madar **and** directly in Azure DevOps. Azure DevOps is the system of record; Madar displays it.
- Generated apps are meant to stay simple.

## Workflow

The same for Madar and for every app. The app template's AGENTS.md repeats it, so change both.

1. Turn the idea into a spec: `/speckit-specify`, `/speckit-clarify` if anything is ambiguous, then `/speckit-plan`. Review the plan with `/egm:egm-review`. Do not also draft specs with `/egm:egm-draft`.
2. `/speckit-tasks`, then create one Azure Boards work item per task, under the feature's work item.
3. Implement **one task at a time**, in order: a short-lived branch from `main` named `task/<work item id>-<short-name>`. Do not start the next task before the pull request is merged.
4. Open one pull request per task. Link its work item and put `Fixes #<id>` in the description, so completing the pull request closes the ticket. `pipelines/ci.yml` must pass; it fails if no work item is linked. Before review, run `/security-review`, and `/impeccable audit` for interface changes.
5. Merging to `main` publishes a versioned image, tags the commit and, for Madar, updates `madar-gitops`, which deploys to production.

The active feature comes from `.specify/feature.json` (git-ignored, per checkout) or `SPECIFY_FEATURE_DIRECTORY`, not from the git branch.

## Tooling setup on a new machine

```powershell
python -m pip install specify-cli==1.4.7
specify init --here --script ps
```

`specify init` asks for your AI coding agent and installs the Spec Kit commands for it. Those files and the agent's own instruction file stay on your machine: list them in `.git/info/exclude`, never commit them. The review (`/egm:egm-review`) and design (`/impeccable`) commands come from the `google/elephant-goldfish-model` and `pbakaus/impeccable` plugins for your agent.

The Impeccable plugin adds hooks that run on session start, after edits and at stop. On Windows its engine installs with `scripts\impeccable.cmd engine-probe` from the plugin folder; the Git Bash launcher fails with curl error 43.
