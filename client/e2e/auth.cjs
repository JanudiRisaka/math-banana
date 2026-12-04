const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const baseUrl = process.env.QA_CLIENT_URL || 'http://localhost:5173';
    const isSignIn = url => url.pathname === '/signin';

    await page.goto(new URL('/game', baseUrl).href);
    await page.waitForURL(isSignIn);
    await page.getByRole('heading', { name: 'Welcome Back!' }).waitFor();
    console.log('PASS: signed-out visitors are redirected from the game to sign-in');

    const password = page.getByLabel('Password', { exact: true });
    const email = page.getByLabel('Email', { exact: true });
    await password.fill('TestPassword123');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    assert.equal(await email.evaluate(input => input.validity.valueMissing), true);
    assert.equal(await email.evaluate(input => document.activeElement === input), true);
    assert.equal(new URL(page.url()).pathname, '/signin');
    console.log('PASS: submitting without an email keeps the visitor on sign-in');

    assert.equal(await password.getAttribute('type'), 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    assert.equal(await password.getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    assert.equal(await password.getAttribute('type'), 'password');
    assert.equal(await password.inputValue(), 'TestPassword123');
    console.log('PASS: password visibility can be toggled without changing the value');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
