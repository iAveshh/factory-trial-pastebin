# Clamp a number to a range (issue-157, #157, KAN-14)

## Problem
Page numbers and size limits read from a query can fall outside the allowed range, and there is no shared helper that brings a number back into it.

## Goals
- Add `clampNumber(value: number, min: number, max: number): number` in the new file `shared/clamp.ts`.
- It returns `min` when `value` is below `min`, `max` when `value` is above `max`, and `value` otherwise.
- Cover the behaviour with tests in `shared/test/clamp.spec.ts`.

## Non-goals
- No caller of the helper is added.
- No change to the worker, the frontend, documentation pages or any existing file.
- No handling of non-finite arguments or of `min` greater than `max`; the ticket states these need none.

## Design
`shared/clamp.ts` exports one named pure function, `clampNumber`, with the signature above and no imports. A form such as `Math.min(Math.max(value, min), max)` gives the required result for every input the ticket allows (finite numbers, `min` not above `max`), including `value` equal to a bound and `min` equal to `max`.

`shared/test/clamp.spec.ts` uses Vitest and imports the helper from `../clamp.js`, as the other shared tests import their modules. The existing "Shared" Vitest project already includes `shared/test/**/*.spec.ts`, and the root `tsconfig.json` already includes `shared/**/*`, so no configuration changes.

The change adds no HTTP route, stored data, dependency or configuration.

## Alternatives
- Two explicit `if` comparisons: equally correct, but longer than the `Math.min`/`Math.max` form.
- Writing the expression at each place that needs it: there would be no shared helper, which is what the ticket asks for.
- Validating arguments and throwing on bad input: the ticket says other values need no handling.

## Acceptance criteria
1. `clampNumber(5, 1, 10)` returns `5`.
2. `clampNumber(-3, 1, 10)` returns `1`.
3. `clampNumber(42, 1, 10)` returns `10`.
4. Tests in `shared/test/clamp.spec.ts` cover the three cases above and pass in `npm run test:factory`.

## Risks and rollback
Risk is very low: two new files and nothing calls the helper, so runtime behaviour does not change. Rollback is reverting the commit. The new paths match no high-tier rule, so the medium tier of this run fits.

## Assumptions
- The helper is a named export, like a utility in a shared module; the ticket does not say.
- The ticket says it is a factory test ticket that will be closed without a merge; this does not change how it is built.

## Open questions
None
