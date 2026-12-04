# Data model: Live preview, always available

All new tables live in Madar's schema. Every query goes through `ProjectsVisibleTo`.

## BuildRun (changed)

| Field | Type | Rule |
|---|---|---|
| `PreviewBranch` | text, nullable, ≤ 200 | The task branch being written; null outside a task |
| `PreviewCommit` | text, nullable, 40 | Last commit pushed to that branch |

Set by `BuildExecutor` after each commit to a task branch (first attempt and repairs); cleared when the task ends. Migration: two nullable columns, compatible with the previous version.

## PreviewVersion (new)

A saved, ready-to-show version of a project.

| Field | Type | Rule |
|---|---|---|
| `Id` | uuid | |
| `ProjectId` | uuid | Required; deleted with the project |
| `Commit` | text, 40 | Required; unique per project |
| `Kind` | `Merged` \| `Task` | `Task` versions are kept only while their run is active |
| `State` | `Pending` \| `Ready` \| `Failed` | Pending until the pipeline artifact is stored |
| `ScreensBlob` | text, nullable | Path of the screens bundle in Blob Storage |
| `PictureBlob` | text, nullable | Path of the 390×844 picture |
| `ServerBlob` | text, nullable | Path of the server package (Phase C) |
| `Error` | text, nullable, ≤ 500 | Plain-words reason when `Failed` |
| `CreatedAt` | timestamptz | |

Transitions: `Pending → Ready` when the artifact is stored; `Pending → Failed` when the pipeline failed or the artifact is missing after 30 minutes. Retention: the 3 most recent `Merged` versions per project; older ones and their blobs are deleted.

## Project (changed, read side only)

`ProjectDto` gains `PictureUrl` (nullable): the picture of the latest `Ready` merged version, else null and the card shows the logo (FR-006).

## PreviewSession (new, Phase C)

What Madar knows of a project's session, for the studio and for administrators.

| Field | Type | Rule |
|---|---|---|
| `ProjectId` | uuid | Primary key: one session per project |
| `Commit` | text, 40 | Server package running |
| `State` | `Starting` \| `Ready` \| `Waiting` \| `Failed` \| `Released` | `Waiting` when the pool is full (FR-019) |
| `StartedAt`, `LastUsedAt` | timestamptz | `LastUsedAt` updated by the preview host at most once a minute |
| `Error` | text, nullable, ≤ 500 | Plain words, e.g. stopped for using too much memory (FR-016) |

A session not used for 15 minutes is `Released` (the pool deletes it; Madar mirrors it on next use).

## PreviewTicket (new, Phase C)

| Field | Type | Rule |
|---|---|---|
| `Hash` | bytea, 32 | SHA-256 of the 256-bit random ticket; primary key; the ticket itself is never stored |
| `ProjectId` | uuid | |
| `UserId` | text | Entra object id from `ICurrentUser` |
| `ExpiresAt` | timestamptz | 30 minutes after issue |

Expired tickets are removed by the worker every hour.

## Settings (platform settings, append-only)

| Key | Default | Note |
|---|---|---|
| `Preview:IdleMinutes` | 15 | Shown to administrators; the pool's own cooldown is set in `madar-gitops` to match |
| `Preview:PollSeconds` | 1 while a run is active, 15 otherwise | |

The pool size (5 ready, 30 at most) lives in `madar-gitops`; Madar reads the pool's counts to show them (FR-020) and never changes the pool itself.
