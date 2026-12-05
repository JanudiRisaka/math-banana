# Math Banana

Math Banana is a browser game where players solve timed arithmetic puzzles, earn points, and compete on a leaderboard. I built it for **CIS045-3 Distributed Service Architectures** at the University of Bedfordshire.

[Explore the screenshots](docs/SCREENSHOTS.md) · [Run locally](docs/GETTING-STARTED.md) · [Run the tests](qa/README.md) · [Read the architecture](docs/ARCHITECTURE.md)

[![Math Banana home page with the Start Adventure button](docs/screenshots/home.webp)](docs/SCREENSHOTS.md#home)

## Demo video

[Watch the Math Banana demo on YouTube](https://youtu.be/XH1LsUmkG2Q)

## What to review

| Start here | What you can see |
| --- | --- |
| [Gameplay](docs/SCREENSHOTS.md#play-and-track-scores) | Choose a difficulty, solve a puzzle, and see the round results and rankings. |
| [Account flows](docs/SCREENSHOTS.md#sign-in-sign-up-and-reset-your-password) | Sign up with email verification, sign in, and reset a password. |
| [Profile](docs/SCREENSHOTS.md#manage-your-profile) | Review personal stats, change the username, and choose an avatar. |
| [Quality checks](qa/README.md) | Run the API and browser checks or follow a short manual walkthrough. |
| [GitHub Actions](https://github.com/JanudiRisaka/math-banana/actions) | See build and test results by commit. |

| Challenge selection | Active round |
| --- | --- |
| [![Beginner, Advanced, and Expert challenge cards](docs/screenshots/challenge-selection.webp)](docs/SCREENSHOTS.md#choose-your-challenge) | [![An active puzzle showing the timer and lives](docs/screenshots/gameplay.webp)](docs/SCREENSHOTS.md#game) |

The [full screenshot gallery](docs/SCREENSHOTS.md) includes Home, Help, challenge selection, gameplay, round results, leaderboard, Profile, Update Profile, avatar selection, sign-in, signup, email OTP, and both password reset steps.

## How to play

Create an account and verify your email in the same browser. Choose a difficulty and solve for the missing digit. You start each round with three lives. A wrong answer costs one life, and the round ends when time or lives run out. Open **Help** for a practice puzzle.

| Difficulty | Time limit | Points per correct answer |
| --- | ---: | ---: |
| Beginner | 60 seconds | 100 |
| Advanced | 45 seconds | 150 |
| Expert | 30 seconds | 200 |

## Run locally

Use the [setup guide](docs/GETTING-STARTED.md) to choose a path.

- **Quick preview.** Run Home and Help with Node.js and npm. You can also run the signed-out API smoke checks without creating a database or email account.
- **Full app.** Connect your own MongoDB database and SMTP account to test signup, email codes, saved scores, profiles, and the leaderboard. The guide includes optional fictional leaderboard data.

## Architecture and coursework

The frontend uses React, Vite, Tailwind CSS, and Framer Motion. Express and MongoDB handle accounts, profiles, and saved scores. The app integrates with the Banana puzzle API, a mail provider via Nodemailer, and DiceBear avatars.

| Coursework concept | Where to look |
| --- | --- |
| Low coupling and high cohesion | [GameContext](client/src/context/GameContext.jsx) groups shared game state and score requests. [Game routes](server/routes/game.route.js) map endpoints to their handlers. |
| Event-driven programming | [GameBoard](client/src/components/Game/GameBoard.jsx) responds to timer ticks, answer submissions, and puzzle requests. |
| Interoperability | [The puzzle client](client/src/components/Game/fetchPuzzle.js) reads the Banana API response and validates the puzzle data. |
| Virtual identity | [AuthContext](client/src/context/AuthContext.jsx) tracks the signed-in session, and [Express auth middleware](server/middleware/userAuth.js) checks the session cookie on protected requests. |

See the [architecture notes](docs/ARCHITECTURE.md) for data flow and API locations, and the [event examples](docs/EVENTS.md) for gameplay and signup flows.

## Testing

Use the [QA guide](qa/README.md) to run the tests, import the Postman collection, and reproduce the browser walkthrough. The [manual checklist](qa/MANUAL-TESTING.md) lists the steps and expected results for individual cases.

## Reuse and credits

My original code is available under the [MIT License](LICENSE). If you reuse it, keep the copyright and license notice with the code. Fork or clone the repository, follow the setup guide with your own service accounts, then run the tests before modifying the project.

I used YouTube tutorials and AI assistance while learning and building this project. Third-party dependencies, tutorial materials, media, and service content retain their respective terms. See [credits and asset notes](docs/CREDITS.md) before redistributing media or using the project in coursework.
