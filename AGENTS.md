# AGENTS.md

Madar is the enterprise's application factory: the single place where employees use AI to build apps and agents, with every step traced and every project built the same way. Everything runs on Azure.

Read [docs/product-brief.md](docs/product-brief.md) before architecture work, [PRODUCT.md](PRODUCT.md) before product work and [DESIGN.md](DESIGN.md) before interface work. [.specify/memory/constitution.md](.specify/memory/constitution.md) holds the rules a change may not break. The brief marks each choice as decided, assumed, proposed or open. Do not treat an assumed, proposed or open item as settled; ask.

## Status

Generated from template v0.2.0. The administration panel is the only Madar feature so far; the template's `Notes` sample has been removed. The Azure DevOps organization does not exist yet, so nothing has been pushed and no pipeline has run.

## Repositories

| Repository | Holds |
|---|---|
| `madar-template` | The one template, versioned with tags. Generates both repositories of every project. |
| `madar` (this one), `madar-gitops` | Madar's code; Madar's infrastructure and deployed version |
| `<app>`, `<app>-gitops` | The same pair for each generated app |

Madar follows exactly the same structure as the apps. A structural improvement goes into `madar-template` first, with a new version, and then here. `.madar/template.json` records the version used; do not edit it by hand.

Generated apps never live in this repository. Madar creates their repositories through the Azure DevOps API.

## Commands

Run from the repository root unless a path is given. Requires the .NET 10 SDK, Bun, and a container runtime (Docker or Podman) for PostgreSQL.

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

Run `dotnet tool restore` once for `dotnet ef`. Migration commands need `ASPNETCORE_ENVIRONMENT=Development`. Sign-in needs `AzureAd__TenantId` and `AzureAd__ClientId` as environment variables; they are not secrets.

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

## Rules

- **Secrets live in Azure Key Vault, with no exceptions in Azure.** The API refuses to start outside Development without `KeyVault:Uri`. Never put a secret in `appsettings*.json`, pipeline variables, Bicep parameters, `VITE_*` variables or the `/api/config` response.
- Every endpoint requires sign-in by default. Making one anonymous means adding it to `SecurityTests.AnonymousRoutes`, which needs a reason in the pull request.
- Filter every query by the signed-in user or an explicit permission. Take the user from `ICurrentUser`, never from request input.
- Each command that takes input has a FluentValidation validator. Queries use `AsNoTracking` and limit the number of rows.
- Administration endpoints require the Entra app role `Madar.Admin` (`Policies.Admin`). Hiding a link in the web app is not access control.
- Platform settings are only ever added, never changed, so their history is the audit trail.
- Never edit a migration that has been merged. Add a new one.
- Mobile first. Use the tokens in `src/web/src/styles/tokens.css`, not literal colors.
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
```

The Impeccable plugin adds hooks that run on session start, after edits and at stop.
