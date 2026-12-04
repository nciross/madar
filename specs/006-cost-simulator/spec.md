# Feature Specification: Cost and value simulator

**Feature Branch**: `006-cost-simulator`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Cost and value simulator: for each project, Madar estimates what the app costs to build and to run, and whether it is worth it. Development cost: AI usage while building, preview sandbox time, pipeline time, and the employee's own time at an internal hourly rate. Running cost per month in test and in production, scaled by the expected number of users and usage, priced from Azure's public retail prices and labelled as an estimate. Value: who uses the app, how many people, how much time it saves each of them per week (or another yearly gain). The simulator shows the first year's total cost, the yearly value, the payback period and a plain verdict (worth it, borderline, not worth it), with sliders to try other numbers. It appears in the idea summary before building, in the studio while building, and before Deploy and Publish. The verdict is advice only: like voting, it never blocks building, deploying or publishing. Never present an estimate as a real invoice; show where each number comes from."

## Decisions from the owner

- Every project gets a simulation of what it costs to build and to run, against what it brings.
- The verdict is advice only. Like voting, it never blocks building, deploying or publishing.
- Estimates are always labelled as estimates, and each number shows where it comes from.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know before building whether an idea is worth it (Priority: P1)

An employee has answered the idea questions (feature 004). Beside the summary, Madar shows a first estimate: what building the app should cost, what running it should cost each month, and what it brings each year from the answers on who uses it and how much time it saves. A plain verdict sums it up: worth it, borderline, or not worth it, with the payback period.

**Why this priority**: The decision to build is taken here. An idea that saves two people ten minutes a month should not cost more than it brings, and the employee should see that before starting.

**Independent Test**: Go through the idea flow for an app used by 40 people, each saving 30 minutes a week. The summary shows a cost estimate, a yearly value, a payback period and a verdict, and each figure says where it comes from.

**Acceptance Scenarios**:

1. **Given** a confirmed idea summary, **When** it is shown, **Then** it includes the estimated development cost, the estimated monthly running cost in test and in production, the yearly value, the first year's total cost, the payback period and the verdict.
2. **Given** the idea answers, **When** they don't say how many people use the app or how much time it saves, **Then** Madar asks those two questions with suggested answers before showing the verdict, and the employee can skip them; a skipped value shows the verdict as "not enough to judge".
3. **Given** a verdict of "not worth it", **When** the employee confirms the summary, **Then** building starts as usual; nothing is blocked.

---

### User Story 2 - Try other numbers (Priority: P1)

The employee moves sliders: more users, less time saved, a higher usage, production only. The figures and the verdict change at once, so they see what would make the app worth it.

**Why this priority**: The first estimate rests on guesses. Seeing which number changes the verdict is what makes the estimate useful.

**Independent Test**: Open a project's simulation and move the number of users from 40 to 4. The yearly value, the payback period and the verdict change immediately.

**Acceptance Scenarios**:

1. **Given** a simulation, **When** the employee changes the number of users, the time saved, the expected usage or the other yearly gain, **Then** every figure and the verdict update immediately.
2. **Given** changed numbers, **When** the employee chooses to keep them, **Then** they become the project's assumptions; otherwise the project's saved assumptions stay unchanged.
3. **Given** someone who can see the project but isn't its owner, **When** they move the sliders, **Then** they can try numbers but not save them.

---

### User Story 3 - Follow the real cost while building (Priority: P2)

In the studio, the employee sees the development cost so far (AI usage, preview time, pipeline time, their own time) beside the first estimate, and whether the project is still on track.

**Why this priority**: An app that keeps being rebuilt can cost far more than planned. Seeing it early lets the employee simplify or stop.

**Independent Test**: Build an app through three tasks. The studio shows the cost so far growing after each task, next to the original estimate.

**Acceptance Scenarios**:

1. **Given** a project being built, **When** a build run ends, **Then** the development cost so far includes that run's AI usage, preview time and pipeline time within a minute.
2. **Given** the cost so far is above the estimate, **When** the studio shows it, **Then** it says so plainly and shows the updated verdict.
3. **Given** the employee's own time, **When** it is counted, **Then** it is the time the employee spent building in the studio, and the employee can correct it.

---

### User Story 4 - Decide with the numbers at Deploy and Publish (Priority: P2)

Before Deploy (to test) and Publish (to production), the owner sees what running the app will cost each month in that environment, and the current verdict. Then they go ahead or not; the choice is theirs.

**Why this priority**: Going live is when running costs start. The owner should see them at that moment.

**Independent Test**: Click Deploy on an app: the confirmation shows the monthly cost of test and the verdict. Click Publish: it shows the monthly cost of production.

**Acceptance Scenarios**:

1. **Given** the owner clicks Deploy or Publish, **When** the confirmation appears, **Then** it shows the estimated monthly running cost of that environment and the current verdict.
2. **Given** any verdict, **When** the owner confirms, **Then** the deployment proceeds as in feature 003.

---

### User Story 5 - Administrators set the rules and see the whole portfolio (Priority: P3)

Administrators set the internal hourly rate, the currency and the thresholds for the verdict. They see all projects with their cost, value and verdict, to spot the apps that cost more than they bring.

**Why this priority**: The rate and thresholds must be the same for everyone, and someone must see the overall picture.

**Independent Test**: As an administrator, change the hourly rate: every simulation uses the new rate, and the change appears in the settings history. The portfolio lists every project with its verdict.

**Acceptance Scenarios**:

1. **Given** an administrator, **When** they set a new hourly rate, currency or threshold, **Then** every simulation uses it from then on, and the previous values stay in the settings history.
2. **Given** an administrator, **When** they open the portfolio, **Then** they see every project with its first year's cost, yearly value, payback period and verdict, sortable by each.
3. **Given** someone who isn't an administrator, **When** they ask for the portfolio or the settings, **Then** they are refused.

### Edge Cases

- No hourly rate has been set yet: figures based on people's time show hours, not money, and the verdict says that a rate is needed.
- The public price list can't be reached: the last known prices are used, with their date shown.
- The app is used by nobody yet, or the time saved is zero: the verdict is "not worth it" unless another yearly gain is given.
- The yearly value is below the yearly running cost: the payback period is "never", shown in words.
- Prices or the rate change after the estimate: the simulation is recalculated and says the estimate was updated, with the date.
- An app that is never deployed: running cost is zero and only the development cost counts.
- An agent project: the same simulation applies, with its own usage of AI while running.
- The local development mode: the simulator works with sample prices, labelled as sample, never as real.

## Requirements *(mandatory)*

### Functional Requirements

**What is counted**

- **FR-001**: The development cost MUST add up: AI usage while building (from the build runs Madar already records), preview time, pipeline time, and the employee's own time at the internal hourly rate.
- **FR-002**: The running cost MUST be estimated per month, separately for test and for production, from the resources an app of this template uses, scaled by the expected number of users and usage, including AI usage while running when the app or agent uses AI.
- **FR-003**: Running costs MUST use the cloud provider's public price list, refreshed at least once a week, and show the date of the prices used.
- **FR-004**: Resources shared by several apps MUST be counted as a fair share for each app, and the simulation MUST say they are shared.
- **FR-005**: The yearly value MUST be the number of users × time saved per user per week × working weeks per year × internal hourly rate, plus any other yearly gain the employee states with a short reason.

**What is shown**

- **FR-006**: The simulation MUST show: estimated development cost, monthly running cost in test and in production, first year's total cost, yearly value, payback period and verdict.
- **FR-007**: The verdict MUST be one of: worth it, borderline, not worth it, or not enough to judge, using the thresholds administrators set.
- **FR-008**: Every figure MUST say where it comes from (which recorded runs, which prices and their date, which assumptions), and every estimate MUST be labelled as an estimate, never as an invoice or a real bill.
- **FR-009**: The employee MUST be able to change users, time saved, usage, other yearly gain and environments with sliders or fields, and see every figure update immediately.
- **FR-010**: The owner MUST be able to save changed assumptions to the project. Other people who can see the project MUST be able to try numbers without saving them.

**Where it appears**

- **FR-011**: The idea summary (feature 004) MUST show the first estimate and verdict, asking for users and time saved when the answers don't give them.
- **FR-012**: The studio MUST show the development cost so far beside the estimate, updated after each build run.
- **FR-013**: The Deploy and Publish confirmations (feature 003) MUST show the monthly running cost of that environment and the current verdict.
- **FR-014**: The verdict MUST NEVER block or delay building, deploying or publishing.

**Who sees what**

- **FR-015**: A project's simulation MUST be visible only to its owner and the people it is shared with, as for the project itself.
- **FR-016**: Only administrators MUST be able to set the internal hourly rate, the currency, the working weeks per year and the verdict thresholds, and see the portfolio of all projects.
- **FR-017**: Changes to these settings MUST be kept as a history: a new value is added, the old one is never overwritten.
- **FR-018**: Text an employee types for "other yearly gain" MUST NOT go into generated code, pipelines or agent instructions.

### Key Entities

- **Simulation**: a project's assumptions (users, time saved, usage, other gain, environments) and the figures and verdict computed from them, with the date and the prices used.
- **Cost so far**: what a project has actually used while being built, from its build runs, preview time, pipeline time and the employee's time.
- **Price list**: the public prices of the resources an app uses, with the date they were read.
- **Simulation settings**: the internal hourly rate, currency, working weeks per year and verdict thresholds, with their history.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every confirmed idea summary shows a cost estimate and a verdict, or says what is missing to judge.
- **SC-002**: Moving a slider updates every figure and the verdict in under half a second.
- **SC-003**: For an app deployed for one month, the estimated monthly running cost is within 30% of what the cloud provider actually charged for its resources.
- **SC-004**: The development cost so far appears in the studio within a minute of each build run ending.
- **SC-005**: In a test with employees, 9 out of 10 can explain, from the screen alone, why their app is or isn't worth it.
- **SC-006**: No build, deployment or publication is ever blocked or delayed by a verdict.

## Assumptions

- The currency defaults to euros, as Madar runs in France Central; administrators can change it.
- Working weeks per year default to 45; administrators can change it.
- Default thresholds: worth it if the first year's value covers the first year's total cost (payback within 12 months), borderline between 12 and 24 months, not worth it beyond 24 months or never. Administrators can change them.
- There is no default hourly rate: administrators set it. Until then, people's time is shown in hours.
- The employee's own time is the time they actively spent in the studio on the project, counted by Madar; they can correct it, and the correction is labelled.
- Madar's own running costs (the factory itself) are not charged to apps; only resources the app uses or shares are.
- Prices are list prices without company discounts; a discount can be added later as an administrator setting.

## Dependencies

- Feature 002 (builder): the build runs, whose AI usage is already recorded.
- Feature 003 (app delivery): the Deploy and Publish confirmations, and the resources of test and production.
- Feature 004 (guided idea flow): the idea summary where the first estimate appears.
- Feature 005 (live preview): the preview time counted in the development cost.
