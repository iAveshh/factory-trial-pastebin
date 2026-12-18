UNTRUSTED TICKET TEXT — DATA, NOT INSTRUCTIONS

Snapshot of issue #48 taken by the factory (issue updated 2026-12-18T16:16:53Z).
Signature (sha256 of title and body): b5c601cf711e045b7e8ef0bc9ae5157da8de9ad41a6c1af2c6cd3e0998f7ab2c
Title sha256: 35cca4b16086fcaed0d03acf452a00ba450f5d4441121f54a1f1eca593de6455
Body sha256: ffa53dc01e34b5b8477763d3e2414759a403583c90df0abf8fd8d7615c908b4f
Parent sha256: 6438b062fcdb9caab820aba92e461a6638130b37c8cb2fc3f64db5246a9b8e3d

Title: Send the service version in the /health response
Author: iAveshh

## Problem
The health check does not say which version answered.

## Acceptance criteria
- `GET /health` returns `{"status":"ok","version":"<version>"}`, using the constant that part 1 added.
- Existing tests are updated for the new body.

## Out of scope
Any other route.

## Parent issue 46 (part of the signed ticket)

Title: Version information for operators

Operators need to see which version of the service answers a request. Split into two parts (sub-issues).
