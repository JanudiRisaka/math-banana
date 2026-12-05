# Math Banana

Math Banana is a browser game where players solve timed arithmetic puzzles, earn points, and compete on a leaderboard. I built it for **CIS045-3 Distributed Service Architectures** at the University of Bedfordshire.

## Screenshots

![Math Banana home page with the Start Adventure button](docs/screenshots/home.webp)

The [full screenshot gallery](docs/SCREENSHOTS.md) follows the app from signup and OTP verification through gameplay, the leaderboard, profile editing, and password reset.

## How to play

Sign up, verify your email, and choose a difficulty. Email verification creates your account and signs you in. Finish signup in the same browser within 30 minutes. Each game starts with three lives. Correct answers earn points and wrong answers cost a life. The game ends when the timer runs out or you run out of lives. Your profile shows your high score and daily streak. Open [Help](docs/SCREENSHOTS.md#help) to practice a puzzle and see how the scoring works.

| Difficulty | Time limit | Points per correct answer |
| --- | ---: | ---: |
| Beginner | 60 seconds | 100 |
| Advanced | 45 seconds | 150 |
| Expert | 30 seconds | 200 |

![Example Math Banana puzzle from the in-game help page](client/src/assets/images/helpExample.png)

## Run locally

You need Node.js and npm (the frontend build was verified on Node.js 24), a MongoDB Atlas connection or another transaction-capable MongoDB deployment, and an SMTP account for email verification and password resets.

```bash
git clone https://github.com/JanudiRisaka/math-banana.git
cd math-banana
npm --prefix server ci
npm --prefix client ci
```

Copy [server/.env.example](server/.env.example) to `server/.env` and [client/.env.example](client/.env.example) to `client/.env`. Fill in the server settings below and keep the local defaults for ports and URLs.

| Server variable | Value |
| --- | --- |
| `MONGO_URI` | MongoDB connection URI with a database name |
| `JWT_SECRET` | A newly generated random secret |
| `SMTP_USER` | SMTP login. Use your full Gmail address for the default setup. |
| `SMTP_PASS` | SMTP password. For Gmail, use a [Google app password](https://support.google.com/mail/answer/185833). |
| `SENDER_EMAIL` | The sending address. For Gmail, use the same address as `SMTP_USER`. |

From the repository root, run these in separate terminals:

```bash
npm --prefix server run dev
```

```bash
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173). The API listens on port 5000 by default. Open [the health endpoint](http://localhost:5000/api/health) to check that it responds.

### Email setup

The default SMTP settings use Gmail. Enable 2-Step Verification on your Google Account, create an app password, and fill in these values in `server/.env`.

```dotenv
SMTP_USER=
SMTP_PASS=
SENDER_EMAIL=
```

For another SMTP provider, also set `SMTP_HOST` and `SMTP_PORT` from your provider's settings. The app uses TLS on port `465` and requires STARTTLS on other ports. A custom host defaults to port `587`. Keep the SMTP credentials in the server environment and restart the server after changes.

## Demo data

For a recording or screenshots, point `MONGO_URI` in `server/.env` to a dedicated demo database named `math_banana_demo`. After installing the server dependencies, run this from the repository root:

```bash
node --env-file=server/.env server/scripts/seed-demo.mjs math_banana_demo
```

This adds ten fictional players and their scores. You can run it again without adding duplicates. Sign in with your own test account, then open **Leaderboard** to see the demo players.

## Architecture and coursework

The React/Vite client fetches puzzles directly from the [Banana API](https://marcconrad.com/uob/banana/doc.php). The Express API manages authentication, profiles, and scores in MongoDB. Nodemailer sends verification and reset emails through the configured SMTP provider, and DiceBear provides avatars.

| Coursework concept | Where to look |
| --- | --- |
| Low coupling and high cohesion | [GameContext](client/src/context/GameContext.jsx) groups shared game state and score requests. [Game routes](server/routes/game.route.js) map endpoints to their handlers. |
| Event-driven programming | In [GameBoard](client/src/components/Game/GameBoard.jsx), timer ticks update the countdown and answer submissions update score or lives. |
| Interoperability | [GameBoard](client/src/components/Game/GameBoard.jsx) consumes an external JSON response with a puzzle image URL and its solution. |
| Virtual identity | [AuthContext](client/src/context/AuthContext.jsx) manages the signed-in session. The server’s [auth middleware](server/middleware/userAuth.js) verifies the JWT cookie on protected requests. |

See the [architecture notes](docs/ARCHITECTURE.md) and [event examples](docs/EVENTS.md) for more detail.

## Testing

[GitHub Actions](https://github.com/JanudiRisaka/math-banana/actions) runs these checks on pushes to `main` and pull requests targeting it:

| Check | Coverage |
| --- | --- |
| `npm --prefix client test` | Puzzle parsing, failed HTTP responses, and retry after a network error. |
| `npm --prefix server test` | API health, signed-out access, OTP and account handling, and repeated score submissions. |
| `npm --prefix server run test:postman` | Newman checks API health, request validation, and signed-out access. |
| `npm --prefix client run build` | Production frontend build. |
| [Chromium gameplay](client/e2e/round.cjs) | Puzzle retry and timer recovery, plus one score-save request when time or lives run out. The browser test uses mock API responses. |

### Postman and Newman

Import the [Math Banana collection](qa/postman/math-banana.postman_collection.json) into Postman. With the API running locally on port 5000, run the smoke tests from the repository root.

```bash
npm --prefix server run test:postman
```

GitHub Actions runs the **Smoke** folder against Express without a database or test credentials. To use a different port locally, pass `-- --env-var baseUrl=http://localhost:5001` to the command.

For **Signed-in regression**, start the full app with a test database. Set `testEmail` and `testPassword` in a local Postman environment, use a verified test account, and run the folder in order with the cookie jar enabled. These checks cover the session, rejected profile updates, game stats, leaderboard order, and logout.

To automate that folder too, save a private Postman environment JSON with those two variables outside the repository and pass its path to Newman.

```bash
npx --yes newman@6.2.3 run qa/postman/math-banana.postman_collection.json --folder "Signed-in regression" --environment "/path/to/private-environment.json" --timeout-request 10000
```

### Live-service checks before submission

1. Sign up with a fresh test email. Confirm the OTP page opens and MongoDB has no user record until you submit the correct code. Sign out and sign in again.
2. Use **Forgot password?** to request a reset code. Toggle both password fields, set a new password, and confirm it works.
3. Play a round against the live Banana API. Refresh the profile and confirm the completed round is reflected in the stats.
4. Play with a second test account and confirm the leaderboard ranks both accounts by high score.

Record results in the [manual test checklist](qa/MANUAL-TESTING.md) after running the app with a test database and mail configuration.
