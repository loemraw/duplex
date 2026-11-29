import { test as base, expect } from '@playwright/test';

// Each test gets a browser of its own. A browser started with `--single-process`, as some
// machines need, does not survive the end of a test, and a test must not meet the remains.
// Every test also fails if the page raised an error nobody caught.
export const test = base.extend({
	page: async ({ playwright, launchOptions, contextOptions, baseURL }, use) => {
		const browser = await playwright.chromium.launch(launchOptions);
		const context = await browser.newContext({ ...contextOptions, baseURL });
		const page = await context.newPage();
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		await use(page);
		await browser.close().catch(() => {});
		expect(errors, 'the page raised uncaught errors').toEqual([]);
	}
});

export { expect };
