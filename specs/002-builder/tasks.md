# Tasks: Builder

Each task needs a work item and a pull request once Azure DevOps is connected.

- [x] T001 Template generator, checked against `dotnet new`
- [x] T002 DevOps port and the local implementation
- [x] T003 Azure DevOps implementation, tested against a recorded API shape
- [x] T004 Model client, agent and change policy
- [x] T005 Runs, messages, worker and endpoints
- [x] T006 Builder page: chat and run progress
- [x] T007 Preview sandbox
- [x] T008 Code view: files and commits
- [x] T009 Board, pipelines and deploy
- [x] T011 Template v0.4.0: editable endpoint registration, pipeline that never runs generated code beside credentials, migrations added by the pipeline
- [x] T012 AI connection in the administration panel
- [x] T013 New projects register with the platform
- [x] T014 Live version and link
- [x] T015 Repair a pull request whose checks fail
- [x] T016 Fix a preview error from the preview
- [x] T010 End-to-end check in a real browser, PostgreSQL check, documents

## Needs the owner

- [ ] T017 First real run against Azure DevOps (the organization must be connected to the Entra directory)
- [ ] T018 First real run against an Azure AI Foundry model (paid calls; give Madar's identity "Cognitive Services OpenAI User" on the resource)
- [ ] T019 First pipeline run, deployment and live link
