# gbSTEM Curriculum Website

<https://curriculum.gbstem.org/>

## Description

> Inspiring the Next Generation of STEM Innovators

The Greater Boston STEM Program delivers free introductory computer science, math, engineering, and science enrichment to elementary and middle school students.

This website is Greater Boston STEM Program's website for instructors to review their curriculums, password protected to limit access to just gbSTEM instructors. **It is primarily maintained by a rotating group of High School and college students.** Because of this, maintaining clear, readable code and robust documentation is highly prioritized.

See [AGENTS.md](AGENTS.md) for information we give to AI agents to help them understand and maintain this codebase.

See [TEST_PLAN.md](TEST_PLAN.md) for more information about how we test this codebase.

## Frameworks and Libraries

This project relies on several key modern web technologies:

- **[Next.js](https://nextjs.org)**: The core React framework used for building the site. We use the modern "App Router" (`app/` directory) for routing, server-side rendering, and static site generation.
  - _Learn more_: [Next.js Documentation](https://nextjs.org/docs) or the [Learn Next.js](https://nextjs.org/learn) tutorial.
- **[React](https://react.dev/)**: The underlying JavaScript library for building user interfaces and component-based architecture.
- **[TypeScript](https://www.typescriptlang.org/)**: A strongly typed programming language that builds on JavaScript, giving you better tooling and strict type-checking at any scale.
- **[Tailwind CSS](https://tailwindcss.com/)**: A utility-first CSS framework packed with classes that can be composed to build any design, directly in your markup.
- **[Headless UI](https://headlessui.com/)**: Unstyled, accessible interactive components (the navigation `Menu` and every `Dialog`), styled with the same Tailwind classes as everything else.
- **[Vitest](https://vitest.dev/) & [React Testing Library](https://testing-library.com/)**: Our unit test runner (see [Writing unit tests](#writing-unit-tests)). We write unit tests for components to ensure they render properly and maintain high code coverage, preventing regressions as the codebase is passed between different high school maintainers.
- **[Cypress](https://www.cypress.io/)**: Used for end-to-end integration tests, ensuring the live site functions correctly in a real browser.
- **[iron-session](https://github.com/vvo/iron-session)**: Used for secure, stateless, and encrypted session management. Cookies are encrypted on the server side and decrypted automatically.
- **[react-syntax-highlighter](https://github.com/react-syntax-highlighter/react-syntax-highlighter)**: Used to render formatted code snippets with robust syntax highlighting in curriculum views and code block creation modal previews.
- **[scratchblocks-react](https://github.com/scratchblocks/scratchblocks-react)**: Used to parse Scratch block text representation and render it as graphical Scratch programming blocks directly inside our lesson contents.

## Getting Started with Development

### 1. Environment Configuration

Before running the development server, you must configure your local environment variables:

1. Copy the `.env.example` file to create a `.env.local` file:

   ```bash
   cp .env.example .env.local
   ```

2. For general development, step 1 gives you everything you need. For special cases where you need access to production resources, you may edit `.env.local` to adjust the placeholder values with the actual service credentials.

> [!WARNING]
> **Never commit your `.env.local` file or actual secrets to GitHub.** This file is configured to be ignored by Git to prevent exposing sensitive API keys and credentials. For details on how `.env` files work and how to avoid exposing credentials, read the [dotenv environment secrets guide](https://github.com/motdotla/dotenv#should-i-commit-my-env-file) and [GitHub's guide on ignoring files](https://docs.github.com/en/get-started/getting-started-with-git/ignoring-files).

### 2. Firebase Emulator Suite (Local Development)

For local development and testing, it is **very important** to use the **Firebase Emulator Suite** to run local instances of Firebase products (Firestore, Authentication, and Storage).

Testing against a local emulator rather than the production database:

- **Protects Production Data**: Prevents accidental database corruption or unintended changes from local development bugs or testing.
- **Enables Risk-Free Testing**: Allows you to safely test writes, deletes, and complex updates without any fear of damaging real client or course records.
- **Offline Capability**: Allows you to run the application fully offline.

#### Seeding the Emulator

1. **Point to Local Emulators**: `.env.example` ships with the emulator environment variables already active, so a fresh `.env.local` routes client and server operations to the emulator by default:

   ```env
   FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
   FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
   STORAGE_EMULATOR_HOST="127.0.0.1:9199"
   ```

   The host and port values match the emulator configurations in `firebase.json`. Comment these out only if you intentionally want the app itself to talk to production Firestore instead of the emulator.

2. **Start the Emulator**: Set up and start the emulator suite locally:
   - Follow the official [Firebase Emulator Suite: Connect and Prototype](https://firebase.google.com/docs/emulator-suite/connect_and_prototype?database=Firestore) guide to set up the emulators on your local machine.
   - Start the emulators using the Firebase CLI:

     ```bash
     yarn emulators
     ```

3. **Seed the Emulator**: While the emulator is running, import the data by running:

   ```bash
   yarn db:seed
   ```

   By default this imports the committed synthetic fixture at `scripts/synthetic-seed-data.json` — no production credentials needed. It covers every real track and course with synthetic lesson titles and content, so it's safe to commit and safe to run in Continuous Integration (CI). This is also what CI uses to run the Cypress e2e suite (see `.github/workflows/ci.yml`); if you add a course in `app/data/tracks.ts` or change how the Cypress specs depend on seeded data (e.g. a spec that needs more version history rows for a given lesson), update this fixture to match.

The emulator is now seeded and ready for local development!

##### Seeding with Production Data

To test against representative, real production content instead of the synthetic fixture (e.g. to debug something that only reproduces with real data):

1. **Configure Production Credentials**: Open `.env.local` and ensure your production credentials (`NEXT_PUBLIC_FIREBASE_PROJECT_ID` or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`) are temporarily set. Make sure they are NOT commented out.
2. **Pull Live Data**: Download the data from the production collections by running:

   ```bash
   yarn db:pull
   ```

   This will download the `curriculum` and `curriculum_versions` collections and save them in a local, Git-ignored file named `firebase-backup.json`.

3. **Seed the Emulator from the Backup**: While the emulator is running (see steps 1-2 above), import the downloaded production data backup by running:

   ```bash
   yarn db:seed:prod
   ```

   The emulator is now seeded with live-representative records instead of the synthetic fixture.

> [!WARNING]
> By default, the Firestore emulator runs in-memory. This means all seeded data and modifications are lost whenever you restart the emulator. If you want to persist the database state across restarts, start the emulator with the `--import` and `--export-on-exit` flags:
>
> ```bash
> firebase emulators:start --log-verbosity=quiet --import=./emulator-data --export-on-exit
> ```
>
> Otherwise, you must re-run the seed script (`yarn db:seed`) every time you restart the emulator.

### 3. Run the Development Server

```bash
# install dependencies
yarn install

# run the development server
yarn dev

# automatically format code
yarn format

# check for style issues
yarn lint

# run unit tests
yarn test

# run real browser end-to-end integration tests
yarn cypress

# build for production
yarn build

# start a production-like server
yarn start
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result for `yarn dev` or `yarn start`. You can start editing any page or component, and when running in `yarn dev` mode, your changes will be reflected in the browser automatically.

### Writing unit tests

Unit tests live in `__tests__/` and run with [Vitest](https://vitest.dev/), configured in `vitest.config.mts`.

```bash
yarn test                                 # run every unit test once
npx vitest                                # watch mode: re-runs the affected tests as you save
npx vitest run __tests__/courses.test.ts  # just one file
```

The setup favours tests a newcomer can read and trust over raw speed:

- **Nothing is global.** Each file imports what it uses: `import { describe, it, expect, vi } from 'vitest'`.
- **Every test starts with fresh mocks.** Before each test, Vitest clears every mock's recorded calls, resets `vi.fn()`s to the implementation they were created with, and puts back anything replaced with `vi.spyOn`, `vi.stubGlobal` or `vi.stubEnv`. One test's `mockReturnValue` can't leak into the next, and you don't need `vi.clearAllMocks()` in a `beforeEach`. The flip side is that behaviour a mock should always have belongs in `vi.fn(impl)` or in a `beforeEach`, never in a `.mockReturnValue(...)` at the top of the file, which is wiped before the first test.
- **`vi.mock(...)` runs before your imports**, wherever it is written in the file, so the module under test only ever sees the mock. A variable that a mock factory uses straight away must be created with `vi.hoisted(() => ...)` (see `__tests__/actions.test.ts`). A module's default export goes under a `default` key: `vi.mock('./Thing', () => ({ default: FakeThing }))`.
- **Mocks every test needs** (the Firebase SDKs, the syntax highlighter's styles) and the cleanup that empties the page after each test live in `__tests__/setup.ts`.
- Vitest throws if code reads an export that a `vi.mock` factory didn't define. The error names the missing export, which you can add to the factory.

## Updating Dependencies

It is important to periodically update the project's dependencies to address security vulnerabilities, receive bug fixes, improve performance, and keep up with the latest Next.js and React features. Since this project is maintained by a rotating group of students, regular updates prevent the codebase from falling behind or becoming incompatible with modern deployment platforms like Vercel.

While GitHub Dependabot handles minor and patch dependency updates automatically, we still need to manually run `ncu` to catch major updates that Dependabot misses. Check `npx depcheck` occasionally to catch any missing dependencies. While doing this, also check for the latest yarn berry v4 package manager release and update `packageManager` at the bottom of `package.json` to use that instead.

For those manual updates, we use the [npm-check-updates (ncu)](https://github.com/raineorshine/npm-check-updates) tool to check for and apply updates. Refer to the [installation instructions](https://github.com/raineorshine/npm-check-updates#installation) to install it.

Once `ncu` is installed, follow this sequence of commands to update dependencies:

> [!IMPORTANT]
> **Pin TypeScript to version 6 (`^6.x.x`) due to Next.js not supporting v7 yet, `@types/node` to version 26 (`^26.x.x`) due to us configuring Vercel to use Node.js 26.x, and firebase/firebase-admin to their current versions**.
>
> When executing `ncu -u`, ensure TypeScript and `@types/node` are not upgraded to major versions beyond v6 and v24, which the commands below avoid, or manually revert their versions in `package.json` before installing.

```bash
# Update pinned dependencies (typescript to v6 and @types/node to v24) to their latest minor/patch versions
ncu -t minor -u firebase firebase-admin typescript "@types/node"

# Update all other dependencies in package.json to the latest versions
ncu --peer --reject firebase,firebase-admin,typescript,"@types/node" -u

# Install the updated packages and update yarn.lock
yarn install

# Run unit tests to verify no breaking changes were introduced
yarn test

# Start a development server and run the Cypress test suite
yarn dev &
yarn cypress

# Run lint checks to ensure code style consistency
yarn lint

# Go to http://localhost:3000 and do manual visual checks and tests

# Build the project for production to verify compatibility and compile-time checks
yarn build
```

After verifying that the tests, linting, and build pass successfully, commit and submit both `package.json` and `yarn.lock` to the repository.

## Deploy on Vercel

We use [Vercel](https://vercel.com/) for deployment. They are the creators and main sponsors of Next.js. You can preview changes by pushing branches to this repository, and preview and production URLs will automatically be provided by the Vercel bot.

## Directory and File Index

Below is an alphabetical list of the top-level directories and significant configuration files to help you navigate the codebase:

### Directories

- **`.github/`**: Contains GitHub configuration for GitHub, including our Dependabot configuration for automating minor and patch package updates, and our Continuous Integration (CI) test workflows.
- **`.husky/`**: Configuration for Husky, managing Git hooks like pre-commit formatting and linting.
- **`.next/`**: Automatically generated directory containing Next.js build output, route manifests, and cache.
- **`.vscode/`**: Contains Visual Studio Code workspace configuration settings, recommended extensions, and tasks.
- **`__tests__/`**: Contains all of our Vitest unit tests, plus `setup.ts`, which runs before each test file and holds the mocks every test needs. Tests are organized generally by route or component domain (e.g. `actions.test.ts`, `EditorModal.test.tsx`).
- **`app/`**: The core Next.js App Router directory. This handles the application's URL routing. Includes the `app/components/` subdirectory for reusable React UI components (like `EditorModal.tsx`, `renderContent.tsx`).
- **`cypress/`**: Contains our Cypress end-to-end integration tests and configurations, verifying the live site functions correctly in a real browser.
- **`lib/`**: Contains library utilities and centralized static data constants (like session configuration and iron-session helper definitions, and the security response headers in `security-headers.ts`).
- **`node_modules/`**: Automatically generated directory containing the project's dependencies.
- **`public/`**: Static assets such as images, logos, and icons that can be accessed publicly by the browser.
- **`scripts/`**: Contains developer utility scripts (e.g., Firestore sync scripts to pull/seed database).

### Files

- **`.env.example`**: Template file defining required local environment variables (pre-configured for the Firebase Emulator Suite).
- **`.firebaserc`**: Firebase project selection configuration.
- **`.gitignore`**: Specifies which files and directories Git should ignore (like `node_modules/` and `.next/`).
- **`.prettierignore`**: Specifies which files and directories Prettier should ignore when formatting.
- **`.prettierrc`**: Configuration rules for Prettier, ensuring consistent code formatting across the project.
- **`.yarnrc.yml`**: Configuration file for Yarn Berry (v4 package manager), defining package management settings.
- **`AGENTS.md`**: Custom rules and guidelines for AI coding agents interacting with the repository.
- **`CLAUDE.md`**: The conventions every AI coding session needs, linking to topic guides in `docs/` for the details.
- **`cypress.config.ts`**: The configuration file for our Cypress end-to-end testing environment.
- **`eslint.config.mjs`**: Configuration rules for ESLint, ensuring consistent code style and checking for common errors across the project.
- **`firebase.json`**: Configuration for local Firebase Emulator Suite ports and services.
- **`FIREBASE_SETUP.md`**: Setup guide for configuring Cloud Firestore and authentication for the curriculum editing system.
- **`firestore.rules`**: Firebase security rules defining read/write permissions for the Cloud Firestore database.
- **`LICENSE.md`**: License terms under which this project's code is distributed.
- **`next-env.d.ts`**: Automatically generated TypeScript declaration file that ensures the Next.js types are picked up by the compiler. Do not edit manually.
- **`next.config.ts`**: General Next.js build and server configuration file.
- **`package.json`**: Defines the project's details, scripts (like `yarn dev`), and dependencies (the npm packages we rely on).
- **`postcss.config.mjs`**: Configuration for PostCSS, typically used for transforming CSS with plugins.
- **`proxy.ts`**: Next.js middleware file for authentication, sliding session gating, and the per-request Content-Security-Policy.
- **`README.md`**: You are reading this file! It contains the project's onboarding documentation.
- **`vitest.config.mts`**: The unit test configuration. Next.js builds the app itself, so Vitest is the only thing that reads it.
- **`TEST_PLAN.md`**: Detailed markdown document describing the manual and Cypress automated E2E test scenarios.
- **`tsconfig.json`**: Configuration settings for the TypeScript compiler, including our path aliases (like `@/` mapping to the root).
- **`yarn.lock`**: An automatically generated file that locks down the exact versions of dependencies used, ensuring that all developers have identical, reproducible environments.
