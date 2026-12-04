# Research: Live preview, always available

## R1. How the preview follows work in progress

- **Decision**: Follow the task branch. When `BuildExecutor` commits a task's changes to its branch (`task/<id>-<name>`), it records the branch and commit on the `BuildRun`. The web app asks a light version endpoint every second while a run is active (every 15 seconds otherwise), and refetches the sources only when the commit changes. The screens are bundled in the browser, as today, with esbuild-wasm kept warm between bundles.
- **Rationale**: The AI writes all of a task's files in one answer and commits them before checks run, so the branch shows the change minutes before the merge. The version endpoint reads only Madar's database, so polling costs no Azure DevOps call. Incremental bundling of a small app takes a few hundred milliseconds.
- **Alternatives considered**: Streaming files as the model writes them (the model returns whole JSON, so partial files can't be bundled); server-sent events (one more connection type for little gain over one-second polling on one row); reading the branch head from Azure DevOps each second (rate limits, latency).

## R2. Opening at once: saved screens and the card picture

- **Decision**: The app's pipeline (template `ci.yml`) builds a *screens bundle* in preview mode (sign-in stubbed, the temporary API of `temporaryApi.ts`) and takes a 390×844 picture of the first screen with the headless Chrome already on the hosted agent. It publishes both as a pipeline artifact. When a pull request merges, Madar downloads the artifact with its managed identity and stores it in Blob Storage, keyed by project and commit. The browser also keeps the last bundle per project in IndexedDB.
- **Rationale**: Building in the pipeline means every viewer, on any device, gets the same bundle without waiting. The job that builds holds no credentials, as the pipeline rule requires. Chrome on the agent adds no package. IndexedDB makes a repeat open on the same device instant even before the server copy is ready.
- **Alternatives considered**: Uploading the bundle from the first browser that built it (a person with access could plant a different bundle for colleagues); bundling on Madar's server (the production image has no Node or Bun); storing bundles in PostgreSQL (tens of megabytes per project once the server package of R4 is added, on the smallest database).

## R3. Running the whole app: where

- **Decision**: Azure Container Apps dynamic sessions with a custom container session pool in `madar-gitops`: Hyper-V isolation, `readySessionInstances` 5, `maxConcurrentSessions` 30, timed lifecycle with `cooldownPeriodInSeconds` 900, egress disabled. Madar's managed identity gets *Azure ContainerApps Session Executor* on the pool only. One session per project; the session identifier is the project id.
- **Rationale**: Ready sessions start in about a second, each in its own Hyper-V sandbox, billed only while they exist; the pool deletes idle sessions itself. The role lets Madar use sessions, not manage Azure.
- **Alternatives considered**: One VM per builder (minutes to start, idle cost, patching); one container app per project (20–60 s cold start, hundreds of apps); AKS with Kata containers (same isolation, much more to run); WebContainers (JavaScript servers only, commercial licence).
- **To confirm at implementation**: the exact name of the egress setting in the `Microsoft.App/sessionPools` API version used (`sessionNetworkConfiguration`), and the dedicated-plan billing of custom container pools on a small pool.

## R4. Running the whole app: what runs in the session

- **Decision**: The session image is a *preview runner* released with the template: the ASP.NET runtime, PostgreSQL, and a small agent that accepts an app's *server package* and starts it. The server package is the API published by the app's pipeline (framework-dependent) together with the template's `PreviewHost`, which replaces sign-in with a labelled preview person and seeds sample data. Madar sends the package for the commit being previewed; the runner starts the API against its own empty local database, migrates it and seeds it. Screens still come from the browser bundle (R1), which calls the session through the preview host (R5) instead of the temporary in-memory API.
- **Rationale**: A prebuilt package starts in about two seconds; building a solution inside the session would take 20–40 s and need the SDK. A database inside the session needs no network at all and dies with the session, so preview data can never reach test or production. `PreviewHost` is a separate project that the production image never includes, so preview sign-in can't be switched on in test or production.
- **Alternatives considered**: `dotnet watch` in the session (needs the SDK, slow cold start; server changes are rarer than screen changes); one shared preview database server with a schema per project (needs network from the session); sample data kept across sessions (export and import through Madar; deferred, see note).
- **Note for the spec**: sample data starts fresh each time a released preview comes back. The spec's assumption ("kept for the project") becomes "reset when the preview is released"; to be confirmed by the owner with the plan.

## R5. The preview's own web address

- **Decision**: A second container app, `ca-madar-preview`, runs the same Madar image with the `preview-host` command, on its own host name. It serves the preview frame and relays `/p/{ticket}/api/*` to the project's session. Madar's main policy allows framing only that host; the frame keeps `sandbox="allow-scripts allow-forms"` (no same-origin), and its policy allows `connect-src 'self'`, nothing else. A *preview ticket* (256 random bits, stored hashed, 30 minutes, tied to one person and one project) is put in the frame's address by Madar; every relayed request checks the ticket and that the person may still see the project (`ProjectsVisibleTo`, cached 60 seconds).
- **Rationale**: Madar's sign-in lives in browser storage of Madar's origin; a different origin, and the sandbox's opaque origin inside it, can't read it. Tickets in the address avoid cookies, which browsers block in cross-site frames. No signing key is needed, so no new secret. Reusing the image follows the `provision-databases` pattern: no new project.
- **Finding**: `azurecontainerapps.io` is not on the Public Suffix List, so Madar and the preview host count as the same *site* for browsers, though they are different *origins*. Madar uses no cookie for sign-in, so this doesn't weaken the protection; a custom domain for the preview host can come later.
- **Alternatives considered**: Keeping the frame on Madar's origin and only opening `connect-src` (generated code would still be served by Madar's origin, against the owner's decision); a signed token (needs a signing key to store and rotate); cookies (blocked in cross-site frames).

## R6. Local development

- **Decision**: `IPreviewSessions` has two implementations, as `IRepositories` does: `AzureSessions` (the pool) and `LocalSessions` (the same runner image in the local container runtime, Development only, labelled). Aspire runs the preview host as a second resource on its own port.
- **Rationale**: Same shape as the builder's Local DevOps; works without Azure.

## R7. Cost and approval

- **Decision**: Phase A (R1) needs nothing new in Azure. Phase B (R2) adds a Storage account (pennies a month). Phase C (R3–R5) adds the session pool and a second container app. Nothing in Phase B or C is created before the owner approves it.
- **Rationale**: The owner's standing rule on paid resources and FR-021.
