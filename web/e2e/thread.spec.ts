import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const dinner = 'Re: Dinner on the Saturday?';
const delay = 'Your flight AB 412 has a new departure time';
const packing = 'Re: Lisbon, who is bringing what';

const row = (page: Page, title: string) => page.locator('.rows > li', { hasText: title });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The line of facts directly under the title. */
const facts = (page: Page) => page.locator('main > ul.meta');
const entries = (page: Page) => page.locator('details.entry');

async function open(page: Page, title: string) {
	await page.goto('/');
	await page.getByRole('link', { name: title, exact: true }).click();
	await expect(page).toHaveURL(/\/threads\//);
	await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Entries');
}

test('opens a thread from its row', async ({ page }) => {
	await open(page, packing);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lisbon, who is bringing what');
	await expect(page.getByRole('main').getByRole('button')).toHaveText([
		'Archive',
		'Star',
		'Mark unread',
		'Mute',
		// The reply form's button follows the four that organize the thread.
		'Send'
	]);
	await expect(entries(page)).toHaveCount(3);
	for (const [i, isOpen] of [false, false, true].entries()) {
		await expect(entries(page).nth(i)).toHaveJSProperty('open', isOpen);
	}
});

test('marks a thread read when it is shown', async ({ page }) => {
	await page.goto('/');
	await expect(row(page, dinner)).toHaveClass(/unread/);
	await page.getByRole('link', { name: dinner, exact: true }).click();
	await expect(button(page, 'Mark unread')).toBeVisible();
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(row(page, dinner)).toBeVisible();
	await expect(row(page, dinner)).not.toHaveClass(/unread/);
});

test('does not mark a thread read when its row is only hovered', async ({ page }) => {
	await page.goto('/');
	await expect(row(page, delay)).toHaveClass(/unread/);
	await row(page, delay).getByRole('link', { name: delay }).hover();
	// The one fixed wait: the app fetches the thread early on hover, and this shows that
	// nothing follows from it.
	await page.waitForTimeout(800);
	const show = page.getByRole('navigation', { name: 'Show' });
	await show.getByRole('link', { name: 'Archived', exact: true }).click();
	await expect(show.getByRole('link', { name: 'Archived', exact: true })).toHaveAttribute(
		'aria-current',
		'true'
	);
	await show.getByRole('link', { name: 'All', exact: true }).click();
	await expect(row(page, delay)).toHaveClass(/unread/);
});

test('stars and unstars without leaving', async ({ page }) => {
	await open(page, dinner);
	const url = page.url();
	await button(page, 'Star').click();
	await expect(button(page, 'Unstar')).toBeVisible();
	expect(page.url()).toBe(url);
	await expect(facts(page)).toContainText('Starred');
	await expect(page.getByRole('status')).toHaveText('Starred.');

	await button(page, 'Unstar').click();
	await expect(button(page, 'Star')).toBeVisible();
	await expect(facts(page)).not.toContainText('Starred');
	await expect(page.getByRole('status')).toHaveText('Unstarred.');
});

test('counts a double click once', async ({ page }) => {
	await open(page, dinner);
	await button(page, 'Mute').click();
	await expect(button(page, 'Unmute')).toBeVisible();
	// The second click of a double click, as a person sends it: after the button has changed,
	// at the same place.
	await page.mouse.down({ clickCount: 2 });
	await page.mouse.up({ clickCount: 2 });
	await expect(button(page, 'Unmute')).toBeVisible();
	await expect(facts(page)).toContainText('Muted');
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(button(page, 'Unmute')).toBeVisible();
	await expect(facts(page)).toContainText('Muted');
});

test('keeps the keyboard on a button that was pressed', async ({ page }) => {
	await open(page, dinner);
	await button(page, 'Star').focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('status')).toHaveText('Starred.');
	await expect(button(page, 'Unstar')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('status')).toHaveText('Unstarred.');
	await expect(button(page, 'Star')).toBeFocused();
});

test('leaves entries as the reader left them', async ({ page }) => {
	await open(page, packing);
	await expect(button(page, 'Star')).toBeVisible();
	await entries(page).nth(0).locator(':scope > summary').click();
	await entries(page).nth(2).locator(':scope > summary').click();
	for (const [i, isOpen] of [true, false, false].entries()) {
		await expect(entries(page).nth(i)).toHaveJSProperty('open', isOpen);
	}
	await button(page, 'Star').click();
	await expect(button(page, 'Unstar')).toBeVisible();
	for (const [i, isOpen] of [true, false, false].entries()) {
		await expect(entries(page).nth(i)).toHaveJSProperty('open', isOpen);
	}
});

test('keeps a thread unread once the reader marks it so', async ({ page }) => {
	await open(page, packing);
	await button(page, 'Mark unread').click();
	await expect(button(page, 'Mark read')).toBeVisible();
	await expect(facts(page)).toContainText('Unread');
	// A fixed wait, to show that it is not undone.
	await page.waitForTimeout(800);
	await expect(button(page, 'Mark read')).toBeVisible();
	await expect(facts(page)).toContainText('Unread');

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(row(page, packing)).toHaveClass(/unread/);

	await page.getByRole('link', { name: packing, exact: true }).click();
	await expect(button(page, 'Mark unread')).toBeVisible();
	await expect(facts(page)).not.toContainText('Unread');
});

test('archives and unarchives', async ({ page }) => {
	await open(page, dinner);
	const url = page.url();
	await button(page, 'Archive').click();
	await expect(button(page, 'Unarchive')).toBeVisible();
	expect(page.url()).toBe(url);
	await expect(facts(page)).toContainText('Archived');

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(page.locator('.rows > li')).toHaveCount(12);
	await expect(row(page, dinner)).toHaveCount(0);

	const show = page.getByRole('navigation', { name: 'Show' });
	await show.getByRole('link', { name: 'Archived', exact: true }).click();
	await expect(row(page, dinner)).toBeVisible();
	await page.getByRole('link', { name: dinner, exact: true }).click();
	await button(page, 'Unarchive').click();
	await expect(button(page, 'Archive')).toBeVisible();

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(row(page, dinner)).toBeVisible();
});

test('shows what an entry is understood to be', async ({ page }) => {
	await open(page, dinner);
	const last = entries(page).last();
	await last.locator('summary', { hasText: 'Understanding' }).click();
	const values = last.locator('dl.values');
	await expect(values).toContainText('From a person');
	await expect(values).toContainText('Needs a reply');
	await expect(values).toContainText('On card');
	await expect(values.getByRole('link', { name: 'Trip: Lisbon, 11 to 15 December' })).toBeVisible();
	await expect(values.getByText('Decided by small-local')).toHaveCount(3);
});
