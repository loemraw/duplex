import { expect, test } from './fixtures.ts';

const title = 'The duplex design language';

test('the specimen page draws every pattern, and nothing fails while it does', async ({ page }) => {
	const failures: string[] = [];
	page.on('pageerror', (error) => failures.push(error.message));

	await page.goto('/design');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);

	// One mark of each component of the design language, as the browser drew it.
	const main = page.getByRole('main');
	const marks = [
		'button.outward',
		'nav',
		'form.search',
		'ul.meta',
		'ul.rows',
		'dl.values',
		'div.notice',
		'details.entry',
		'div.question',
		'fieldset.question'
	];
	for (const mark of marks) {
		await expect(main.locator(mark).first(), mark).toBeVisible();
	}
	expect(failures).toEqual([]);
});

test('the foot of a page leads to the specimen page', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('contentinfo').getByRole('link', { name: 'Design language' }).click();
	await expect(page).toHaveURL(/\/design$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
});
