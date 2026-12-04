# Feature Specification: Agent builder, like n8n

**Feature Branch**: `007-agent-workflows`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Agent builder like n8n: an employee builds an agent in Madar as a visual workflow of steps connected on a canvas: a trigger (by hand or a form, a schedule, an incoming call), then steps such as an AI step, a condition, a loop, waiting for a person's approval, reading or writing the agent's own data, sending an email or a Teams message, or calling an approved company service. The employee describes the agent in the chat and the AI draws the workflow; the employee can also add, move, connect and configure steps by hand, and both stay in sync. A test run shows each step's input and output on the canvas, step by step, like n8n. Every run is kept in a history with its steps, inputs, outputs and errors. The agent is a project like an app: owner, sharing, the same two repositories (the workflow is a versioned file in the code repository), board and pipelines, Deploy to test then Publish to production, cost simulation. It runs on Madar's own stack, not n8n itself. Agents saved by the guided idea flow open in this builder."

## Decisions from the owner

- Agents are built like in n8n: a visual workflow of connected steps, on a canvas.
- The chat and the canvas build the same workflow: the AI draws it from a description, and the employee can change it by hand.
- An agent is a project like an app: owner, sharing, two repositories, board, pipelines, Deploy then Publish, cost simulation.
- Madar doesn't embed n8n itself: it would add another technology stack, and its licence would need checking. The product brief's proposal (a versioned workflow file, run by an engine that the template provides) is the direction; this spec settles the open question "what runs an agent's workflow?" in that sense.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Describe an agent and see its workflow drawn (Priority: P1)

An employee opens an agent project (new, or saved by the guided idea flow) and writes: "every Monday, read last week's support requests, summarise them, and send the summary to my team in Teams". The AI draws the workflow on the canvas: a weekly trigger, a step that reads the requests, an AI step that summarises, a step that sends the Teams message. The employee sees each step with its name and what it does.

**Why this priority**: This is how most employees will start. A blank canvas is hard; a drawn workflow they can adjust is not.

**Independent Test**: Describe an agent with a trigger and three steps in the chat. The canvas shows the trigger and the three steps, connected in order, each configured from the description.

**Acceptance Scenarios**:

1. **Given** an agent project with no workflow, **When** the employee describes the agent in the chat, **Then** the canvas shows a trigger and connected steps that match the description, within the same time as an app's first plan.
2. **Given** a drawn workflow, **When** the employee asks in the chat for a change ("also email it to me"), **Then** the canvas shows the change and nothing else moves.
3. **Given** an agent saved by the guided idea flow (feature 004), **When** its owner opens it, **Then** the builder starts from its saved summary.
4. **Given** a description that needs a service no administrator has approved, **When** the AI draws the workflow, **Then** that step is shown as not available, with who to ask, and the rest of the workflow is still drawn.

---

### User Story 2 - Change the workflow by hand (Priority: P1)

The employee drags a new step from the palette, connects it, opens it and fills its settings in a form. They move steps, remove one, add a condition with two branches. Back in the chat, the AI knows about every change.

**Why this priority**: People who know what they want must not have to explain it to the AI. The canvas is the source of truth; the chat is a way to edit it.

**Independent Test**: Add a condition by hand with two branches, each sending a different message. Then ask the AI to rename a step: the hand-made condition is still there, unchanged.

**Acceptance Scenarios**:

1. **Given** the canvas, **When** the employee adds, moves, connects, disconnects, configures or removes a step, **Then** the change is kept, and the chat's next answer takes it into account.
2. **Given** a step with a missing or invalid setting, **When** it is shown, **Then** it is marked with what is missing, and the workflow can't be published until it is fixed; it can still be saved.
3. **Given** a change by hand, **When** the employee undoes it, **Then** the workflow returns to its previous state.
4. **Given** a phone, **When** the employee opens the builder, **Then** they can see the workflow as a readable list of steps, run it and see its runs; editing the canvas by hand may need a wider screen.

---

### User Story 3 - Test run, step by step (Priority: P1)

The employee clicks Test. The workflow runs once with sample or chosen input. On the canvas, each step lights up in turn, shows whether it succeeded, and opening it shows exactly what came in and what went out. A failed step shows its error in plain words, with a way to ask the AI to fix it.

**Why this priority**: An agent can't be trusted without seeing what each step really does with real-looking data.

**Independent Test**: Run a three-step workflow whose second step fails. The first step shows its input and output, the second shows its error, the third shows it didn't run.

**Acceptance Scenarios**:

1. **Given** a workflow, **When** the employee runs a test, **Then** each step shows its state (waiting, running, succeeded, failed, skipped) as the run goes, and its input and output once it has run.
2. **Given** a test run, **When** a step sends an email, a Teams message or calls a company service, **Then** the test sends nothing outside: it shows what would have been sent, unless the employee explicitly chooses to send for real to themselves.
3. **Given** a failed step, **When** the employee asks the AI to fix it, **Then** the AI proposes a change on the canvas, which the employee can accept or reject.
4. **Given** an AI step, **When** it runs in a test, **Then** it shows what it was asked, what it answered, and its cost.

---

### User Story 4 - Deploy, publish and watch the runs (Priority: P2)

When the workflow works, the owner clicks Deploy: the agent runs in test, on its trigger. After checking, they click Publish: the same version runs in production. Every run, in test and in production, is kept in a history: when, what started it, each step with its input, output and error.

**Why this priority**: An agent only brings value once it runs on its own, and someone must be able to see what it did.

**Independent Test**: Deploy an agent with a schedule, let it run twice in test, then Publish. The history shows the two test runs with their steps, then the production runs.

**Acceptance Scenarios**:

1. **Given** a valid workflow, **When** the owner clicks Deploy then Publish, **Then** it runs in test then in production as in feature 003, and the version that runs is the version that was tested.
2. **Given** a running agent, **When** its trigger fires, **Then** a run is added to the history with every step's input, output, duration and error.
3. **Given** a step waiting for a person's approval, **When** the person approves or refuses, **Then** the run continues on the matching branch; when nobody answers in the set time, it takes the branch set for that case.
4. **Given** a run history, **When** someone opens a run, **Then** they see it on the canvas exactly as in a test run.

---

### User Story 5 - Safe by design (Priority: P1)

An agent acts on its own, possibly at night, with company data. It can only do what its steps allow, with its own identity, through services administrators approved, and only the people the project is shared with can run it or see its runs.

**Why this priority**: An agent that can act as its creator, or call anything, would be a door into the company.

**Independent Test**: Build an agent that tries to call a service not on the approved list, to act as the employee and to read another agent's data: each attempt is refused. A colleague the agent isn't shared with can't run it or see its runs.

**Acceptance Scenarios**:

1. **Given** a running agent, **When** it acts, **Then** it acts with its own identity, never the employee's.
2. **Given** a step calling a service, **When** the service isn't approved by administrators, **Then** the step can't be published and the call is refused at run time.
3. **Given** a workflow file, **When** it is saved, **Then** it contains no secret; connections are named and resolved at run time.
4. **Given** someone the agent isn't shared with, **When** they try to run it, see its runs or edit it, **Then** they get the same answer as for an agent that doesn't exist.
5. **Given** an agent, **When** it runs, **Then** it can't change its own permissions, its approved services or who it is shared with.

### Edge Cases

- A loop that never ends, or a run that takes too long: the run is stopped at a limit, marked as stopped, and the owner is told.
- Two triggers fire at once: both runs happen, each in the history; an agent can be set to run one at a time.
- A service is removed from the approved list while an agent uses it: the step fails at run time with a clear message, and the owner is told.
- The workflow is changed while a run is in progress: the run finishes with the version it started with.
- An AI step answers in an unexpected shape: the step fails with the answer shown, rather than passing bad data on.
- An incoming call trigger receives a call from someone not allowed: it is refused and not counted as a run.
- An approval request goes to someone who has left: it follows the timeout branch.
- A run's input contains personal data: it is kept in the history only as long as the retention period, then removed.

## Requirements *(mandatory)*

### Functional Requirements

**The workflow**

- **FR-001**: An agent MUST be a workflow of one trigger and connected steps, shown on a canvas, with branches and loops.
- **FR-002**: Triggers MUST include: run by hand, a form, a schedule, and an incoming call from an allowed caller.
- **FR-003**: Steps MUST include: AI step, condition, loop, wait for a person's approval, read or write the agent's own data, send an email, send a Teams message, call an approved company service.
- **FR-004**: The workflow MUST be stored as a versioned file in the agent's code repository; every change the employee keeps MUST become a new version there, so the history is in Azure DevOps.
- **FR-005**: The workflow file MUST NOT contain secrets. Connections MUST be referred to by name and resolved at run time with the agent's own identity or a secret kept in the vault.

**Building it**

- **FR-006**: The employee MUST be able to describe the agent in the chat and get the workflow drawn, and to ask for changes in the chat.
- **FR-007**: The employee MUST be able to add, move, connect, disconnect, configure, remove and undo steps by hand, each step's settings in a form.
- **FR-008**: The chat and the canvas MUST always show the same workflow; the AI MUST take hand-made changes into account.
- **FR-009**: Invalid or incomplete steps MUST be marked with what is missing; a workflow with one MUST be savable but not deployable.
- **FR-010**: The AI step's instructions MUST be written by the agent's owner. [NEEDS CLARIFICATION: Madar's rules say employee-typed text never goes into agent instructions, to keep anyone's words from steering the platform's own AI. An agent's AI step needs instructions, and its owner is the one who knows them. Proposed: allow the owner's instructions in their own agent's AI steps only, kept as data in the workflow (never in generated code or pipelines), shown to anyone who can see the agent, and with the agent limited to its own steps and approved services whatever the instructions say. Do you accept this exception?]

**Running it**

- **FR-011**: A test run MUST show each step's state, input and output on the canvas as the run goes.
- **FR-012**: A test run MUST NOT send anything outside Madar (email, message, call to a service that changes something) unless the employee explicitly chooses to send to themselves; it MUST show what would have been sent.
- **FR-013**: Deploy and Publish MUST work as for apps (feature 003): test first, then the same version in production.
- **FR-014**: Every run, in test and production, MUST be kept with its trigger, start, end, and each step's input, output, duration and error, for a retention period administrators set.
- **FR-015**: A run MUST be stopped at a time limit and a step limit, and the owner MUST be told.
- **FR-016**: An approval step MUST name who approves (the owner or people the agent is shared with), how long it waits and which branch to take when nobody answers.
- **FR-017**: The agent's own data MUST be kept in its own space, invisible to other projects.

**Security**

- **FR-018**: An agent MUST act with its own identity, never with the identity of the employee who built it or of the person who triggered it.
- **FR-019**: Only services that administrators have approved MUST be callable; the approval MUST name what the agent may do with each one.
- **FR-020**: Emails and Teams messages MUST be sent from an identity reserved for agents, limited so that it can't send as anyone else.
- **FR-021**: An agent MUST NOT be able to change its own permissions, approved services or sharing.
- **FR-022**: Only the owner and the people the agent is shared with MUST be able to run it, see its runs and edit it; only the owner can deploy and publish it.
- **FR-023**: Employee-typed text MUST NOT go into generated code or pipelines. Within the workflow, it is only allowed where FR-010 allows it.

**Like an app**

- **FR-024**: An agent project MUST have the same owner, sharing, two repositories, board and pipelines as an app, generated from the same template.
- **FR-025**: The cost simulator (feature 006) MUST apply to agents, counting the AI usage of their runs.

### Key Entities

- **Workflow**: an agent's trigger and steps with their connections and settings, versioned in its code repository.
- **Step**: one action in a workflow, of a given kind, with its settings and its connections to other steps.
- **Run**: one execution of a workflow, test or real, with its trigger, version, and each step's input, output, duration and error.
- **Approved service**: a company service administrators allow agents to call, with what is allowed, and how the agent connects to it.
- **Approval request**: a run waiting for a named person's decision, with its deadline and the branch for each answer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An employee who has never built a workflow gets a working agent (trigger and three steps), tested, in under 30 minutes.
- **SC-002**: The workflow drawn from a description needs no change, or one change, in 7 cases out of 10.
- **SC-003**: During a test run, each step's state appears on the canvas within a second of it changing.
- **SC-004**: In security tests, an agent reaches no service outside the approved list, never acts as a person, and is invisible to people it isn't shared with.
- **SC-005**: For any run in the retention period, the owner can say from the screen alone what each step received and did.
- **SC-006**: A test run sends nothing outside Madar unless the employee chose to send to themselves.

## Assumptions

- Run history is kept 90 days by default; administrators can change it.
- A run is stopped after 15 minutes or 1,000 steps by default, excluding time spent waiting for an approval; approvals wait 7 days by default.
- Teams messages go to channels or people chosen by name in the step; the exact way of sending is decided in the plan.
- The first version has the triggers and steps listed above; more kinds of steps come later, each as a change to the template.
- AI steps use the models administrators make available in Azure AI Foundry, as the builder does.
- The canvas is meant for a wide screen; on a phone, the workflow reads as a list of steps (Mobile First applies to reading, running and following runs).
- An agent with no AI step is still an agent; the builder doesn't require one.

## Dependencies

- Feature 002 (builder): the chat, the AI model connection and the studio shell.
- Feature 003 (app delivery): the project per agent, its repositories, Deploy and Publish, sharing as access.
- Feature 004 (guided idea flow): agents saved with their summary.
- Feature 006 (cost simulator): cost of building and running agents.
- The template, which must provide the engine that runs workflows.
