import { test as base, expect } from '@playwright/test';

// Each test gets a browser of its own. A browser started with `--single-process`, as some
// machines need, does not survive the end of a test, and a test must not meet the remains.
export const test = base.extend({
	page: async ({ playwright, launchOptions, contextOptions, baseURL }, use) => {
		const browser = await playwright.chromium.launch(launchOptions);
		const context = await browser.newContext({ ...contextOptions, baseURL });
		await use(await context.newPage());
		await browser.close().catch(() => {});
	}
});

export { expect };
