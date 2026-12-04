# Math Banana testing

## Manual testing

Start the app using the [local setup guide](../README.md#run-locally). Use a dedicated test database and test accounts whose inboxes you can access. Use a private browser window for signed-out cases.

| ID | What to test | Steps | Expected result |
| --- | --- | --- | --- |
| MAN-01 | Signed-out access | Open the home page, click **Start Adventure**, then open `/profile` directly. | Both actions lead to sign-in. |
| MAN-02 | Required sign-in field | Enter only a password and click **Sign In**. | The browser prompts for an email and stays on sign-in. |
| MAN-03 | Registration and verification | Sign up with a fresh test email, check the inbox, and enter the OTP. | An OTP arrives and a valid OTP verifies the account. |
| MAN-04 | Wrong password | Sign in with a verified test email and the wrong password. | The app shows an error and keeps the visitor signed out. |
| MAN-05 | Correct answer | Sign in, choose **Beginner**, and correctly solve the first live puzzle. | The score increases by 100 and all three lives remain. |
| MAN-06 | Lives and Game Over | Start a fresh round and submit three wrong answers before time is up. | Each wrong answer removes one life. The third ends the round. |
| MAN-07 | Timer and saved score | Note your games played, start a round, and let time expire. Refresh your profile after Game Over. | Game Over appears and games played increases by one. |
| MAN-08 | Leaderboard ranking | Finish rounds with two test accounts with different positive high scores in a clean test database. Open the leaderboard. | The account with the higher score appears first. |
| MAN-09 | Password reset | Request a reset code, use it to set a new password, and try signing in with both passwords. | The old password fails and the new password works. |

Record the case ID, commit, browser, expected result, actual result, and Pass, Fail, or Blocked. For failures, attach a screenshot or network response with credentials removed.

## Postman and Newman

Import [the Math Banana collection](postman/math-banana.postman_collection.json) into Postman. The default API URL is `http://localhost:5000`.

- Run **Smoke** for API health, validation, and signed-out access. Some errors use HTTP 200 with `success: false`. The tests check both the status and the response body.
- Run **Signed-in regression** with the full local app and a verified test account. Set `testEmail` and `testPassword` in a local Postman environment. Keep the cookie jar enabled and run the folder in order. It checks session cookies, rejected profile changes, game stats, leaderboard order, and logout.

With the API listening, run the smoke folder from the repository root:

```bash
npm exec --yes --package=newman@6.2.1 -- newman run qa/postman/math-banana.postman_collection.json --folder Smoke
```

## Playwright and Selenium

With the app running locally, run the sign-in checks from the repository root:

```bash
npm exec --prefix client -- playwright install chromium
node client/e2e/auth.cjs
```

The Selenium tests use JavaScript and Google Chrome. Selenium Manager resolves a matching ChromeDriver when needed. From the repository root, install the client dependencies and run:

```bash
npm --prefix client ci
npm --prefix client run test:selenium
```

The browser smoke suites default to `http://localhost:5173`. Set `QA_CLIENT_URL` if using a different frontend URL and configure the app's API and CORS settings to match.

## Git and GitHub Actions

Commit testing changes on a branch and open a PR targeting `main`. The [Build and test workflow](../.github/workflows/ci.yml) runs the Newman smoke folder, Playwright gameplay and sign-in checks, and Selenium navigation. It serves the Express app without a database for signed-out smoke tests, and the gameplay test mocks API calls. Use the manual cases and signed-in Postman folder for the database, live puzzles, and email flows.
