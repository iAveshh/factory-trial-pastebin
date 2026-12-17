# End to end

The running app was not exercised. I checked the criteria against the diff and the new tests instead.

1. GET returns `X-Paste-Expires` equal to `expireAt`: pass by code and test review. The shared helper `expireAtIso` is used by both the header and the metadata response.
2. HEAD returns the same value: pass by code and test review.
3. A missing paste returns 404 without the header: pass by code and test review. The 404 is thrown before the header block.
4. `Access-Control-Expose-Headers` includes `X-Paste-Expires`: pass by code and test review.
5. Existing headers are unchanged: pass by code and test review.
