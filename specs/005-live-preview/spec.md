# Feature Specification: Live preview, always available

**Feature Branch**: `005-live-preview`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Live preview, always available, as in Lovable: while an employee builds an app in Madar's studio, the running app is always visible beside the chat, without deploying anything. It appears as soon as the AI writes the first files and updates within about a second of each change, including while a task is still in progress, not only after its pull request is merged. Opening any project shows its last version immediately (saved build and a screenshot that also serves as the project card's picture), never a blank wait. The preview runs the whole app (web interface, API and sample data), not only the interface. Up to about a hundred employees may build at the same time; nothing is paid per person, and an idle preview is released after some minutes and comes back on the next open. Deploying to test and going live happen only when the owner clicks Deploy and then Publish (feature 003-app-delivery); the preview never deploys anything and never touches test or production data."

## Decisions from the owner

- The preview behaves like Lovable's: always there beside the chat, following the AI's work as it happens, with no deployment.
- The preview runs the whole app, not only its screens.
- Deploying and going live happen only through the Deploy and Publish buttons of feature 003. The preview is never a deployment.
- Proposed by Claude and agreed in principle: an instant preview of the screens in the employee's own browser, plus a pool of ready, isolated sandboxes for the whole app.
- Each preview has its own web address, separate from Madar's, and reaches only its own server side (2026-12-04).
- The sandbox pool starts with 5 kept ready and at most 30 at once, then is resized from the measured cost (2026-12-04).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Watch the app appear while the AI builds it (Priority: P1)

An employee describes what they want. As the AI writes the first screens, the preview beside the chat shows them, and each further change shows within about a second, while the task is still running. The employee doesn't wait for a task to finish, a pull request to merge or anything to deploy.

**Why this priority**: Seeing the app take shape is what makes building by conversation work. Today the preview shows only finished work, so the employee waits without feedback.

**Independent Test**: Start building a new app and watch the preview without touching anything. The first screen appears before the first task ends, and a change the AI makes appears within about a second.

**Acceptance Scenarios**:

1. **Given** a new app with no code yet, **When** the AI writes its first screen, **Then** the preview shows that screen before the task ends.
2. **Given** an open preview, **When** the AI changes a file, **Then** the preview shows the change within about a second, without reloading the studio and without losing the page the employee was on, where possible.
3. **Given** a change that breaks the app, **When** the preview can't show it, **Then** the preview keeps the last working version, shows what went wrong in plain words, and offers to ask the AI to fix it.
4. **Given** a task in progress, **When** it ends, **Then** the preview shows exactly the version that was merged.

---

### User Story 2 - Open any project and see it at once (Priority: P1)

An employee opens one of their projects, or one shared with them. The last version appears immediately, never a blank screen or a spinner while something starts. In the project list, each card shows a picture of the app as it last looked.

**Why this priority**: People come back to their projects many times. A wait at every open makes Madar feel slow; a picture of each app makes the list easy to read.

**Independent Test**: Close every preview, then open a project that was built earlier: something useful shows at once. The project list shows each app's picture.

**Acceptance Scenarios**:

1. **Given** a project with at least one merged version, **When** someone allowed to see it opens the studio, **Then** the last version's screens show at once, with no build step first.
2. **Given** a project with at least one merged version, **When** the project list shows its card, **Then** the card shows a picture of that version.
3. **Given** a project with no version yet, **When** it is opened, **Then** the preview says nothing is built yet, and the card keeps its logo.

---

### User Story 3 - Use the whole app, data included (Priority: P2)

In the preview, the employee doesn't only look at screens: they add a record, search, open a detail page, and the app answers as it would once deployed, with sample data. The data belongs to this preview alone and never to test or production.

**Why this priority**: An app that can't save or load data can't be judged. Without this, the employee finds problems only after deploying.

**Independent Test**: In the preview of an app with a form and a list, add an entry: it appears in the list. Reopen the preview later: the sample data is there or has been reset as described, never anyone's real data.

**Acceptance Scenarios**:

1. **Given** an app with a server side, **When** the employee uses a screen that saves or loads data, **Then** it works in the preview with sample data.
2. **Given** an open preview, **When** the employee has used it, **Then** nothing they did appears in the app's test or production data.
3. **Given** an app whose preview has been idle for some minutes, **When** it is opened again, **Then** its screens show at once (Story 2) and the whole app is ready within a few seconds, with the progress shown.
4. **Given** a preview that needs to sign someone in, **When** it runs, **Then** it signs in as a clearly labelled preview person, never with the employee's own identity.

---

### User Story 4 - Safe for everyone, even with a hundred builders (Priority: P1)

Up to about a hundred employees build at the same time. Each preview is cut off from Madar, from other projects, from company data and from the internet, so code the AI wrote can't do harm. Only the owner and the colleagues the project is shared with can see its preview.

**Why this priority**: The preview runs code nobody has reviewed yet. Madar's security and its cost must not depend on that code being correct.

**Independent Test**: Build an app whose code tries to read Madar's sign-in, call Madar's API, reach the internet and reach another project's preview: every attempt fails. A colleague the project isn't shared with can't open its preview.

**Acceptance Scenarios**:

1. **Given** preview code that tries to read the employee's Madar sign-in, **When** it runs, **Then** it can't.
2. **Given** preview code that tries to reach the internet, Madar's data or another project, **When** it runs, **Then** the attempt fails.
3. **Given** a project not shared with someone, **When** they ask for its preview by address, **Then** they get the same answer as for a project that doesn't exist.
4. **Given** more people building at once than there are ready sandboxes, **When** another one opens a preview, **Then** they still see the screens at once (Stories 1 and 2), and the studio says plainly that the whole app is waiting for a free place.
5. **Given** a preview nobody has used for some minutes, **When** that time passes, **Then** its place is released for someone else.

### Edge Cases

- The AI writes a file that doesn't compile: the preview keeps the last working version and shows the error (Story 1, scenario 3).
- Two colleagues watch the same project's preview: both see the same version and the same sample data.
- The project is unshared from someone while they watch its preview: their preview stops at the next change or within a minute, whichever comes first.
- The project is deleted: its preview, saved versions and picture go with it.
- An app has no server side: the preview needs no sandbox; the screens are the whole app.
- Generated code runs forever or uses a lot of memory: the preview is stopped, the employee is told why, and other previews aren't slowed.
- The local development mode (folders instead of Azure DevOps) also has a preview, labelled as local, as today.
- The screenshot for the card can't be taken: the card keeps its logo.

## Requirements *(mandatory)*

### Functional Requirements

**Following the work**

- **FR-001**: The studio MUST show the app's preview beside the chat for everyone who may see the project, on a phone as on a wide screen.
- **FR-002**: The preview MUST follow the files the AI writes during a task, not only merged versions, and show each change within about a second where the change doesn't need the server side.
- **FR-003**: When a change can't be shown, the preview MUST keep the last working version and say what went wrong in plain words, with a way to ask the AI to fix it.
- **FR-004**: When a task ends, the preview MUST show exactly the merged version.

**Opening at once**

- **FR-005**: For each merged version, Madar MUST keep a ready-to-show copy of the app's screens, so that opening a project shows it without building anything first.
- **FR-006**: For each merged version, Madar MUST keep a picture of the app's first screen and show it on the project's card. When there is no picture, the card shows the project's logo.
- **FR-007**: The saved copies and pictures MUST be visible only to people who may see the project.

**The whole app**

- **FR-008**: The preview MUST run the app's server side with sample data, so that screens that save or load data work.
- **FR-009**: Preview data MUST be separate for each project and MUST never be the app's test or production data.
- **FR-010**: Sample data MUST be generated for the preview and MUST NOT be presented as real.
- **FR-011**: In the preview, the app MUST sign in as a labelled preview person, never with the employee's own identity or credentials.
- **FR-012**: A preview unused for a set number of minutes MUST be released, and MUST come back on the next open, showing the screens at once and the whole app within a few seconds, with progress shown.

**Isolation and access**

- **FR-013**: Preview code MUST NOT be able to read or use the employee's Madar sign-in. Each preview MUST be served from its own web address, separate from Madar's, and MUST be able to reach only its own server side. This replaces the rule that the preview has no network at all; the rule's new wording and its reason go into the project's rules in the same change.
- **FR-014**: Preview code MUST have no platform credentials and no secret, and MUST NOT reach the internet, Madar's data, the company's data or another project's preview.
- **FR-015**: Only the project's owner and the people it is shared with MUST be able to see its preview. Anyone else MUST get the same answer as for a project that doesn't exist.
- **FR-016**: A preview that runs too long or uses too much MUST be stopped without slowing other previews, and the employee MUST be told why.
- **FR-017**: Text typed by employees MUST NOT go into generated code, as for every build.

**Capacity and cost**

- **FR-018**: The preview MUST work for about a hundred employees building at the same time. Nothing MUST be reserved or paid per employee.
- **FR-019**: When every sandbox is in use, the studio MUST still show the screens at once and say plainly that the whole app is waiting for a free place.
- **FR-020**: Administrators MUST be able to see how many previews are running and the limit. The pool starts with 5 sandboxes kept ready and at most 30 running at once; administrators can change both after measuring the real cost.
- **FR-021**: No new paid Azure resource for the preview MUST be created before the owner approves it.

**Boundaries with deployment**

- **FR-022**: The preview MUST NOT deploy anything. Test and production change only through Deploy and Publish (feature 003).
- **FR-023**: Every change the preview shows MUST come from the project's repositories or from the task in progress, so that what is deployed later is what was previewed.

### Key Entities

- **Preview**: what a project shows beside the chat: the version shown, whether the server side is running, and for whom.
- **Saved version**: a ready-to-show copy of the screens of one merged version of a project, with its picture.
- **Sandbox**: an isolated place where one project's whole app runs, from a pool of places kept ready, released when idle.
- **Sample data**: the data an app uses in its preview, separate for each project, never real.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: When building a new app, the first screen appears in the preview before the first task ends, in 9 cases out of 10.
- **SC-002**: A change to the screens shows in the preview within 2 seconds of the AI writing it, in 9 cases out of 10.
- **SC-003**: Opening a project with a merged version shows its screens within 1 second.
- **SC-004**: The whole app, data included, is usable within 10 seconds of opening a preview that was released, when a place is free.
- **SC-005**: With 100 people building at the same time, every one of them sees their screens at once, and the monthly cost stays within the limit the owner approved.
- **SC-006**: In security tests, preview code reaches none of these: Madar's sign-in, the internet, Madar's data, another project.
- **SC-007**: No employee needs to deploy to try their app: in a test with employees, each completes add, list and search in the preview without help.

## Assumptions

- The app template decides what an app's server side and sample data look like; the preview runs what the template generates and adds nothing of its own.
- Generated apps stay simple, as the brief says, so starting one in a ready sandbox is fast.
- Most of the hundred employees don't build at the same moment; the pool is sized for those who do, and the screens-only preview covers the rest.
- Preview data starts fresh each time a released preview comes back, and when the project's data model changes; keeping it across releases may come later (agreed with the owner on 2026-12-04).
- A preview is released after 15 minutes without use, a default administrators can change.
- The preview of work in progress shows the task's own changes. It doesn't need a pull request to exist.
- The local development mode keeps working without Azure; there, the whole-app preview may run on the developer's machine.
- Madar's Azure resources are currently deleted; this feature is planned now and built when they are recreated.

## Dependencies

- Feature 002 (builder): the chat, the studio and the tasks the preview follows.
- Feature 003 (app delivery): Deploy and Publish, the only way to test and production.
- The app template, which must produce an app that can start fast with sample data.
