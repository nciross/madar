# Contracts: Live preview

All `/api` routes require sign-in and answer 404 for a project the person may not see. None is anonymous.

## Madar API

### `GET /api/projects/{id}/builder/preview/version`

Light, read from the database only. Polled by the studio.

```json
{
  "source": "task",
  "branch": "task/412-add-booking-form",
  "commit": "9f1c…",
  "running": true,
  "saved": { "commit": "4a2e…", "state": "Ready" },
  "server": { "state": "Ready", "commit": "4a2e…", "position": null, "error": null }
}
```

- `source`: `task` while a task branch is being written, else `main`; `commit` is null for `main`.
- `running`: a run is queued or running (the studio then asks every second).
- `saved`: the latest merged `PreviewVersion`, or null (added with T015).
- `server`: the project's `PreviewSession`, or null when no sandbox pool is configured (Phase C).

### `GET /api/projects/{id}/builder/preview?commit={sha}`

Unchanged shape (the `src/web/src` sources). New optional `commit`: reads that commit, which must be the run's `PreviewCommit` or a `PreviewVersion` of the project; any other value answers 404.

### `GET /api/projects/{id}/builder/preview/saved`

The screens bundle of the latest `Ready` merged version, as `text/plain` (Madar's origin never serves it as a script; the studio passes it into the frame), `ETag` = commit, `Cache-Control: private, no-cache`. 404 when there is none. The bundle includes its own styles.

### `GET /api/projects/{id}/builder/picture`

The picture of the latest `Ready` merged version, `image/png`, `ETag` = commit. 404 when there is none.

### `POST /api/projects/{id}/builder/preview/server` (Phase C)

Starts or joins the project's session with the server package of the latest ready merged version, or reports how it is doing. The studio calls it every 5 seconds while the preview is open; each call counts as a use. The frame keeps the ticket it was opened with (`POST /preview/ticket`), so this call issues none.

```json
{ "state": "Starting", "commit": "<sha>", "position": null, "error": null }
```

- `state`: `Unavailable` (no pool, or no version with a server package yet, with `error` saying so), `Starting`, `Ready`, `Waiting` with a `position` when the pool is full, `Failed` with `error` in plain words. A failed version stays failed until a newer one.
- 404 when the person may not see the project. Validator: none (no input besides the route). Rate: one call per person and project every 5 seconds (429 otherwise).
- `GET /preview/version`'s `server` comes from Madar's database only, so polling it never asks the pool for a sandbox.

### `GET /api/admin/previews` (Phase C, `Policies.Admin`)

```json
{ "available": true, "running": 12, "waiting": 2, "ready": 5, "max": 30, "idleMinutes": 15 }
```

`running` and `waiting` come from Madar's `PreviewSession` records; `ready` and `max` from `Preview:ReadySessions` and `Preview:MaxSessions`, which mirror the pool in `madar-gitops`. `available` is false without a pool.

## Preview host (`ca-madar-preview`, `preview-host` command)

No Madar sign-in. Every route under `/p/{ticket}/` checks the ticket (hash, expiry) and that its person may still see its project.

| Route | Does |
|---|---|
| `GET /p/{ticket}/` | The preview frame page; policy `sandbox allow-scripts allow-forms; default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors <madar-host>` |
| `GET /p/{ticket}/frame.js` | The frame runtime |
| `ANY /p/{ticket}/api/*` | Relayed to the project's session; request and response limited to 5 MB and 30 seconds; no headers forwarded except content type and accept |
| anything else | 404 |

Answers to an invalid or expired ticket: 404, the same as for a project that doesn't exist.

## Session runner (inside the pool, reached only through the pool's management endpoint by Madar)

| Route | Does |
|---|---|
| `PUT /package` | Body: the server package (zip, at most 100 MB). Stops any running app, unpacks, migrates a fresh database, seeds sample data, starts. |
| `GET /health` | `{ "state": "Empty" \| "Starting" \| "Ready" \| "Failed", "error": "…" }`; `Empty` before any package, which Madar reads as `Released` |
| `ANY /app/*` | The app's API |

## App pipeline (template `pipelines/ci.yml`)

Publishes one artifact named `preview` per run, from a job that holds no credentials:

| File | Content |
|---|---|
| `screens.js` | Screens bundle in preview mode |
| `picture.png` | 390×844 picture of the first screen |
| `server.zip` | `PreviewHost` published with the API (Phase C) |
| `commit.txt` | The commit built |
