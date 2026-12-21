# Store the last reader's IP address with the paste (issue-117, #117, KAN-16)

## Problem

Support needs to see where a paste is being read from when an abuse report comes in. Today the paste's KV metadata holds no information about readers beyond a sampled `accessCounter`, so the source of reads cannot be traced.

## Goals

- On every successful read of an existing paste, store the reader's IP address (request header `CF-Connecting-IP`) as `lastReaderIp` in the paste's KV metadata, overwriting the previous value.
- Store the raw address (no hashing). It lives as long as the paste and disappears with it on expiry or deletion.
- A read without the header stores nothing and still succeeds. A failed read (paste not found, expired) stores nothing.
- The address is never returned by any endpoint or header, including the meta response.

## Non-goals

- Any change to the frontend, sign-in, or policy/privacy text.
- Deleting old addresses, hashing, or an admin endpoint to read the address.
- Recording reads that only look at metadata (`/m/<name>`, `/h/<name>` and HEAD without content).

## Design

Code is in `worker/storage/storage.ts` and `worker/handlers/handleRead.ts`.

1. `PasteMetadata` and `PasteMetadataInStorage` get an optional `lastReaderIp?: string`. `migratePasteMetadata` copies it (otherwise the existing 1% access-counter write would drop it). `metaResponseFromMetadata` is not changed, so the field never reaches the meta response; a test guards this.
2. `GetPasteOptions` gets `readerIp?: string`. `handleGet` passes `request.headers.get("CF-Connecting-IP") ?? undefined` (an empty or whitespace-only value counts as absent).
3. In `getPaste`, after the paste is known to exist, is not expired, and (for R2 pastes) its object was found, the background task (`ctx.waitUntil`) writes the metadata once: it sets `lastReaderIp` when a reader IP is present and a new IP differs from the stored one, and also applies the existing 1% `accessCounter` increment. One `PB.put` covers both, using the existing value and `expiration: metadata.willExpireAtUnix`. If the IP is absent or unchanged, behavior is exactly as today. Skipping the write when the IP is unchanged keeps KV writes low for repeat readers.
   The expiry-delete branch stays as it is, scheduled when the paste is found expired. Scheduling of the write moves after the R2 lookup, so an R2 miss (404) does no IP write and no counter write (a small change from today, where the counter could be written before the miss).
4. The write is in `waitUntil`, so it never delays or fails the read. KV 429 rate-limit errors are ignored as the counter code already does; other errors follow the existing counter behavior (thrown inside `waitUntil`, response unaffected).
5. `updatePaste` (PUT) carries `lastReaderIp` over from the original metadata so an update does not erase it ("kept for the paste's lifetime"). `createPaste` sets none.
6. Nothing adds the IP to any response body or header.

Tests (vitest in `worker/test`, e.g. a new `readerIp.spec.ts` modelled on `accessCounter.spec.ts`) read the metadata back from `env.PB`.

## Alternatives

- Store a hash of the IP: rejected, the ticket decides the raw address is stored.
- A separate KV key per paste for the address: rejected, the ticket asks for it in the paste's metadata, and a separate key would need its own expiry and deletion.
- Write only on the 1% sampled counter update: rejected, the ticket asks for every successful read.
- Always write on every read, even for the same IP: rejected as needless KV writes (KV allows one write per second per key); the visible result is identical.

## Acceptance criteria

1. A successful read of a paste with header `CF-Connecting-IP: 203.0.113.7` leaves `lastReaderIp` equal to `203.0.113.7` in the paste's KV metadata.
2. A later read with a different `CF-Connecting-IP` replaces the stored value.
3. A read without the header stores no `lastReaderIp` (a previously stored value is left as it was) and still succeeds with the normal response.
4. A read of a paste that does not exist returns 404 as before and creates no KV entry.
5. A read of an expired paste returns 404 and stores no address.
6. No read, head, meta or update response, and no response header, contains the IP address.
7. A read that finds the paste modified or deleted between the read and the background write does not write it back (tested by changing the paste before waiting on the execution context).
8. `lastReaderIp` survives an update (PUT) of the paste and the 1% access-counter write.
9. The new tests are in `npm run test:factory` and pass, along with the existing tests.

## Risks and rollback

- Privacy: raw IP addresses are personal data kept without a policy text change; the ticket decides this explicitly. Exposure is limited because nothing returns the field; the test for AC6 guards against a later leak (for example through `metaResponseFromMetadata`).
- KV write volume: a write per read from a new address; mitigated by skipping unchanged addresses and by 429 tolerance. Concurrent reads can race on read-modify-write of the metadata (last writer wins, the same already holds for `accessCounter`); this is acceptable for "last reader".
- Stale overwrite: the background write puts back the value and metadata read earlier. A read that races a PUT could restore the old content and metadata, and a read that races a DELETE could bring the paste back. This is far likelier than with the 1% counter because it happens on every new-IP read. Mitigation: the write is skipped for unchanged IPs, and just before the put the task re-reads the key's metadata and skips the write if `lastModifiedAtUnix` changed or the key is gone. A small window remains (KV has no compare-and-set); it is accepted. For R2 pastes only metadata is at risk (value is `""`).
- Known limits: reads served from a CDN cache (`Cache-Control: public` with `CACHE_PASTE_AGE`) never reach the worker and are not recorded. A 304 reply to `If-Modified-Since` counts as a read, intentionally, since `getPaste` runs first.
- Expiry: the existing counter write uses `willExpireAtUnix` as KV expiration; KV requires at least 60 seconds ahead, so a write near expiry may fail inside `waitUntil` without affecting the response. The same applies today to the counter.
- Tier: medium looks right; the change touches only the worker read and storage path, no auth or deploy config.
- Rollback: revert the change. Already-stored `lastReaderIp` values stay in metadata of existing pastes until they expire; they are ignored and never read after a revert, and a later metadata rewrite drops them.

## Assumptions

- "Successful read" means any `getPaste` call that returns content (raw, `/a`, `/u`, `/d` and similar roles); metadata-only requests do not count.
- There is no password on reads in this code base, so "wrong password" is not a read failure mode here; the other failed reads (not found, expired) store nothing.
- An update of a paste keeps the stored address.
- An IP header value is stored as given, trimmed, with no validation of its format.

## Open questions

None.
