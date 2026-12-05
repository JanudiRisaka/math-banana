const { Builder, By, until } = require('selenium-webdriver');

async function testProfileRedirect() {
  console.log('Starting Chrome...');
  const browser = await new Builder().forBrowser('chrome').build();

  try {
    console.log('Opening /profile...');
    await browser.get('http://localhost:5173/profile');
    console.log('Current URL:', await browser.getCurrentUrl());

    // Change "dashboard" to "signin" after trying the failure.
    const expectedPath = 'signin';

    console.log(`Waiting up to 15 seconds for /${expectedPath}...`);
    await browser.wait(
      until.urlIs(`http://localhost:5173/${expectedPath}`),
      15000
    );

    const email = await browser.wait(
      until.elementLocated(By.id('email')),
      15000
    );
    await browser.wait(until.elementIsVisible(email), 15000);

    console.log('PASS: A signed-out visitor is redirected to sign-in.');
  } catch (error) {
    console.error('FAIL:', error.message);
    process.exitCode = 1;
  } finally {
    await browser.quit();
  }
}

testProfileRedirect().catch(error => {
  console.error('Selenium error:', error.message);
  process.exitCode = 1;
});