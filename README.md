# Madar

**The enterprise's application factory.** An employee describes an app in their own words. Madar plans it, builds it with AI one task at a time, and keeps every step in Azure DevOps. Every app comes from the same template, with the same stack, the same structure and the same security rules.

*Madar* (مدار) means *orbit* in Arabic: every app turns around the same center.

![The studio: a conversation with the AI on the left, and the app it builds running in a live preview on the right](docs/screenshots/builder-preview.png)
<sub>Sample data from a local run.</sub>

## The idea

Inside a company, an idea for a small internal app usually ends in one of two places. It waits in an IT backlog, or someone builds it alone, on a stack nobody else will maintain, with secrets in a config file. Madar removes that choice. Anyone can build, and the safe, standard, traceable way is the only way:

- **One place** to use AI for building apps and agents, so every use is traced.
- **One stack and one process** for every app: spec, tasks, one pull request per task, pipeline, deployment.
- **Security by design**, built into the template and the platform, not left to each project.
- **Azure DevOps stays the system of record.** Developers can work in Azure DevOps directly; Madar shows the same repositories, boards and pipelines.

## How it works

1. **Sign in** with the company account (Microsoft Entra ID).
2. **Create an app**: a name and what it should do.
3. **Chat with the builder** beside a live preview. The builder plans the request as Azure Boards work items. It then implements one task at a time, each in its own pull request linked to its work item. When checks fail, it repairs the same branch, at most twice.
4. **Follow progress** in Madar or directly in Azure DevOps.
5. **Share** the project with colleagues. People see only their own projects and the ones shared with them.

```mermaid
flowchart LR
  person([Employee]) -->|chat| madar[Madar<br/>web app and API]
  madar -->|plan and code| ai[Azure AI Foundry]
  madar -->|repositories, work items,<br/>pull requests| devops[Azure DevOps]
  template[[madar-template]] -->|generates| devops
  devops -->|pipelines| azure[Azure Container Apps<br/>PostgreSQL, Key Vault]
```

## Screens

These screenshots come from a local run with sample projects, people and conversation; none of them are real. The preview shows the template's starter app, compiled in the browser. Each person chooses a light, dark or system theme; the screens below show both.

| | |
|---|---|
| ![Sign-in page: the Madar robot flying among the stars, following the pointer](docs/screenshots/sign-in.png) | ![Workspace home: the idea box with App or Agent and a Start button, then the apps to continue, each with its initials avatar](docs/screenshots/workspace.png) |
| **Sign in** with the company account | **Home**: describe an idea, then continue building |
| ![Studio board in the dark theme: the AI's plan as Azure Boards work items, to do, doing and done](docs/screenshots/builder-board.png) | ![Project panel: details, status and the colleagues it is shared with](docs/screenshots/project-sharing.png) |
| **Board**: the AI's plan, one Azure Boards work item per task | **Sharing**: only the owner decides who can see a project |

<p align="center"><img src="docs/screenshots/workspace-phone.png" width="300" alt="The workspace on a phone, with the project list as cards"><br><em>Mobile first: the same workspace on a phone</em></p>

## Every app is built the same way

One versioned template generates two repositories for every app. Madar is built from the same template.

| Repository | Holds |
|---|---|
| [madar](https://github.com/nciross/madar) (this one) | Madar's code: the workspace, the builder and the administration |
| [madar-gitops](https://github.com/nciross/madar-gitops) | Madar's infrastructure and deployed version, and the shared platform every app runs on |
| [madar-template](https://github.com/nciross/madar-template) | The template, tagged by version: an app repository (.NET API, React web app, PostgreSQL schema, CI pipeline) and its GitOps repository (Bicep, deployment pipeline) |

## Security by design

- **No passwords between services.** PostgreSQL, Key Vault and the container registry use managed identities. Pipelines sign in to Azure through workload identity federation. The one secret, an analysis token for SonarQube Cloud, lives in Key Vault, readable only by Madar's own pipeline.
- **The AI writes application code only.** A strict allowlist (`ChangePolicy`) decides what generated code may touch. It never touches pipelines, infrastructure, dependencies, sign-in, or the tests that guard security.
- **Generated code runs in a sandbox.** The preview bundles the app in the browser with esbuild-wasm and runs it in a frame with no same-origin access, no network and no navigation, under a strict content security policy.
- **Credentials and generated code never meet.** In CI, a job that runs generated code holds no credentials, and a job that holds credentials never runs it.
- **Every pipeline looks for secrets** with gitleaks across the whole history. `main` changes only through a pull request that links a work item and passes its pipeline.
- **Access follows identity.** Every endpoint requires sign-in. Every query is filtered by the signed-in person. Sharing stores the colleague's Entra object ID, never an email. Administration requires an Entra app role.
- **Settings are append-only**, so their history is the audit trail.

## Tech stack

| Layer | Choice |
|---|---|
| API | .NET 10, ASP.NET Core, EF Core, FluentValidation, Clean Architecture with one file per use case |
| Web | React 19, TypeScript, Bun, Vite, TanStack Query, esbuild-wasm for the live preview |
| Data | PostgreSQL, one schema and one database role per app |
| Local development | .NET Aspire |
| Azure | Container Apps, Database for PostgreSQL, Key Vault, Container Registry, Entra ID, AI Foundry, Log Analytics |
| Delivery | Azure DevOps (Repos, Boards, Pipelines), Bicep, GitOps, gitleaks, SonarQube Cloud |
| Method | Spec Kit: spec, plan and tasks before code |

## Repository layout

| Path | Holds |
|---|---|
| `src/Madar.Domain` | Entities and their rules, with no framework |
| `src/Madar.Application` | One file per use case: command or query, validator and handler. Interfaces for Azure DevOps and the model |
| `src/Madar.Infrastructure` | EF Core and migrations, Azure DevOps and Azure AI Foundry clients, the embedded template |
| `src/Madar.Api` | Endpoints, authentication and security headers. In production it also serves the web app |
| `src/Madar.AppHost` | Aspire host for local development |
| `src/web` | The web app, one folder per feature |
| `tests/Madar.Tests` | Architecture, security, builder and API tests |
| `specs`, `docs` | Feature specs and the product brief |

Dependencies point inward, `Api` → `Infrastructure` → `Application` → `Domain`, and a test enforces it.

## Run it locally

Requirements: the .NET 10 SDK, Bun, and Docker or Podman for PostgreSQL.

```bash
dotnet tool restore
dotnet run --project src/Madar.AppHost
```

- **Sign-in** needs an Entra app registration. Set `AzureAd__TenantId`, `AzureAd__ClientId` and `AzureAd__Scope` as environment variables; they are not secrets.
- **Locally, app repositories are git folders on disk**, and the interface says so. Nothing is created in Azure DevOps.
- **The builder needs a model.** Set the Azure AI Foundry address and deployment in Administration. Madar signs in with your Azure CLI account; there is no key.

Tests: `dotnet test`, and `bun run lint`, `bun test` and `bun run build` in `src/web`.

## Status

Built:
- the workspace: dashboard, in progress, live, my projects, favorites, shared with me;
- project creation and sharing;
- the builder: chat, live preview, code, board, pipelines;
- the administration panel.

Madar has run on Azure end to end. For the first app, it created the repositories, the AI plan as Azure Boards work items, and a pull request, against the real Azure DevOps and Azure AI services. The Azure resources are switched off between demonstrations to save cost; scripts in `madar-gitops` recreate them.

Next:
- each app in its own Azure DevOps project;
- **Deploy** to test and **Publish** to production, by the owner;
- access to a deployed app limited to the people it is shared with;
- agents configured as visual workflows;
- pitching and voting on ideas.

## Author

Designed and built by **Mohamed Ncir**.

## License

[MIT](LICENSE)
