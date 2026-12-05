# Run Math Banana locally

Use Git and Node.js 24 with npm to match the project's CI environment. Run the commands from the repository root unless a step says otherwise.

```bash
git clone https://github.com/JanudiRisaka/math-banana.git
cd math-banana
```

## Quick preview

Browse the [screenshot gallery](SCREENSHOTS.md) on GitHub without installing anything. To open Home and try the practice puzzle in Help locally, run:

```bash
npm --prefix client ci
npm --prefix client run dev -- --port 5173 --strictPort
```

Open [Home](http://localhost:5173) or [Help](http://localhost:5173/help). This preview covers the signed-out screens and practice puzzle. Account actions and scored rounds require the full app.

## Full app

### Install and copy the environment files

```bash
npm --prefix server ci
npm --prefix client ci
```

**Windows PowerShell**

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

**macOS or Linux**

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

If the files already exist, compare them with the examples and keep your current settings. Leave the example ports and URLs in place for local setup. Keep your connection string, secret, and mail credentials in `server/.env`. The repository ignores local environment files.

### Connect MongoDB and email

| Setting in `server/.env` | What to enter |
| --- | --- |
| `MONGO_URI` | A MongoDB connection string that includes a database name, such as `math_banana_demo`. Use MongoDB Atlas or a local MongoDB replica set so score saves can use transactions. |
| `JWT_SECRET` | A random value generated for this install. |
| `SMTP_USER` | Your email provider's SMTP login. For Gmail, use your full email address. |
| `SMTP_PASS` | Your provider's SMTP credential. The default Gmail setup uses a Google app password. |
| `SENDER_EMAIL` | An address your email provider lets you send from. For Gmail, use the same address as `SMTP_USER`. |

For Atlas, create a database user, add your current public IP address to the project's IP access list, and copy the connection string from the **Connect** dialog. Replace the placeholders and include your database name. [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)

To generate a secret, run this command and paste its output into `JWT_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For Gmail, enable 2-Step Verification and generate an app password if your account allows it. For a different provider, set `SMTP_HOST` and `SMTP_PORT` using its settings. The app uses TLS on port `465` and STARTTLS on other ports. A custom SMTP host defaults to port `587`. [Google app password setup](https://support.google.com/mail/answer/185833)

### Start both apps

In the first terminal:

```bash
npm --prefix server run dev
```

In a second terminal:

```bash
npm --prefix client run dev -- --port 5173 --strictPort
```

1. Open the [API health endpoint](http://localhost:5000/api/health). Expect JSON with `"status":"ok"`.
2. Open the [web app](http://localhost:5173). Sign up with a test inbox, request an OTP, and enter the code in the same browser. Pending signup expires after 30 minutes.
3. Play a round, then view **Profile** and **Leaderboard**. The live puzzle service needs internet access.

### Optional leaderboard demo data

Set the database name in `MONGO_URI` to a dedicated demo database called `math_banana_demo`. From the repository root, run:

```bash
node --env-file=server/.env server/scripts/seed-demo.mjs math_banana_demo
```

The script adds ten fictional players with scores and can be rerun without duplicating their records. Sign in with your own verified test account to view the leaderboard. The seeded accounts have no shared sign-in credentials.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The API health URL cannot connect | Check the backend console. The full API starts listening after MongoDB connects. Confirm the database user, URI, and Atlas IP access list. |
| The OTP never arrives | Check the spam folder and server console. Verify the SMTP login, credential, and sender address, then restart the server after changing `server/.env`. |
| Sign-in succeeds but protected pages redirect | Use `localhost` in both the browser URL and `VITE_API_BASE_URL`. Keep the frontend on port 5173 and make sure cookies are enabled. |
| The puzzle fails to load | Check your internet connection and select **Try Again**. You can still use the built-in practice puzzle in Help. |
| The round ends but the score does not save | Confirm that MongoDB supports transactions and the API is reachable, then select **Retry Save**. |
| The leaderboard is empty | Sign in and complete a round with a positive score, or seed the same demo database your running server uses. |

[Back to the README](../README.md) · [Run the tests](../qa/README.md)
