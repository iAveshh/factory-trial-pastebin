# Refuse expirations shorter than 60 seconds (issue-35, #35)

## Problem

A paste upload accepts an expiration shorter than 60 seconds (for example `e=0` or `e=30s`). Cloudflare KV refuses a time-to-live under 60 seconds, so such an upload fails later or behaves unpredictably instead of telling the user what is wrong. Today `worker/handlers/handleWrite.ts` only rejects unparsable values and clips values above the maximum.

## Goals

- POST / with an expiration under 60 seconds is refused with status 400 and the message `expiration must be at least 60 seconds`.
- Expirations of 60 seconds or more, and uploads without `e`, behave as before.

## Non-goals

- Changing the default or maximum expiration.
- Changing the maximum clipping behaviour.
- Changing how storage extends short expirations internally (`PASTE_EXPIRE_SPECIFIED_MIN` in `worker/storage/storage.ts`).

## Design

In `worker/handlers/handleWrite.ts`, right after `parseExpiration(expire)` succeeds and before the maximum clipping, throw `new WorkerError(400, "expiration must be at least 60 seconds")` when `expirationSeconds < 60`. The check applies only to the parsed explicit value; the default expiration comes from `env.DEFAULT_EXPIRATION` and passes through the same check, which is harmless when it is at least 60 s. The minimum is a named constant in the handler. `shared/parsers.ts` parseExpiration is unchanged, so the readable-expiration and verify helpers keep their behaviour. Tests go in `worker/test/uploadOptions.spec.ts`: `e=30s` and `e=0` give 400 with the message; `e=60` and `e=1m` succeed; no `e` yields the default; `100d` is still clipped to the maximum.

## Alternatives

- Put the minimum in `parseExpiration` (returning null). Rejected: the error would read "not a valid expiration specification", not name the minimum, and it would affect other callers (`verifyExpiration`, MPU).
- Silently raise short values to 60 s. Rejected: the ticket asks for a clear refusal.

## Acceptance criteria

- POST / with `c=hello` and `e=30s` returns 400 with the message `expiration must be at least 60 seconds`.
- POST / with `c=hello` and `e=0` returns 400 with the same message.
- POST / with `c=hello` and `e=60` succeeds with expirationSeconds 60.
- POST / with `c=hello` and `e=1m` succeeds with expirationSeconds 60.
- An upload without `e` uses the default expiration.
- An expiration above the maximum (for example `100d`) is still clipped to the maximum.

## Risks and rollback

Clients that sent sub-60-second expirations previously got them silently extended in storage; they now get a 400. This is the requested behaviour change. The change is small and confined to one handler; rollback is reverting the commit. The tier (medium) looks right. No secrets or auth paths are touched. This is a Cloudflare Worker service; deploy follows the usual path.

## Assumptions

- The check sits in the shared write path, so PUT updates and `/mpu/complete` are refused too; `handleMPU.ts` (MPU creation) is unchanged. A PUT test with a short `e` is added.
- Sub-60-second values were previously extended to 70 s in storage (`PASTE_EXPIRE_SPECIFIED_MIN`); that constant becomes unreachable from the handler but is left unchanged.
- Fractional values such as `0.5m` that parse to under 60 s are also refused.

## Open questions

None
