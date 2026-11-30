import { expect, test } from './fixtures.ts';

const rows = (page: import('@playwright/test').Page) => page.locator('.rows > li');
const show = (page: import('@playwright/test').Page) =>
	page.getByRole('navigation', { name: 'Show' });

test('lists entries newest first under the day they arrived', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText([
		'Today',
		'Yesterday',
		'Thursday 26 November'
	]);
	await expect(rows(page)).toHaveCount(13);
	await expect(rows(page).first().getByRole('link').first()).toHaveText(
		'Re: Dinner on the Saturday?'
	);
	await expect(show(page).getByRole('link', { name: 'All', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
});

test('shows the entries that carry a flag', async ({ page }) => {
	await page.goto('/');
	await show(page).getByRole('link', { name: 'Needs a reply (1)' }).click();
	await expect(page).toHaveURL(/\/\?flag=needs-a-reply$/);
	await expect(rows(page)).toHaveCount(1);
	await expect(rows(page).first()).toContainText('Re: Dinner on the Saturday?');
	await expect(show(page).locator('a[aria-current]')).toHaveCount(1);
	await expect(show(page).getByRole('link', { name: 'Needs a reply (1)' })).toHaveAttribute(
		'aria-current',
		'true'
	);
});

test('shows the archived entries', async ({ page }) => {
	await page.goto('/');
	await show(page).getByRole('link', { name: 'Archived', exact: true }).click();
	await expect(rows(page)).toHaveCount(1);
	await expect(rows(page).first()).toContainText('The autumn catalogue is here');

	await page.goto('/?flag=newsletter&show=archived');
	await expect(rows(page)).toHaveCount(1);
	await expect(rows(page).first()).toContainText('The autumn catalogue is here');
	await expect(show(page).getByRole('link', { name: 'Archived', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
});

test('treats a flag that does not exist as no choice', async ({ page }) => {
	await page.goto('/?flag=nope');
	await expect(rows(page)).toHaveCount(13);
	await expect(show(page).getByRole('link', { name: 'All', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
});

test('says when the newest entry arrived', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('contentinfo')).toContainText(
		'The newest entry arrived at 9:42am.'
	);
});

test('follows a link only with the first click of a double click', async ({ page }) => {
	await page.goto('/');
	const title = page.locator('.rows > li').first().locator('.what a');
	await title.dispatchEvent('click', { detail: 2 });
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(page).toHaveURL(/\/$/);
	await title.click();
	await expect(page).toHaveURL(/\/threads\//);
});

test('marks the place the reader is in among the main links', async ({ page }) => {
	const main = page.getByRole('navigation', { name: 'Main' });
	const current = main.locator('a[aria-current]');

	await page.goto('/');
	await expect(main).toHaveClass('site-nav');
	await expect(current).toHaveCount(1);
	await expect(current).toHaveText('Entries');
	await expect(current).toHaveAttribute('aria-current', 'page');

	await page.goto('/cards');
	await expect(current).toHaveCount(1);
	await expect(current).toHaveText('Cards');
	await expect(current).toHaveAttribute('aria-current', 'page');
});

test('says so when an address has no view', async ({ page }) => {
	const main = page.getByRole('navigation', { name: 'Main' });
	const keepsLinks = async () => {
		for (const name of ['Entries', 'Cards', 'Contacts', 'Ahead']) {
			await expect(main.getByRole('link', { name, exact: true })).toBeVisible();
		}
	};

	await page.goto('/cards');
	await expect(page.getByRole('heading', { name: 'Not implemented' })).toBeVisible();
	await keepsLinks();

	for (const id of ['nope', 'toString']) {
		await page.goto(`/threads/${id}`);
		await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
		await expect(page.getByText('There is no thread at this address.')).toBeVisible();
		await keepsLinks();
	}
});
