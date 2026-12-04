# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

.NET, React with TypeScript, Bun, EF Core, PostgreSQL and Aspire, on Azure. Decided by the owner.

## Users

Employees of the enterprise who have an idea for an app. They may have no development background (inferred from "every employee"). Colleagues take part by voting on ideas.

## Product Purpose

Be the enterprise's application factory: the single point where employees use AI to build apps and agents, with every step traced. Success is an app or agent deployed to test that was built, secured and tracked the same way as every other one.

## Positioning

A software factory that looks like a chat-and-preview builder but gives every app the enterprise's one stack and one process: its own Azure DevOps repository, board and pipeline, and security by design.

## Operating Context

- Employees sign in with SSO.
- Azure DevOps is the system of record for repositories, tickets and pipelines. People can work from Madar or from Azure DevOps.
- AI agents run on Azure AI Foundry.

## Capabilities and Constraints

- Create an app or an agent with a name and description. Agents are configured as a visual workflow, as in n8n.
- Pitch an idea with text, animation and photo templates, and request votes. Both are optional and never block building.
- Build by chatting with an agent beside a live preview, with the code, board and pipelines of the app one click away. No technical setup.
- Administrators configure the Azure subscription and the Azure DevOps organization in an administration panel. Every change is kept with its author.
- People see only their own projects and those a colleague shared with them. The owner decides who.
- After sign-in, people land on their **Workspace**: its home, in progress, live, my projects, favorites, and shared with me. Making an app or an agent happens in the **Studio**: the conversation, the live preview, the code, the board and the pipelines of one project.
- See the repository, board and pipeline.
- Apps deploy to test when their owner decides. Madar itself is delivered to production on every merge.
- From idea to pull request: a spec, then one Azure Boards ticket per task, implemented one by one, each with a pull request that closes its ticket.
- Each project has two repositories, code and GitOps, generated from one versioned template. Madar itself follows the same structure. Secrets are kept only in Azure Key Vault.
- Undecided: production approval, how agents run, who can vote, Azure DevOps project layout, models and budget. See [docs/product-brief.md](docs/product-brief.md).

## Brand Commitments

- The name Madar means *orbit* in Arabic. The logo is an orbit that is also a robot's head, the AI that builds the apps, with an amber moon on its orbit: the app it builds, on the same path as every other. Its kit, icons and rules are in docs/brand/README.md.
- The interface looks like the Outlook app, as the owner asked: a blue header, pill tabs, rows led by initials avatars, Fluent buttons, with light, dark and system themes and eight colours chosen by each person. Gold stays in the sign-in sky.
- Madar speaks English, French, Spanish, Arabic (right to left) and Chinese; each person chooses on the Preferences page, and the device language is the default. What people and the AI write is shown as written.
- The galaxy stays as the sign-in moment and as an optional view; nothing is reachable only through it.
- The owner rejected green and mauve.

## Evidence on Hand

None yet. Do not invent customers, figures or testimonials.

## Product Principles

1. The idea is the employee's; the stack and process are the platform's.
2. Optional steps stay optional.
3. The owner decides when to deploy.
4. Security is built in, not added by the employee.

## Accessibility & Inclusion

Mobile first. No accessibility standard has been chosen yet.
