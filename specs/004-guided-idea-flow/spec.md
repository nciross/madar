# Feature Specification: Guided idea flow

**Feature Branch**: `004-guided-idea-flow`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "On the home page an employee writes an idea in their own words and chooses App or Agent, then Start. Madar's AI asks 3 to 6 follow-up questions shaped by the idea, one at a time, each with suggested answers to tap or replace; the employee can skip or go back. Madar then shows a short summary (proposed name, purpose, users, main actions, data) to confirm or correct. Confirming creates the project with that summary as its description; an app opens the builder, which starts building with the live preview, like Lovable; the summary becomes the app's first spec. An agent is saved with its idea, answers and summary until agents have a builder."

## Decisions from the owner

- After "app or agent?", the AI asks the questions, adapted to the idea: between 3 and 6.
- Agents are saved with their answers until agents have their own builder.
- The flow reuses the existing project creation and builder; building starts right after confirming, with the live preview.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - From an idea to a confirmed brief (Priority: P1)

An employee types "let people book the training room and see who else is coming", keeps App, and clicks Start. Madar asks: who books the room, whether a booking needs approval, what to show for each booking. Each question comes with suggested answers to tap, and a field for the employee's own words. After the last question, Madar shows a summary with a proposed name, and the employee confirms it.

**Why this priority**: Most employees cannot describe an app completely at first. Asking the right few questions is what turns an idea into something the builder can build well.

**Independent Test**: Start from an idea, answer the questions with a mix of suggestions and own words, and confirm the summary. The summary reflects every answer and proposes a name.

**Acceptance Scenarios**:

1. **Given** an idea and the App choice, **When** the employee clicks Start, **Then** the first question appears within a few seconds, with 2 to 4 suggested answers and a field for their own answer.
2. **Given** a question, **When** the employee taps a suggestion or writes an answer, **Then** the next question takes it into account.
3. **Given** a question, **When** the employee skips it or goes back, **Then** the flow continues or returns to the previous question with its answer kept.
4. **Given** enough answers (between 3 and 6 questions), **When** the last one is answered, **Then** a summary appears: proposed name, purpose, who uses it, main actions, the information it keeps.
5. **Given** the summary, **When** the employee edits the name or any line and confirms, **Then** the confirmed text is what Madar keeps.

---

### User Story 2 - Building starts at once (Priority: P1)

Confirming the summary of an app creates the project and opens the builder, which starts building from the summary straight away; the conversation shows the plan and the preview fills in as tasks finish.

**Why this priority**: The point of the flow is to reach a working preview without a blank page.

**Independent Test**: Confirm a summary and watch the builder: the run starts without the employee typing anything, and the preview appears when the first task is done.

**Acceptance Scenarios**:

1. **Given** a confirmed app summary, **When** the employee confirms, **Then** the project exists with the summary as its description and the builder opens with a build already running.
2. **Given** that build, **When** it plans, **Then** its first message restates the plan in plain words, and the summary is recorded as the app's first spec.
3. **Given** a builder that fails to start, **When** the employee looks at the builder, **Then** they see why and can try again without losing the summary.

---

### User Story 3 - An agent idea is kept (Priority: P2)

An employee chooses Agent, answers the questions and confirms. The project is created as an agent with its idea, answers and summary, and shows as waiting for the agent builder.

**Why this priority**: Agents are a decided capability whose builder comes later; the idea should not be lost meanwhile.

**Independent Test**: Run the flow with Agent and check the project holds the summary and shows as waiting.

**Acceptance Scenarios**:

1. **Given** the Agent choice, **When** the employee confirms the summary, **Then** an agent project is created with the summary as its description and the answers kept, and no build starts.
2. **Given** that project, **When** anyone who can see it opens it, **Then** it says that agents are waiting for their builder.

---

### User Story 4 - Pick up where you left off (Priority: P3)

An employee closes the page in the middle of the questions. When they come back, the idea is in "Continue building" at the Questions stage, and opening it resumes at the next unanswered question.

**Why this priority**: Answering takes a few minutes and people get interrupted.

**Independent Test**: Answer two questions, reload, and resume.

**Acceptance Scenarios**:

1. **Given** an unfinished flow, **When** the employee returns to the home page, **Then** it appears under Continue building with the Questions stage, and nowhere else.
2. **Given** that item, **When** the employee opens it, **Then** the flow resumes with every earlier answer kept.
3. **Given** an unfinished flow, **When** the employee discards it, **Then** it disappears and nothing else changed.

### Edge Cases

- The model is not configured or not reachable: the employee is told plainly, and can still create the project directly from the idea, as today.
- The idea is too short or unclear ("an app"): the first question asks what it should do, with examples.
- The model proposes a question that only repeats an earlier one, or more than 6: Madar stops at 6 and goes to the summary.
- The employee types something unrelated or abusive: the flow continues to the summary; the text is never executed or put into generated code.
- Two tabs answer the same flow: the last answer saved wins; neither tab loses the flow.
- The proposed name collides with an existing app's resource name: the summary says so and asks for another name before confirming.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The home page MUST let a signed-in employee start a flow from an idea of up to 500 characters and a choice of App or Agent.
- **FR-002**: Madar MUST ask between 3 and 6 questions, each generated from the idea and the earlier answers, one at a time.
- **FR-003**: Each question MUST offer 2 to 4 suggested answers and accept the employee's own answer; the employee MUST be able to skip a question and go back to the previous one.
- **FR-004**: Madar MUST then show a summary with a proposed name, purpose, users, main actions and kept information, which the employee can edit before confirming.
- **FR-005**: Confirming an app MUST create the project with the confirmed summary as its description, open the builder, and start a build without further input.
- **FR-006**: The confirmed summary MUST be recorded as the app's first spec in its repository when the repository is created.
- **FR-007**: Confirming an agent MUST create the agent project with the summary and the answers kept, and MUST NOT start a build.
- **FR-008**: An unfinished flow MUST be saved after each answer, shown only to its author under Continue building at the Questions stage, and resumable or discardable.
- **FR-009**: Only the author MUST be able to see, answer, confirm or discard their flow.
- **FR-010**: Employee-typed text (idea, answers, summary) MUST reach the model only as conversation content, and MUST NOT be placed into generated source code, pipelines or agent instructions by Madar itself.
- **FR-011**: The model MUST be Madar's configured Azure AI Foundry deployment, signed in with Madar's managed identity; no key or secret.
- **FR-012**: When the model is unavailable, the employee MUST be able to create the project directly from the idea.
- **FR-013**: The model's usage for each flow MUST be recorded like a build's.

### Key Entities

- **Idea flow**: one employee's idea in progress: the idea text, App or Agent, its questions with suggestions and answers, the summary, its state (asking, summarised, confirmed, discarded), and its author.
- **Question**: the text, 2 to 4 suggested answers, the answer given or skipped, and its order.
- **Summary**: proposed name, purpose, users, main actions, kept information; once confirmed, the project's description and its first spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An employee goes from typing an idea to a running build in under 5 minutes, answering every question by tapping suggestions.
- **SC-002**: Each question appears within 5 seconds of the previous answer in 95% of cases.
- **SC-003**: No flow is ever visible to anyone but its author.
- **SC-004**: An interrupted flow resumes with 100% of its answers.
- **SC-005**: In a review of 20 confirmed summaries, the builder's first plan covers every main action listed in the summary.

## Assumptions

- The questions and summary use the same model deployment as the builder; their cost is recorded the same way.
- The flow is in the employee's language as typed; the interface stays in English.
- The project name still follows today's rules (length, uniqueness of the derived resource and schema names).
- Pitching and voting on ideas are a separate, later feature; this flow does not publish the idea to colleagues.
- The Questions stage of the stage star applies to unfinished flows only; once confirmed, an app shows the Build stage.
