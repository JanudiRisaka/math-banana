import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../app.js';
import transporter from '../config/nodemailer.js';
import User from '../models/user.model.js';
import Game from '../models/game.model.js';
import GameRound from '../models/gameRound.model.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
  }
});

test('health endpoint reports that the API is running', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, 'ok');
  assert.ok(Number.isFinite(Date.parse(body.timestamp)));
});

test('unknown API routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Endpoint not found' });
});

test('game stats require a signed-in session', async () => {
  const response = await fetch(`${baseUrl}/api/game/stats`);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.message, 'Not Authorized. Login Again');
});

function postAuth(route, body, cookie) {
  return fetch(`${baseUrl}/api/auth/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body),
  });
}

test('signup reports a database outage and can succeed on retry', async t => {
  setMailTestEnvironment(t);
  const credentials = {
    username: 'Player',
    email: 'player@example.com',
    password: 'TestPassword123',
    confirmPassword: 'TestPassword123',
  };
  const lookup = t.mock.method(User, 'findOne', async () => {
    throw Object.assign(new Error('getaddrinfo ENOTFOUND private-db.example.com'), {
      name: 'MongoServerSelectionError',
    });
  });
  const save = t.mock.method(User.prototype, 'save', async function () {});

  const unavailable = await postAuth('signup', credentials);
  assert.equal(unavailable.status, 503);
  assert.deepEqual(await unavailable.json(), {
    success: false,
    message: 'The database is temporarily unavailable. Please try again.',
  });
  assert.equal(save.mock.callCount(), 0);

  lookup.mock.mockImplementation(async () => null);
  const registered = await postAuth('signup', credentials);
  assert.equal(registered.status, 202);
  assert.equal((await registered.json()).email, credentials.email);
  assert.equal(save.mock.callCount(), 0);

  lookup.mock.mockImplementation(async () => ({ email: credentials.email }));
  const existing = await postAuth('signup', credentials);
  assert.equal(existing.status, 409);
  assert.equal(save.mock.callCount(), 0);
});

function setMailTestEnvironment(t) {
  const settings = {
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-password',
    SENDER_EMAIL: 'sender@example.com',
    JWT_SECRET: 'test-session-secret',
  };
  for (const [key, value] of Object.entries(settings)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
}

test('signup creates a verified user only after checking the emailed OTP', async t => {
  setMailTestEnvironment(t);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const details = { username: 'Player', email: 'fresh@example.com', password: 'TestPassword123' };
  let user = null;
  t.mock.method(User, 'findOne', async () => user);
  const create = t.mock.method(User, 'create', async data => {
    user = { ...data, _id: '507f1f77bcf86cd799439011' };
    return user;
  });
  const mail = t.mock.method(transporter, 'sendMail', async () => {});
  const savedCookie = response => response.headers.getSetCookie().find(cookie => cookie.startsWith('pending_signup='));
  const cookieValue = response => savedCookie(response).split(';')[0];

  const pending = await postAuth('signup', { ...details, confirmPassword: details.password });
  assert.equal(pending.status, 202);
  assert.match(savedCookie(pending), /HttpOnly/);
  assert.ok(!savedCookie(pending).includes(details.email));
  assert.equal(pending.headers.getSetCookie().length, 1);
  const pendingCookie = cookieValue(pending);

  const noCookie = await postAuth('send-verify-otp', { email: details.email });
  assert.equal(noCookie.status, 404);
  assert.equal(mail.mock.callCount(), 0);

  const sent = await postAuth('send-verify-otp', { email: details.email }, pendingCookie);
  assert.equal((await sent.json()).success, true);
  assert.equal(mail.mock.calls[0].arguments[0].to, details.email);
  const code = mail.mock.calls[0].arguments[0].text.match(/\b\d{6}\b/)[0];
  const otpCookie = cookieValue(sent);
  const wrong = await postAuth('verify-email', {
    email: details.email, otp: code === '123456' ? '234567' : '123456',
  }, otpCookie);
  assert.equal((await wrong.json()).message, 'Invalid OTP');

  now += 5 * 60 * 1000 + 1;
  const expired = await postAuth('verify-email', { email: details.email, otp: code }, otpCookie);
  assert.equal((await expired.json()).message, 'OTP expired');
  assert.equal(create.mock.callCount(), 0);

  const resent = await postAuth('send-verify-otp', { email: details.email }, otpCookie);
  const latestCode = mail.mock.calls[1].arguments[0].text.match(/\b\d{6}\b/)[0];
  const latestCookie = cookieValue(resent);
  const verified = await postAuth('verify-email', { email: details.email, otp: latestCode }, latestCookie);
  assert.equal((await verified.json()).success, true);
  assert.ok(verified.headers.getSetCookie().some(cookie => cookie.startsWith('token=')));
  assert.match(savedCookie(verified), /^pending_signup=;/);
  assert.equal(create.mock.callCount(), 1);
  assert.equal(user.isAccountVerified, true);
  assert.ok(await bcryptjs.compare(details.password, user.password));

  const replay = await postAuth('verify-email', { email: details.email, otp: latestCode }, latestCookie);
  assert.equal(replay.status, 409);
  assert.equal(create.mock.callCount(), 1);
});

test('sign-in and an existing session require email verification', async t => {
  setMailTestEnvironment(t);
  const credentials = { email: 'pending@example.com', password: 'TestPassword123' };
  const user = {
    _id: '507f1f77bcf86cd799439011',
    isAccountVerified: false,
    password: await bcryptjs.hash(credentials.password, 4),
  };
  t.mock.method(User, 'findOne', async () => user);
  t.mock.method(User, 'exists', async filter => {
    assert.deepEqual(filter, { _id: user._id, isAccountVerified: true });
    return user.isAccountVerified ? { _id: user._id } : null;
  });
  const session = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
  const checkSession = () => fetch(`${baseUrl}/api/auth/is-auth`, {
    headers: { Cookie: `token=${session}` },
  });

  const pending = await postAuth('signin', credentials);
  assert.equal(pending.status, 403);
  assert.equal((await pending.json()).code, 'EMAIL_VERIFICATION_REQUIRED');
  assert.equal(pending.headers.get('set-cookie'), null);
  assert.equal((await checkSession()).status, 403);

  user.isAccountVerified = true;

  const accepted = await postAuth('signin', credentials);
  assert.equal((await accepted.json()).success, true);
  assert.match(accepted.headers.get('set-cookie'), /^token=/);
  assert.equal((await (await checkSession()).json()).success, true);
});

test('sign-in shows the same error for a wrong password and an unknown email', async t => {
  const email = 'player@example.com';
  const password = await bcryptjs.hash('CorrectPassword123', 4);
  t.mock.method(User, 'findOne', async query => query.email === email ? { password } : null);

  for (const address of [email, 'unknown@example.com']) {
    const response = await postAuth('signin', { email: address, password: 'wrong' });
    assert.deepEqual(await response.json(), {
      success: false,
      message: 'Incorrect email or password. Check your details and try again.',
    });
    assert.equal(response.headers.get('set-cookie'), null);
  }
});

test('a short reset password is rejected before changing the account', async t => {
  const findUser = t.mock.method(User, 'findOne', async () => null);
  const response = await postAuth('reset-password', {
    email: 'player@example.com', otp: '123456', newPassword: 'short',
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Use at least 8 characters for your password.');
  assert.equal(findUser.mock.callCount(), 0);
});

test('repeated round saves count once while different rounds update the score', async t => {
  setMailTestEnvironment(t);
  const userId = '507f1f77bcf86cd799439011';
  const submitted = new Set();
  let game = { _id: userId, gamesPlayed: 0, wins: 0, totalScore: 0 };
  const transaction = {
    withTransaction: async run => run(),
    endSession: async () => {},
  };
  t.mock.method(User, 'exists', async () => ({ _id: userId }));
  t.mock.method(mongoose, 'startSession', async () => transaction);
  t.mock.method(GameRound, 'init', async () => {});
  t.mock.method(GameRound, 'exists', ({ _id }) => ({
    session: async session => {
      assert.equal(session, transaction);
      return submitted.has(_id);
    }
  }));
  t.mock.method(GameRound, 'create', async ([receipt], { session }) => {
    assert.equal(session, transaction);
    assert.equal(receipt.user, userId);
    submitted.add(receipt._id);
  });
  t.mock.method(Game, 'findOne', () => ({ session: async () => game }));
  const update = t.mock.method(Game, 'findOneAndUpdate', async (filter, changes, options) => {
    assert.deepEqual(filter, { user: userId, _id: userId });
    assert.equal(options.session, transaction);
    game = {
      ...game, ...changes.$set,
      gamesPlayed: game.gamesPlayed + changes.$inc.gamesPlayed,
      wins: game.wins + changes.$inc.wins,
      totalScore: game.totalScore + changes.$inc.totalScore,
    };
    return game;
  });

  const cookie = jwt.sign({ userId }, process.env.JWT_SECRET);
  const saveRound = round => fetch(`${baseUrl}/api/game/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: `token=${cookie}` },
    body: JSON.stringify(round),
  });
  const firstRound = { roundId: '79d565b8-1249-4477-b318-abf60790865f', score: 150 };
  const first = await saveRound(firstRound);
  assert.equal(first.status, 200);
  const retry = await saveRound(firstRound);
  assert.deepEqual(await retry.json(), await first.json());
  assert.equal(update.mock.callCount(), 1);
  assert.equal(game.gamesPlayed, 1);

  const second = await saveRound({ roundId: 'adf53809-de27-44b2-8ed3-156b207451b4', score: 200 });
  assert.equal((await second.json()).data.highScore, 200);
  assert.equal(update.mock.callCount(), 2);
  assert.equal(game.gamesPlayed, 2);
  assert.equal(game.totalScore, 350);
});

test('profile updates reject invalid photos without changing the account', async t => {
  setMailTestEnvironment(t);
  const userId = '507f1f77bcf86cd799439011';
  t.mock.method(User, 'exists', async () => ({ _id: userId }));
  t.mock.method(User, 'findById', async () => ({ _id: userId }));
  const write = t.mock.method(User, 'findByIdAndUpdate', () => {});
  const token = jwt.sign({ userId }, process.env.JWT_SECRET);

  for (const avatar of ['data:image/svg+xml;base64,AA==', 'data:image/jpeg;base64,AA==', 'not-a-url']) {
    const response = await fetch(`${baseUrl}/api/user/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `token=${token}` },
      body: JSON.stringify({ avatar }),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).success, false);
  }
  assert.equal(write.mock.callCount(), 0);
});

test('deleting an account clears the sign-in cookie after the transaction commits', async t => {
  setMailTestEnvironment(t);
  const previousEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  t.after(() => {
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
  });

  const email = 'player@example.com';
  const password = 'TestPassword123';
  const userId = '507f1f77bcf86cd799439011';
  const user = { _id: userId, password: await bcryptjs.hash(password, 4), isAccountVerified: true };
  const operations = [];
  const transaction = {
    startTransaction: () => operations.push('start'),
    commitTransaction: async () => operations.push('commit'),
    abortTransaction: async () => operations.push('abort'),
    endSession: () => operations.push('end'),
  };
  t.mock.method(User, 'findOne', async () => user);
  t.mock.method(User, 'exists', async () => ({ _id: userId }));
  t.mock.method(mongoose, 'startSession', async () => transaction);
  const deleteGames = t.mock.method(Game, 'deleteMany', async (filter, options) => {
    assert.deepEqual(filter, { user: userId });
    assert.equal(options.session, transaction);
    return { deletedCount: 2 };
  });
  t.mock.method(GameRound, 'deleteMany', async (filter, options) => {
    assert.deepEqual(filter, { user: userId });
    assert.equal(options.session, transaction);
  });
  t.mock.method(User, 'findByIdAndDelete', async (id, options) => {
    assert.equal(id, userId);
    assert.equal(options.session, transaction);
    return user;
  });

  const signedIn = await postAuth('signin', { email, password });
  const signInCookie = signedIn.headers.get('set-cookie');
  assert.match(signInCookie, /^token=/);
  const deleteAccount = () => fetch(`${baseUrl}/api/user/profile`, {
    method: 'DELETE',
    headers: { Cookie: signInCookie.split(';')[0] },
  });

  const deleted = await deleteAccount();
  assert.equal(deleted.status, 200);
  assert.equal((await deleted.json()).deletedGames, 2);
  assert.deepEqual(operations, ['start', 'commit', 'end']);
  const cookies = deleted.headers.getSetCookie();
  assert.equal(cookies.length, 1);
  assert.match(cookies[0], /^token=;.*Expires=Thu, 01 Jan 1970/);
  for (const attribute of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=None']) {
    assert.ok(signInCookie.split('; ').includes(attribute));
    assert.ok(cookies[0].split('; ').includes(attribute));
  }

  operations.length = 0;
  deleteGames.mock.mockImplementation(async () => { throw new Error('Simulated transaction failure'); });
  const failed = await deleteAccount();
  assert.equal(failed.status, 500);
  assert.deepEqual(operations, ['start', 'abort', 'end']);
  assert.deepEqual(failed.headers.getSetCookie(), []);
});

test('a welcome email failure does not undo verification or allow OTP reuse', async t => {
  setMailTestEnvironment(t);
  const user = {
    _id: 'account-id',
    username: 'Player',
    email: 'player@example.com',
    verifyOtp: '123456',
    verifyOtpExpireAt: Date.now() + 60_000,
  };
  t.mock.method(User, 'findOne', async ({ email }) => email === user.email ? user : null);
  t.mock.method(User, 'updateOne', async (filter, { $set }) => {
    assert.equal(filter.verifyOtp, user.verifyOtp);
    assert.ok(filter.verifyOtpExpireAt.$gt < user.verifyOtpExpireAt);
    Object.assign(user, $set);
    return { matchedCount: 1 };
  });
  const mail = t.mock.method(transporter, 'sendMail', async () => {
    throw Object.assign(new Error('SMTP unavailable'), { code: 'ETIMEDOUT' });
  });

  const details = { email: 'Player@example.com', otp: user.verifyOtp };
  const result = await postAuth('verify-email', details);
  assert.equal((await result.json()).success, true);
  assert.match(result.headers.get('set-cookie'), /^token=/);
  assert.equal(user.isAccountVerified, true);
  assert.equal(user.verifyOtp, '');
  assert.equal(mail.mock.callCount(), 1);

  const replay = await postAuth('verify-email', details);
  assert.equal((await replay.json()).success, false);
  assert.equal(replay.headers.get('set-cookie'), null);
});

test('password reset can resend after a delivery failure and consumes the code', async t => {
  setMailTestEnvironment(t);
  const user = {
    _id: 'account-id',
    email: 'player@example.com',
    resetOtp: '012345',
    resetOtpExpiredAt: Date.now() - 1000,
  };
  t.mock.method(User, 'findOne', async () => user);
  const generate = t.mock.method(User, 'findOneAndUpdate', async (_filter, { $set }) => {
    Object.assign(user, $set);
    return user;
  });
  t.mock.method(User, 'updateOne', async (filter, { $set }) => {
    assert.equal(filter.resetOtp, user.resetOtp);
    assert.ok(filter.resetOtpExpiredAt.$gt < user.resetOtpExpiredAt);
    Object.assign(user, $set);
    return { matchedCount: 1 };
  });
  const mail = t.mock.method(transporter, 'sendMail', async () => {
    throw Object.assign(new Error('SMTP unavailable'), { code: 'ETIMEDOUT' });
  });

  const details = { email: user.email, newPassword: 'NewPassword123' };
  const expired = await postAuth('reset-password', { ...details, otp: user.resetOtp });
  assert.equal((await expired.json()).message, 'OTP expired');

  const failed = await postAuth('send-reset-otp', { email: user.email });
  assert.equal(failed.status, 502);
  assert.match((await failed.json()).message, /try again/);
  const issuedCode = user.resetOtp;

  mail.mock.mockImplementation(async () => {});
  const resent = await postAuth('send-reset-otp', { email: user.email });
  assert.equal((await resent.json()).success, true);
  assert.equal(generate.mock.callCount(), 1);
  assert.match(mail.mock.calls[1].arguments[0].text, new RegExp(issuedCode));

  const result = await postAuth('reset-password', { ...details, otp: issuedCode });
  assert.equal((await result.json()).success, true);
  assert.equal(user.resetOtp, '');
  assert.equal(await bcryptjs.compare(details.newPassword, user.password), true);
});
