# Plan: Builder

- **Template**: `madar-template` v0.3.0 is embedded as a zip. `TemplateGenerator` applies the same naming rules as `dotnet new`, because the production image has no SDK.
- **DevOps port** (`IDevOps`): repository, commits, pull requests, work items, pipelines, deployment. `AzureDevOps` uses the REST API with the managed identity. `LocalDevOps` uses real git folders on disk, is allowed only in Development, and the interface labels it.
- **Model port** (`IChatModel`): one implementation that calls the Azure AI Foundry chat completions endpoint with the managed identity. Not configured means a clear error.
- **Agent**: plan (JSON: reply and tasks), then one implementation call per task (JSON: file changes). `ChangePolicy` rejects any path outside the allowlist.
- **Runs**: stored in PostgreSQL, claimed by a background worker with a lease, so a restart or a second replica cannot run one twice. One active run per project. The page polls.
- **Preview**: the browser bundles the web sources with esbuild-wasm. The bundle runs in an iframe with `sandbox="allow-scripts"` and its own policy with `connect-src 'none'`. Sign-in is replaced by a stub and the API by an in-memory store.
- **Security**: the main policy gains only `'wasm-unsafe-eval'`.
