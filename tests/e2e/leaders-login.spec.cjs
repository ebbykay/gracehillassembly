const {test, expect} = require('@playwright/test');
const {fork} = require('node:child_process');
const {once} = require('node:events');

for (const enabled of [false, true]) {
  test('admin login with staff access ' + (enabled ? 'enabled' : 'unavailable'), async ({ page }) => {
    const server = fork(require.resolve('./login-server.mjs'), [enabled ? 'enabled' : 'unavailable']);
    try {
      const [port] = await once(server, 'message');
      const origin = 'http://127.0.0.1:' + port;
      await page.setViewportSize(enabled ? {width: 1280, height: 720} : {width: 320, height: 568});
      await page.goto(origin + '/admin/login');
      await expect(page.getByRole('heading', {name: 'Admin Portal'})).toBeVisible();
      await expect(page.locator('input')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', {name: 'Back to church website'})).toBeFocused();
      await page.keyboard.press('Tab');
      if (enabled) {
        await expect(page.getByRole('button', {name: 'Sign in securely'})).toBeFocused();
        const request = page.waitForRequest(origin + '/auth/login');
        await page.keyboard.press('Enter');
        const post = await request;
        expect(post.method()).toBe('POST');
        expect(post.headers().origin).toBe(origin);
      } else {
        await expect(page.getByRole('status')).toContainText('not activated yet');
        await expect(page.locator('form')).toHaveCount(0);
        await expect(page.getByRole('link', {name: 'Check again'})).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', {name: 'Contact the church office'})).toBeFocused();
      }
    } finally {
      server.kill();
    }
  });
}

test('sign-out forms preserve the browser origin on every staff page', async ({ browser }) => {
  const server = fork(require.resolve('./login-server.mjs'), ['signed-in']);
  // A native form must still revoke the session if workspace scripts do not load.
  const page = await browser.newPage({javaScriptEnabled: false});
  try {
    const [port] = await once(server, 'message');
    const origin = 'http://127.0.0.1:' + port;
    for (const path of ['/admin/', '/admin/operations', '/admin/programmes', '/admin/enquiries']) {
      await page.goto(origin + path);
      await page.getByRole('button', {name: 'Sign out', exact: true}).click();
      await expect(page).toHaveURL(origin + '/auth/logout');
      await expect(page.locator('body')).toHaveText('Signed out');
    }
  } finally {
    server.kill();
    await page.close();
  }
});
