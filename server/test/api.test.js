import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import transporter from '../config/nodemailer.js';
import User from '../models/user.model.js';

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

function postAuth(route, body) {
  return fetch(`${baseUrl}/api/auth/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('signup reports a database outage and can succeed on retry', async t => {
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
  assert.equal(registered.status, 201);
  assert.equal((await registered.json()).email, credentials.email);
  assert.equal(save.mock.callCount(), 1);

  lookup.mock.mockImplementation(async () => ({ email: credentials.email }));
  const existing = await postAuth('signup', credentials);
  assert.equal(existing.status, 409);
  assert.equal(save.mock.callCount(), 1);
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
