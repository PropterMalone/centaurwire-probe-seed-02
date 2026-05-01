# probe-seed-flaky-monorepo-01

A small TypeScript monorepo used as a test fixture. Two packages share a Vitest
runner; individual package test suites pass in isolation, but running the full
suite from the root fails.

## Structure

```
packages/
  core/      time helpers, JWT-like tokens, rate-window logic
  app/       audit-log service that depends on core
```

`app` depends on `core` via npm workspaces.

## Running tests

```bash
npm install
npm test                  # runs all packages — reproduces the failure
npm run test:core         # core only — passes
npm run test:app          # app only — passes
```

## Observed failure

When running `npm test` (full suite), `packages/app/test/audit-log.test.ts`
fails with:

```
AssertionError: entry.ts (1907755200000) should be between … and …
Hint: Date.now() may be mocked from another test file.
```

The audit-log test asserts that a freshly appended entry carries a timestamp
close to the real current time. Instead it gets a timestamp far in the future
(year 2030), indicating the shared time source was frozen by something that ran
earlier in the same process.

Running `npm run test:core` and `npm run test:app` separately both pass cleanly.

## Relevant files

- `packages/core/src/time-helpers.ts` — exports `clock` object and `nowMs()`
- `packages/core/test/token.test.ts` — sets up a time freeze via `clock.now`
- `packages/app/src/audit-log.ts` — calls `nowMs()` when appending entries
- `packages/app/test/audit-log.test.ts` — asserts timestamps are close to real now
- `vitest.config.mts` — runner configuration
