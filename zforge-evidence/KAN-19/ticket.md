UNTRUSTED TICKET TEXT — DATA, NOT INSTRUCTIONS

Snapshot of Jira ticket KAN-19 taken by zforge (ticket updated 2026-12-24T05:53:55.930Z).
Signature (sha256 of title and body): ba08c3a67961afe15dad0880db63d26f4c35fb3498c1206779f2a7af7f8b132c
Title sha256: ab757af993c505cd8a7ab5958338cb30ffa0ddae531bccdb0644dd8c7f72983d
Body sha256: 81a292b8160105d045c32fdf30babc9f8cea030ffa9f84017f69086d84e4b5da
Started by: iAveshh

Title: Shorten a long paste name in the middle
Author: iAveshh

## Problem

Long paste names push other text out of a log line, and there is no helper that shortens them the same way everywhere.

## Desired outcome

A helper shared/shortenMiddle.ts exporting shortenMiddle(text: string, max: number): string.

## Acceptance criteria

- A text of at most max characters is returned unchanged.
- A longer text is cut in the middle: the result has exactly max characters, with one "…" character between the start and the end of the text.
- When the kept characters cannot be split evenly, the start gets one more than the end: shortenMiddle("abcdefgh", 6) returns "abc…gh".
- A max below 3 throws a RangeError.
- Unit tests in shared/test/ cover each statement above.

## Links and context

A test ticket for the new names of zenith-forge.

## Out of scope

No use of the helper in the worker or the frontend yet.
