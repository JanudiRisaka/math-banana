# Math Banana frontend

The React and Vite client provides the home and Help pages, timed puzzle rounds, leaderboard, profile, and account forms.

## Run locally

From the repository root, install the frontend dependencies, copy `client/.env.example` to `client/.env`, and start Vite.

```bash
npm --prefix client ci
npm --prefix client run dev
```

The example environment uses the backend on port 5000. Start the [Express backend](../docs/GETTING-STARTED.md#full-app) in another terminal for sign-in, email codes, profiles, and saved scores.

## Routes

| Route | What you can do |
| --- | --- |
| `/` | Open the home page and start the game. |
| `/help` | Practice a puzzle and compare difficulties. |
| `/game` | Choose a challenge and play after signing in. |
| `/leaderboard` | See the high-score rankings after signing in. |
| `/profile` | View and update your profile after signing in. |
| `/signin`, `/signup` | Sign in or start creating an account. |
| `/verify-email` | Enter an OTP to finish signup. |
| `/reset-password` | Request a code and choose a new password. |

See the [screen gallery](../docs/SCREENSHOTS.md) for the current interface, the [architecture notes](../docs/ARCHITECTURE.md) for the client and API flow, and the [manual test cases](../qa/MANUAL-TESTING.md) for browser checks.
