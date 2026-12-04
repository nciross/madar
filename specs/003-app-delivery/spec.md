# Feature Specification: App delivery

**Feature Branch**: `003-app-delivery`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "App delivery: each app Madar builds lives in its own Azure DevOps project, separate from Madar's own. When the owner has finished building, they click Deploy: the app goes to test. After trying it, they click Publish: the same version goes to production. Only the owner and the colleagues the project is shared with can open the deployed app; sharing in Madar updates who can sign in. People who are not administrators see only the chat and the preview, not code or pipelines."

## Decisions from the owner

- One Azure DevOps project per app, named after it, holding its code repository, GitOps repository, board and pipelines. Madar's own project holds only Madar.
- Deploy puts the app in test. Publish promotes the version running in test to production.
- Test and production open only for the app's owner and the people it is shared with in Madar.
- The builder stays simple: chat and preview. Code, board and pipelines are for administrators.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - An app has a place of its own (Priority: P1)

An employee creates an app and starts building. Madar creates a project for that app alone, with its two repositories, its board and its pipelines, from the same template as every other app. Nothing about the app appears in Madar's own project.

**Why this priority**: Every other step writes to these places. Mixing apps with Madar, or with each other, mixes their permissions and their history.

**Independent Test**: Create two apps and build each once. Each has its own project with exactly its two repositories, its own work items and its own pipelines; Madar's project is unchanged.

**Acceptance Scenarios**:

1. **Given** a new app, **When** its first build starts, **Then** a project named after the app exists with a code repository, a GitOps repository, a board and two pipelines, all generated from the current template.
2. **Given** an app whose project already exists, **When** a build starts again, **Then** nothing is created twice.
3. **Given** two apps, **When** each is built, **Then** neither app's work items, pull requests or pipelines appear in the other's project or in Madar's.

---

### User Story 2 - Deploy to test, then publish (Priority: P1)

When the owner is happy with the preview, they click Deploy. A few minutes later the app runs in test at its own address. After trying it, they click Publish, and the same version runs in production at its production address.

**Why this priority**: Building has no value until people can use the app.

**Independent Test**: Build an app, Deploy, open the test address and sign in; Publish, open the production address and sign in. Both show the same version.

**Acceptance Scenarios**:

1. **Given** a built version, **When** the owner clicks Deploy, **Then** that version runs in test, and the builder shows its address and status.
2. **Given** a version running in test, **When** the owner clicks Publish, **Then** exactly that version runs in production; a version never reaches production without having run in test first.
3. **Given** a deployment or publication in progress, **When** the owner opens the builder, **Then** they see it in progress, and after it ends, whether it succeeded.
4. **Given** someone who is not the owner, **When** they try to deploy or publish, **Then** they cannot.

---

### User Story 3 - Only the right people can open the app (Priority: P1)

The owner shares the project with colleagues in Madar. Those colleagues can sign in to the deployed app, in test and in production. When the owner stops sharing with someone, that person can no longer sign in.

**Why this priority**: An app may hold company data; access must follow the owner's decision.

**Independent Test**: Deploy an app. A colleague it is not shared with is refused at sign-in. Share it: they can sign in. Stop sharing: they are refused again.

**Acceptance Scenarios**:

1. **Given** a deployed app, **When** someone it is not shared with signs in, **Then** they are refused.
2. **Given** a deployed app, **When** the owner shares it with a colleague, **Then** that colleague can sign in to test and production within a few minutes.
3. **Given** a colleague with access, **When** the owner stops sharing with them, **Then** they can no longer sign in within a few minutes.

---

### User Story 4 - A simple builder (Priority: P2)

An employee who is not an administrator sees the chat and the preview, the progress of their tasks, and Deploy and Publish. They do not see repository files, commits, the board or pipelines. Administrators still see everything, in Madar and in Azure DevOps.

**Why this priority**: Most employees are not developers; technical views distract them.

**Independent Test**: Open the same app's builder as its owner without the administrator role, then with it.

**Acceptance Scenarios**:

1. **Given** a person without the administrator role, **When** they open the builder, **Then** they see only chat, preview, task progress, Deploy and Publish.
2. **Given** the same person, **When** they request files, commits, work items or pipeline runs directly from the API, **Then** they are refused.
3. **Given** an administrator, **When** they open the builder, **Then** they also see code, board and pipelines, with links to Azure DevOps.

### Edge Cases

- Two apps whose names produce the same project name: the second gets a unique name, as slugs already do.
- A project name Azure DevOps refuses or already holds from elsewhere: Madar stops with a clear message and changes nothing else.
- Deploy while a deployment is still running: refused until it ends.
- Publish when nothing runs in test, or when the test deployment failed: refused.
- A deployment fails: the previous version keeps running, and the builder says what failed.
- A colleague is shared with before they have ever signed in to Madar: sharing already requires them to have signed in, so this cannot happen.
- The owner deletes or unshares while a colleague is signed in: their next sign-in is refused; an open session may last until its token expires.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Madar MUST create one Azure DevOps project per app, named after the app's slug, on the app's first build, and MUST NOT create app repositories, work items or pipelines in Madar's own project.
- **FR-002**: Each app project MUST contain the code repository, the GitOps repository, a board and the two pipelines, generated from the current template, with the same branch rules as today.
- **FR-003**: The app's pipelines MUST be able to publish images and deploy to test and production with the platform's shared, secretless connections and settings, without anyone configuring them by hand.
- **FR-004**: Only the owner MUST be able to Deploy and Publish.
- **FR-005**: Deploy MUST put a chosen built version in test, through a pull request in the app's GitOps repository linked to a work item.
- **FR-006**: Publish MUST put the version currently running in test into production, the same way, and MUST refuse when nothing has succeeded in test.
- **FR-007**: The builder MUST show, for test and production, the version, its status and the address.
- **FR-008**: Signing in to a deployed app MUST be limited to its owner and the people it is shared with, in test and production.
- **FR-009**: Sharing and unsharing in Madar MUST update who can sign in to the deployed app, within 5 minutes, without an administrator.
- **FR-010**: Access MUST be decided on the person's directory identity, never on an email.
- **FR-011**: Madar MUST NOT hold a permission that lets it grant arbitrary roles, or change arbitrary groups or applications, in the directory. It may only manage the access groups it created.
- **FR-012**: People without the administrator role MUST see only chat, preview, task progress, Deploy and Publish in the builder; the API MUST refuse them files, commits, work items and pipeline runs.
- **FR-013**: Every deployment and publication MUST be recorded: who, which version, where, when, and the result.
- **FR-014**: Nothing in this feature may use a password, key or other secret; Azure DevOps stays the system of record.

### Key Entities

- **App project**: the Azure DevOps project of one app: its repositories, board and pipelines. One per Madar project.
- **Environment**: test or production. Each has a version, a status and an address.
- **Access group**: the directory group of one app. Its members are the owner and the people the project is shared with. It decides who can sign in to the app in every environment.
- **Release**: one Deploy or Publish: version, environment, who asked, when and the result.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An owner goes from a finished build to an app running in test in under 15 minutes, with one click and no technical step.
- **SC-002**: Publishing a tested version takes one click and under 15 minutes.
- **SC-003**: 100% of sign-ins by people the app is not shared with are refused; sharing or unsharing takes effect within 5 minutes.
- **SC-004**: No app's repositories, work items or pipelines appear outside its own project.
- **SC-005**: A person without the administrator role finds no repository file, commit, work item or pipeline run in the builder or the API.

## Assumptions

- Task progress stays visible to the owner, in the chat, as a list of steps and their state; the board itself is for administrators. The owner listed code and pipelines; the board is treated the same way for simplicity.
- Test and production of one app share its access group: the same people can open both.
- Production runs in the same shared platform as test, in its own resource group and database schema, as Madar's production already does.
- Madar's sign-in role `Madar.Admin` is the administrator role; it is still assigned in Entra by a person, never by Madar.
- The free Azure DevOps tier (one agent) is enough; deployments queue behind builds.
- The Azure resources were removed on 2026-12-03 to stop costs; testing against Azure requires redeploying the platform first.
