const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    for (const scenario of ['correct answer', 'timer', 'lives']) {
      const correctAnswer = scenario === 'correct answer';
      const page = await browser.newPage();
      const scores = [];
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.route('**/api/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/api/game/scores') {
          scores.push(route.request().postDataJSON().score);
          await new Promise(resolve => setTimeout(resolve, 1200));
          return route.fulfill({ json: { success: true, data: { highScore: 0, dailyStreak: 1 } } });
        }
        const data = path === '/api/user/data'
          ? { success: true, userData: { username: 'Test Player', isAccountVerified: true } }
          : { success: true, status: 'ok', data: path.endsWith('leaderboard') ? [] : {} };
        await route.fulfill({ json: data });
      });
      let failPuzzle = scenario === 'lives';
      const firstPuzzle = '/favicon.svg';
      const nextPuzzle = '/favicon.svg?puzzle=2';
      let question = firstPuzzle;
      await page.route('https://marcconrad.com/uob/banana/api.php', route => {
        if (failPuzzle) {
          failPuzzle = false;
          return route.fulfill({ status: 503, json: { error: 'Unavailable' } });
        }
        return route.fulfill({ json: { question, solution: 0 } });
      });
      await page.goto('http://localhost:5173/game');
      await page.getByText(correctAnswer ? 'Beginner' : 'Expert', { exact: true }).click({ timeout: 10000 });
      if (correctAnswer) {
        const board = page.locator('main');
        const filledHearts = board.locator('svg.lucide-heart[fill="currentColor"]');
        const puzzle = board.getByAltText('Math Question', { exact: true });
        await puzzle.waitFor();
        assert.equal(await puzzle.getAttribute('src'), firstPuzzle);
        assert.ok(await board.getByText('0', { exact: true }).isVisible());
        assert.equal(await filledHearts.count(), 3);

        question = nextPuzzle;
        await board.getByRole('spinbutton').fill('0');
        const submit = board.getByRole('button', { name: 'Submit Answer' });
        await submit.click();
        await puzzle.and(board.locator(`img[src="${nextPuzzle}"]`)).waitFor();
        assert.ok(await board.getByText('100', { exact: true }).isVisible());
        assert.equal(await filledHearts.count(), 3);
        assert.deepEqual(pageErrors, []);
        console.log('Beginner correct answer: 100 points, three lives, next puzzle shown');
        await page.close();
        continue;
      }
      if (scenario === 'lives') {
        const retry = page.getByRole('button', { name: 'Try Again' });
        await retry.waitFor();
        await page.getByRole('spinbutton').fill('1');
        assert.ok(await page.getByRole('button', { name: 'Submit Answer' }).isDisabled());
        await new Promise(resolve => setTimeout(resolve, 1200));
        assert.ok(await page.getByText('30s', { exact: true }).isVisible());
        await retry.click();
      }
      await page.getByAltText('Math Question').waitFor();
      if (scenario === 'lives') {
        await page.getByText('29s', { exact: true }).waitFor({ timeout: 5000 });
        console.log('Puzzle retry paused the timer and resumed play');
      }
      if (scenario === 'lives') {
        for (let i = 0; i < 3; i++) {
          await page.getByRole('spinbutton').fill('1');
          await page.getByRole('button', { name: 'Submit Answer' }).click();
        }
      }
      try {
        await page.getByRole('heading', { name: 'Game Over', exact: true }).waitFor({ timeout: 45000 });
      } catch (error) {
        console.error({ scenario, scores, pageErrors, screen: await page.locator('main').innerText({ timeout: 2000 }).catch(() => '') });
        throw error;
      }
      assert.deepEqual(scores, [0]);
      assert.deepEqual(pageErrors, []);
      console.log(scenario + ': one score request and Game Over shown');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
