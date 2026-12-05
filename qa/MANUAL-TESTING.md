# Math Banana manual test cases

Use the [local setup instructions](../docs/GETTING-STARTED.md) and the [screen gallery](../docs/SCREENSHOTS.md) as a guide. For account and gameplay cases, use a test database, a test email inbox, and a verified test account. Use a fresh private window for signed-out cases. Run each case separately and record the browser, commit, and actual result.

## Smoke tests

| ID | Starting condition | Steps | Expected result |
| --- | --- | --- | --- |
| MB-01 | Signed out | Open the home page. Click **Start Adventure**. | The sign-in form opens with email and password fields. |
| MB-02 | Verified test account | Sign in with valid credentials. Open **Profile**, then refresh. | The profile shows the same account after refresh. |
| MB-03 | Signed in | Open the game. Pick **Beginner** and wait for the puzzle. | The puzzle loads. The round starts with three lives, zero points, and a 60-second countdown. |

## Functional and regression tests

| ID | Starting condition | Steps | Expected result |
| --- | --- | --- | --- |
| MB-04 | Signed out | Open `/profile` directly. | The app redirects to `/signin`. |
| MB-05 | Signed out | Enter a password but leave email blank. Click **Sign In**. | The app asks for an email address. The sign-in form remains open. |
| MB-06 | Signed out, existing test account | Enter the test account's email and an incorrect password. Click **Sign In**. | The app shows a sign-in error and stays on the sign-in page. |
| MB-07 | Signed out, sign-in form open | Type a test password. Click **Show password**, then **Hide password**. | The same text becomes visible and then masked again. The form remains open. |
| MB-08 | Signed in | Start a fresh round at each difficulty. Note the starting timer, then solve the first puzzle correctly. | Beginner starts at 60 seconds and adds 100 points. Advanced starts at 45 seconds and adds 150. Expert starts at 30 seconds and adds 200. A correct answer preserves lives and loads another puzzle. |
| MB-09 | Signed in, active Beginner round | Submit a known wrong answer three times before time runs out. | Each wrong answer costs one life and leaves the score unchanged. The third ends the round and shows **Game Over**. |
| MB-10 | Signed in, active Expert round | Let the timer reach zero without submitting an answer. | The round ends and the results screen appears. |
| MB-11 | Signed in, DevTools open | Block only the Banana puzzle request (`https://marcconrad.com/uob/banana/api.php`). Start a round. Remove the block and click **Try Again**. | The app shows a puzzle error and disables answer submission. The timer resumes after the retry loads a puzzle. |
| MB-12 | Signed in, fresh test account | Note games played in **Profile**. Finish one round, reopen **Profile**, and refresh. | Games played increases by exactly one and remains at that value after refresh. |
| MB-13 | Fresh test email | Sign up and request an OTP. Try a wrong code, then enter the correct code. | The wrong code shows an error. MongoDB creates the user only after the correct code, and the player is signed in. |
| MB-14 | Signed out, existing test account | Open **Forgot Password**, request a code, and toggle both password fields independently. Complete the reset. | Each eye button changes only its own field. The new password works after reset and the old password fails. |
| MB-15 | Signed in | Open **Update Profile**, change the username or avatar, save, and refresh. | The saved details remain visible after reload. |
| MB-16 | Signed out or signed in | Open **Help** and try a wrong and correct answer in the practice puzzle. | The page gives feedback, and the difficulty cards match the game timer and points. |

## Record your results

Mark each case **Pass**, **Fail**, **Blocked**, or **Not run**. Use **Blocked** when a required service or test account is unavailable. For a failure, record the steps, expected and actual results, and a screenshot or relevant DevTools response.

| Case | Browser and commit | Actual result | Status | Evidence or bug link |
| --- | --- | --- | --- | --- |
| MB-01 | | | Not run | |
