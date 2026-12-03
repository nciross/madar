# Feature Specification: Builder

## User story

As an employee, I describe what I want in a chat and watch my app change beside it. I can see its code, its tasks and board, and its pipelines, and put it live, without any technical setup.

## Requirements

- **FR-001**: Each project has a builder page: chat on one side; Preview, Code, Board and Pipelines on the other.
- **FR-002**: A message becomes a short plan and tasks. Each task is a work item, implemented one at a time, each through its own pull request that closes it. The next task starts after the previous pull request is merged.
- **FR-003**: The preview shows the app's interface, rebuilt after each change. It runs in a sandbox with no network, no Madar sign-in and no Azure access, using temporary data.
- **FR-004**: The code view lists the repository's files and commits, read only.
- **FR-005**: The board shows work items by state, and links to Azure DevOps when connected.
- **FR-006**: Pipelines show recent runs, and link to Azure DevOps when connected.
- **FR-007**: The owner can deploy a version through the GitOps repository.
- **FR-008**: Only the owner can ask for changes or deploy. People it is shared with can look.
- **FR-009**: The agent may write only application source and tests. It can never change pipelines, infrastructure, dependencies, project files, agent instructions or security settings.
- **FR-010**: Every run records who asked, what was asked, the model, the tokens used and the result.
- **FR-011**: Without a connection, Madar says so. It never shows invented runs, deployments or results.

## Out of scope

Editing code by hand in the browser. The n8n-style agent editor.
