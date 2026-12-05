# Test strategy

How this suite is organized and why. It's a small example of how I'd document strategy for a team, so new contributors make the same calls without having to ask.

## Goals

1. **Catch defects before customers do** on the flows that make money or lose trust: logging in, pricing, checkout and order privacy.
2. **Give a trustworthy signal.** A red build should always mean a real problem. A suite people learn to re-run until it passes is worse than no suite.
3. **Stay cheap to change.** Adding a test case is one line. A UI change is fixed in one page object.

## Risk-based priorities

| Area                               | Risk if broken                   | Coverage                                                                     |
| ---------------------------------- | -------------------------------- | ---------------------------------------------------------------------------- |
| Pricing (discounts, shipping, tax) | Overcharging, lost revenue       | Decision table at the API layer, plus UI checks of displayed totals          |
| Checkout and orders                | No sales; orders that can't ship | End-to-end UI smoke test, cross-checked against the API                      |
| Authentication and access control  | Data exposure                    | Negative API tests, one user reading another's order, session ends on logout |
| Input validation                   | Bad data, support tickets        | Data-driven API and UI tests                                                 |
| Accessibility                      | Excluded users, legal exposure   | axe-core WCAG 2.1 A/AA scans, including error states                         |

## Where each test lives

Most checks belong at the **API layer**: they're fast, stable and pinpoint the failure. **UI tests** cover what only the UI can show: rendering, navigation, form behavior and what the user actually sees. One **end-to-end** test covers the critical purchase path.

| Layer             | Tests | Why                                               |
| ----------------- | ----- | ------------------------------------------------- |
| API               | 35    | Business rules, validation, contracts, security   |
| UI (desktop)      | 19    | User-facing behavior and validation messages      |
| UI (mobile smoke) | 3     | Critical paths still work on a phone-sized screen |
| Accessibility     | 4     | Automated WCAG scans                              |

## Reliability rules

- **No hard waits.** `waitForTimeout` is banned by lint. Tests wait for real conditions, such as an element's state or an API response.
- **No shared state.** Each test creates its own user, so order and parallelism never matter.
- **Set up through the API.** Only the behavior under test goes through the UI.
- **One retry in CI, never hidden.** A test that passes only on retry is reported as flaky and gets fixed or quarantined within a sprint, not left to rot.
- **Known defects stay visible.** Open bugs are tracked with `test.fail()` and an issue link, never with `test.skip()`.

## When tests run

| Trigger                     | What runs                                                                     |
| --------------------------- | ----------------------------------------------------------------------------- |
| Every push and pull request | Lint, type check, then the full suite (under a minute)                        |
| Nightly at 2 AM Eastern     | The full suite, to catch environment and dependency drift                     |
| After a deployment          | `@smoke` against the deployed environment (`BASE_URL=... npm run test:smoke`) |

## Definition of done for a feature

- Acceptance criteria are covered by automated tests at the lowest layer that can prove them
- Negative and boundary cases are covered, not just the happy path
- New UI passes the accessibility scan
- The pipeline is green, with no new flaky tests

## What isn't automated, on purpose

- **Exploratory testing**, which finds the bugs nobody thought to write a test for
- **Full screen-reader and keyboard passes**, since automated scans catch only part of accessibility issues
- **Visual design review**, since screenshot comparison would be noisy for an app this small
