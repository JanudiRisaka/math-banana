# Math Banana event flow

Math Banana responds to user actions, timer ticks, and API results. The [screen gallery](SCREENSHOTS.md) shows the visible result of each flow.

| Event | Where it is handled | What changes |
| --- | --- | --- |
| Choose a challenge | [Game](../client/src/pages/Game.jsx) | The app resets the round and opens the game board at the selected difficulty. |
| Puzzle request completes | [GameBoard](../client/src/components/Game/GameBoard.jsx) | The puzzle appears and the timer counts down. A failed request pauses play and shows **Try Again**. |
| Submit an answer | [GameBoard](../client/src/components/Game/GameBoard.jsx) | A correct answer adds points and loads another puzzle. A wrong answer removes one life. |
| Timer or lives run out | [GameBoard](../client/src/components/Game/GameBoard.jsx) and [Game](../client/src/pages/Game.jsx) | The result screen opens and the app saves the score. **Retry Save** sends the same round ID if the save could not be confirmed. |
| Submit the signup form | [SignUp](../client/src/pages/SignUp.jsx) | The API starts a pending signup and the app opens email verification. |
| Submit an OTP | [EmailVerify](../client/src/pages/EmailVerify.jsx) | A valid code finishes signup and starts the session. An incorrect or expired code shows a message. |
| Show or hide a reset password | [ResetPassword](../client/src/pages/ResetPassword.jsx) | The selected field switches between hidden and visible text without submitting the form. |
| Save profile changes | [UserContext](../client/src/context/UserContext.jsx) | The API saves the account changes and the interface updates the current profile. |

See the [architecture notes](ARCHITECTURE.md) for the data flow and API routes.
