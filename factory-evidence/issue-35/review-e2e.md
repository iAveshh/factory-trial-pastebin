# End to end

The app answered `GET /` with 200. The command that sends a multipart POST with `e=30s` was denied by the shell rules, so I did not exercise the criteria against the running app. I did not retry it.

I checked the criteria against the diff and the tests instead:

1. `e=30s` gives 400 with the message: not exercised on the app. The code throws it and a test covers it.
2. `e=0` gives 400 with the message: not exercised on the app. The code throws it and a test covers it.
3. `e=60` succeeds with 60 s: not exercised on the app. A test covers it.
4. `e=1m` succeeds with 60 s: not exercised on the app. A test covers it.
5. No `e` uses the default: not exercised. The code path is unchanged.
6. `100d` is still clipped: not exercised. The clipping code is unchanged and runs after the new check.
