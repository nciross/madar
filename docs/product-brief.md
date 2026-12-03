# Madar product brief

Organized from the owner's messages. **Decided** items come from them. **Assumed** items are a reading of an unclear answer. **Proposed** items are suggestions awaiting confirmation. **Open** items need an answer.

## Vision

Every employee in the enterprise can build an app, from idea to deployment, without choosing a stack or a process. Madar is the enterprise's application factory and the single point for using AI, so everything is traced: one technical stack, one project structure, one process, security by design, all on Azure. Employees create apps or agents.

## Journey (decided)

1. **Sign in** with SSO.
2. **Create an app or an agent**: name and description.
3. **Pitch (optional)**: present the idea with text, animation and photo templates.
4. **Vote (optional)**: ask colleagues to vote "do it" to boost the idea. Not required to continue.
5. **Specify**: the idea becomes a Spec Kit spec, then one Azure Boards ticket per task.
6. **Build**: chat with an AI agent beside a live preview, as in Lovable. Tasks are implemented one by one, each with a pull request linked to its ticket, which it closes. An agent is configured as a visual workflow, as in n8n.
7. **Track**: see the repository, board and pipeline in Madar or in Azure DevOps.
8. **Deploy to test** when the owner decides.

## Capabilities (decided)

| Capability | What it covers |
|---|---|
| Ideas | Pitch from templates, votes |
| App creation | Two Azure DevOps repositories through the API (code and GitOps), database schema, pipelines |
| Builder | Chat, live preview, code, board, pipelines and deployment in one page, backed by Azure AI Foundry |
| Agents | Visual workflow editor for agent configuration, as in n8n |
| Delivery | A ticket and a pull request per task, pipeline, deployment to test |
| Administration | Azure subscription and Azure DevOps organization, with change history |
| Visibility | Repository, board and pipeline views |
| Guardrails | Spec Kit, Impeccable, and security, solution and technical skills for each app |

## Technical rules (decided)

- .NET, React with TypeScript, Bun, EF Core, PostgreSQL and Aspire for Madar and for every app
- No passwords between Azure services: managed identities for PostgreSQL, Key Vault and the registry. A secret that cannot be avoided goes in Key Vault.
- Infrastructure as code creates everything, including the Entra app registration for SSO
- Madar looks like an enterprise app, with a mauve header and switches instead of radio buttons. The galaxy, where each star is an app or an agent, is an optional view (assumed: the owner rejected it as the main design)
- People see only their own projects and those shared with them
- The page after sign-in is a workspace: my dashboard, in progress, live, my projects, favorites, shared with me
- One template repository, `madar-template`, versioned with tags
- Two repositories per project, code and GitOps. Madar follows exactly the same structure.
- .NET for everything; Rust was considered and not chosen
- Every feature and task is linked to an Azure Boards work item; CI fails a pull request that has none
- An administration panel configures the Azure subscription and the Azure DevOps organization
- Madar is production ready: every merge to `main` goes straight to production. Apps still go to test when their owner decides.
- Clean Architecture, CQRS, SOLID
- Mobile first, security by design
- One database, one schema per app
- Azure for hosting; Azure DevOps for repositories, boards and pipelines
- Trunk-based development with versioning (see open question 1)

## Assumed

- **Hosting: Azure Container Apps.** The recommendation was followed by a "yes" that may have answered something else. The GitOps template uses it. Deployment is run by a pipeline when a pull request merges in the GitOps repository.
- **Bicep** for infrastructure as code. The owner asked for the best choice, then asked why not Terraform. Bicep needs no state file and covers the Entra app registrations. Terraform would be better only if Azure DevOps objects should be declared as code too.
- **Region**: France Central, except the database in North Europe, because France Central refused its smallest size and West Europe takes no new customers.
- **Cost first**: no private network (it adds a load balancer and public IP addresses), smallest database, scale to zero. The database has a public endpoint open to Azure services, with Entra sign-in only and TLS required. Revisit before real company data.
- **Scale to zero and the builder**: a run is interrupted if nobody has Madar open for several minutes.
- **Live** is set by the project's owner until deployments exist and can set it.

## Proposed

| Topic | Proposal | Why |
|---|---|---|
| SSO | Microsoft Entra ID | The identity service of the Azure platform |
| .NET version | .NET 10 | Long-term support; SDK already installed on the development machine. The template uses it. |
| Schema isolation | A separate PostgreSQL role per app, limited to its own schema | A shared database otherwise lets one app read another's data |
| Build isolation | Agent builds and previews run in a sandbox with no platform credentials | The agent runs generated code |
| Spec reviews | Spec Kit writes specs; EGM reviews them with fresh context | Avoids two sets of specs |

## Open

1. **Branching**: the idea says both GitFlow and trunk with versioning. Confirm trunk.
2. **Agents**: what runs an agent's workflow? Proposed: the workflow is a versioned JSON file in the agent's code repository, executed by a .NET engine that the template provides, calling Azure AI Foundry. That gives agents the same two repositories, tickets and pull requests as apps. Embedding n8n itself would break the one-stack rule and needs a license check.
3. **Database**: does Madar share the apps' database in its own schema, or have a separate one?
4. **Production for apps**: they stop at test. Who approves production, and how?
5. **Voting**: projects are private unless shared, so can only people it is shared with vote? Otherwise who can vote, and does the vote count change anything besides visibility?
6. **Azure DevOps layout**: one project with many repositories, or a project per app? This drives board and permission design.
7. **Agent scope**: which Azure AI Foundry models, and what budget per app?

## Suggested build order

1. Walking skeleton: SSO, create an app, repository created through the API, pipeline, deployment to test
2. Idea to tickets: spec, tasks as work items, one pull request per task
3. Builder: chat and live preview
4. Visibility: repository, board and pipeline views
5. Agents: workflow editor and engine
6. Ideas: pitch templates and votes
