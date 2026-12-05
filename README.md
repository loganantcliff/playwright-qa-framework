# Playwright QA Framework

[![Tests](https://github.com/loganantcliff/playwright-qa-framework/actions/workflows/playwright.yml/badge.svg)](https://github.com/loganantcliff/playwright-qa-framework/actions/workflows/playwright.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-blue)

A test automation framework built with Playwright and TypeScript. It covers **UI, API, contract and accessibility testing**, runs on every push and every night through GitHub Actions, and is built the way I'd set up a framework for a team: easy to read, quick to extend, and reliable in CI.

It tests **Demo Shop**, a small store app (login, catalog, cart, checkout, orders) that's included in this repo. Because the app ships with the tests, the suite never fails because someone else's demo site is down.

## At a glance

|                      |                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------ |
| **61 tests**         | 35 API, 19 UI, 4 accessibility, 3 mobile smoke                                       |
| **Under 30 seconds** | full run, fully parallel                                                             |
| **0 flaky**          | 305 of 305 passed across 5 back-to-back parallel runs                                |
| **3 defects found**  | 1 pricing logic defect (documented), 2 fixed: see [docs/DEFECTS.md](docs/DEFECTS.md) |

![Playwright HTML report: 61 passed, 0 flaky](docs/images/test-report.png)

## What's inside

- **Page Object Model.** Each page's locators and actions live in one class ([`src/pages`](src/pages)). When the UI changes, the fix happens in one place, not in fifty tests.
- **Custom fixtures** ([`src/fixtures`](src/fixtures/index.ts)). Tests ask for what they need (`productsPage`, `customer`, `signedInUser`) and get it ready to use. A test reads like the business scenario it checks.
- **Isolated test data.** Every test that changes state gets a **brand-new user** created through the API. No shared accounts, so tests can run in any order and in parallel without stepping on each other.
- **API-first setup.** UI tests log in and fill carts through the API, then test only the screen they care about. That makes them faster and less brittle than clicking through every step.
- **Contract testing.** API responses are validated against [zod schemas](src/api/schemas.ts) with a custom `toMatchSchema` matcher, so a renamed or retyped field fails with a clear list of mismatches.
- **Data-driven tests.** Negative cases (bad logins, invalid ZIP codes, bad quantities, pricing rules) are tables. Adding a case is one line.
- **UI-to-API cross-checks.** The end-to-end checkout test confirms the order on screen **and** in the system of record.
- **Accessibility testing** with axe-core against WCAG 2.1 A/AA, including the form's error state.
- **Known-defect handling.** A real pricing defect is tracked with `test.fail()` and an issue annotation. The suite stays green, the defect stays visible, and the test flags itself once the bug is fixed.
- **Guardrails in CI.** ESLint with Playwright rules (hard sleeps and `force: true` are banned), strict TypeScript, `forbidOnly` so a stray `test.only` can't shrink the run, and one retry, so flaky tests get reported rather than hidden.

## Project structure

```
├── app/                    Demo Shop: the app under test (Express + plain HTML)
├── src/
│   ├── api/                Typed API client and zod contract schemas
│   ├── data/               Test data builders and seeded accounts
│   ├── fixtures/           Custom Playwright fixtures and the toMatchSchema matcher
│   ├── pages/              Page objects
│   └── utils/
├── tests/
│   ├── api/                Auth, catalog, cart, orders, pricing rules
│   ├── ui/                 Login, cart, checkout (desktop, plus mobile smoke)
│   └── a11y/               axe-core WCAG scans
├── docs/
│   ├── TEST-STRATEGY.md    How and why the suite is organized
│   └── DEFECTS.md          Defects this suite found
└── .github/workflows/      CI pipeline
```

## Running it

Requires Node.js 20 or later.

```bash
npm ci
npx playwright install chromium

npm test                 # everything (starts the app automatically)
npm run test:smoke       # @smoke tests only
npm run test:api         # API project only
npm run test:headed      # watch the UI tests run in a browser
npm run report           # open the HTML report from the last run
```

To run against another environment, set `BASE_URL` and the built-in app server is skipped:

```bash
BASE_URL=https://staging.example.com npm test
```

## Tags

| Tag             | Purpose                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `@smoke`        | Critical paths: log in, add to cart, check out. Quick deployment check. Also runs on a mobile viewport. |
| `@regression`   | Full functional coverage, including negative and edge cases                                             |
| `@a11y`         | Automated accessibility scans                                                                           |
| `@security`     | Access-control checks, such as one user reading another user's order                                    |
| `@known-defect` | Tests that document an open defect and are expected to fail                                             |

Run any tag with `npx playwright test --grep @tag`.

## CI pipeline

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) runs on every push and pull request, and nightly at 2 AM Eastern:

1. **Lint and type check.** Runs first, so browser time isn't spent on code that doesn't compile.
2. **Playwright tests.** Failures are annotated inline on the pull request. The HTML report is uploaded on every run, and traces, screenshots and videos are uploaded for failures.

## Design decisions

- **The app under test lives in the repo.** Public practice sites change, rate-limit and go down. A portfolio suite that fails for reasons outside its control proves nothing.
- **Most coverage sits at the API layer.** API tests run in milliseconds and rarely flake. UI tests cover what only the UI can show: rendering, navigation and form behavior.
- **Locators follow what users see.** Roles and labels come first (`getByRole`, `getByLabel`), and `data-testid` is used only where there's no accessible name. As a side effect, the tests check accessibility.
- **Expected values are written by hand.** Pricing tests use worked-out numbers, not the app's own formula, so a bug in the formula can't also hide in the test.

More detail in [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md).

## About

Built by **Logan Antcliff**, QA engineering leader. I build QA functions and automation programs from the ground up: test strategy, frameworks, CI/CD quality gates, and AI-assisted testing.
