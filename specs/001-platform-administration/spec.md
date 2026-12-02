# Feature Specification: Platform administration

**Status**: Implemented before the Azure DevOps organization existed. Create its work items when it does.

## User story

As a Madar administrator, I configure the Azure subscription and the Azure DevOps organization, so that Madar knows where to create apps.

## Requirements

- **FR-001**: Only users with the Entra app role `Madar.Admin` can read or change the settings.
- **FR-002**: The subscription ID is a non-empty GUID. The organization is a name only (letters, digits, hyphens, at most 50 characters), never a URL.
- **FR-003**: Each save adds a version with its author and time. The newest one is in force, and earlier ones cannot be changed.
- **FR-004**: The panel works on a phone and handles loading, error and empty states.

## Out of scope

Checking that Madar can reach the subscription and the organization. No secret is entered here; secrets live in Key Vault.
