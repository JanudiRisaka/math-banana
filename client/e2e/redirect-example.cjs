const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function testSignedOutRedirect() {
    const browser = await chromium.launch();

    try {
        // Arrange: a new page has no signed-in session.
        const page = await browser.newPage();

        // Act: try to open the protected game page.
        await page.goto('http://localhost:5173/game');

        // Assert: wait for the redirect, then check that the form is visible.
        await page.waitForURL('**/signin');
        const emailField = page.getByLabel('Email', { exact: true });
        await emailField.waitFor({ state: 'visible' });
        assert.equal(new URL(page.url()).pathname, '/signin');

        console.log('PASS: a signed-out visitor is redirected to sign-in.');
    } finally {
        await browser.close();
    }
}

testSignedOutRedirect().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
