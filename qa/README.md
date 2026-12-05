# Test Math Banana

Use the [setup guide](../docs/GETTING-STARTED.md) for the full app or start with the checks below. The [screenshot gallery](../docs/SCREENSHOTS.md) shows what each flow looks like.

## Automated checks

From the repository root, install the dependencies for the checks you want to run:

```bash
npm --prefix client ci
npm --prefix server ci
```

| Check | Command or guide | Covers |
| --- | --- | --- |
| Frontend unit tests | `npm --prefix client test` | Puzzle parsing, HTTP failures, and retry. |
| Backend tests | `npm --prefix server test` | API responses, account verification, password resets, and retry-safe score handling with test doubles. |
| Postman and Newman | [Instructions below](#postman-and-newman) | API health, validation, and signed-out access. A separate folder tests a verified account. |
| Chromium gameplay | [Instructions below](#chromium-gameplay) | Puzzle retry and one score-save request when time or lives run out. |
| Production build | `npm --prefix client run build` | Bundles the frontend into `client/dist`. |

[GitHub Actions](https://github.com/JanudiRisaka/math-banana/actions) runs these checks on pushes to `main` and pull requests targeting it. The [workflow file](../.github/workflows/ci.yml) lists the commands and versions.

### Postman and Newman

Import the [Math Banana collection](postman/math-banana.postman_collection.json) in Postman. For the **Smoke** folder, use the running API on port 5000. If you only want to run smoke checks, start Express without MongoDB or SMTP by running this from the repository root:

```bash
node --input-type=module -e "import app from './server/app.js'; app.listen(5000, '127.0.0.1')"
```

Run Newman in another terminal:

```bash
npm --prefix server run test:postman
```

With a different API port, append `-- --env-var baseUrl=http://localhost:5001`. Stop the smoke-only server before starting the full app on port 5000.

For **Signed-in regression**, run the [full app](../docs/GETTING-STARTED.md#full-app) with a dedicated test database and a verified test account. Set `testEmail` and `testPassword` in a local Postman environment and run the folder in order with the cookie jar enabled. It checks the session, rejected profile updates, game stats, leaderboard order, and logout.

To run that folder in Newman, point it to a private environment file outside the repository:

```bash
npx --yes newman@6.2.3 run qa/postman/math-banana.postman_collection.json --folder "Signed-in regression" --environment "/path/to/private-environment.json" --timeout-request 10000
```

### Chromium gameplay

Install the browser and start Vite. On Linux systems that lack browser libraries, run the install command with `--with-deps`.

```bash
npx --prefix client playwright install chromium
```

**Windows PowerShell**

```powershell
$env:VITE_API_BASE_URL = 'http://localhost:5173'
npm --prefix client run dev -- --port 5173 --strictPort
```

**macOS or Linux**

```bash
VITE_API_BASE_URL=http://localhost:5173 npm --prefix client run dev -- --port 5173 --strictPort
```

In a second terminal:

```bash
node client/e2e/round.cjs
```

The test supplies its own puzzle, auth, and score API responses. It can run with only the frontend server.

## Manual walkthrough

1. Visit **Home** and **Help**. Try a wrong answer and a correct answer in the practice puzzle.
2. With the full app running, sign up using a test inbox. Request a code, try an incorrect OTP, then use the correct code. The user record should appear only after the correct code is accepted.
3. Sign out, try a wrong password, and then sign in successfully. Run through **Forgot Password** and verify that both reset password fields can be shown and hidden.
4. Finish a round. Refresh **Profile** to see the saved results, then check **Leaderboard**. Use the [demo seed](../docs/GETTING-STARTED.md#optional-leaderboard-demo-data) if you want sample rankings.
5. Use **Update Profile** to save a username or avatar change and verify it after refresh.

Use the [manual test checklist](MANUAL-TESTING.md) to record the browser, commit, expected result, and actual result.

[Back to the README](../README.md)
