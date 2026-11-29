const { test } = require('node:test');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const baseUrl = process.env.QA_CLIENT_URL || 'http://localhost:5173';
const waitMs = 15000;

async function openChrome(context) {
  const options = new chrome.Options().addArguments('--headless', '--window-size=1280,900');
  const browser = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  context.after(() => browser.quit());
  return browser;
}

async function expectSignIn(browser) {
  await browser.wait(until.urlMatches(/\/signin$/), waitMs);
  for (const id of ['email', 'password']) {
    const field = await browser.wait(until.elementLocated(By.id(id)), waitMs);
    await browser.wait(until.elementIsVisible(field), waitMs);
  }
}

test('Start Adventure opens sign-in for a signed-out visitor', async context => {
  const browser = await openChrome(context);
  await browser.get(new URL('/', baseUrl).href);
  const button = await browser.wait(
    until.elementLocated(By.xpath("//button[normalize-space(.)='Start Adventure']")),
    waitMs
  );
  await browser.wait(until.elementIsVisible(button), waitMs);
  await browser.wait(until.elementIsEnabled(button), waitMs);
  await button.click();
  await expectSignIn(browser);
});

test('a signed-out visitor cannot open the profile directly', async context => {
  const browser = await openChrome(context);
  await browser.get(new URL('/profile', baseUrl).href);
  await expectSignIn(browser);
});
