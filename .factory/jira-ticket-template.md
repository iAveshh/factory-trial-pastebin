# Jira ticket template for the software factory (managed by `factory install`)

Write the description of a KAN ticket with these headings (Jira's "Heading 2"). The required ones must be
there, or the factory comments on the ticket and does not start.

## Problem

What is wrong or missing today, and for whom? (required)

## Desired outcome

What should be true when this is done? (required)

## Acceptance criteria

Testable statements, one per line (optional).

## Links and context

Related issues, designs, documents (optional).

## Out of scope

What this change must not do (optional).

Then add the label `factory` to the ticket. A person with write access to the repository starts the run on GitHub:
Actions > factory > Run workflow, change = KAN-123 (or: gh workflow run factory.yml -f change=KAN-123).
The factory comments on the ticket at each step and links the pull request; it never changes the ticket's status.
