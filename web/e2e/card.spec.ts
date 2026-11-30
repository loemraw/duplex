import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const trip = 'Trip: Lisbon, 11 to 15 December';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const notice = (page: Page) => page.locator('.notice.decide');
const rows = (page: Page) => page.locator('.rows > li');
/** One attribute: its name, its value and where it came from. */
const attribute = (page: Page, name: string) =>
	page.locator('dl.values > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${name}$`) }) });
const value = (page: Page, name: string) => attribute(page, name).locator('dd').first();

async function open(page: Page) {
	await page.goto('/');
	await page.getByRole('link', { name: trip, exact: true }).first().click();
	await expect(page).toHaveURL(/\/cards\/trip$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lisbon, 11 to 15 December');
}

test('opens a card from a row', async ({ page }) => {
	await open(page);
	await expect(page.locator('main > ul.meta > li')).toHaveText([
		'Trip',
		'Version 2',
		'7 entries',
		'History'
	]);
});

test('says where each value came from', async ({ page }) => {
	await open(page);
	await expect(value(page, 'Destination')).toContainText('Lisbon');
	await expect(value(page, 'Destination').locator('.note')).toHaveText(
		'Decided by you on 20 November. small-local read Lisboa.'
	);

	await expect(
		value(page, 'Starts').getByRole('link', { name: 'Your booking is confirmed: Lisbon, 11 December' })
	).toBeVisible();
	await expect(value(page, 'Starts').locator('.note')).toContainText('Decided by small-local.');

	await expect(value(page, 'Total cost')).toContainText('From 2 entries.');

	await expect(value(page, 'Check-in time').locator('.gap')).toHaveText('Not found');
	await expect(value(page, 'Check-in time').locator('.note')).toHaveText(
		'Looked for in 7 entries by small-local.'
	);
});

test('shows a patch against what is there now', async ({ page }) => {
	await open(page);
	await expect(notice(page)).toContainText("small-local read this card's 7 entries again.");
	await expect(notice(page)).toContainText(
		'2 values would change. Nothing changes until you apply them.'
	);
	const changes = notice(page).getByRole('row');
	await expect(changes).toHaveCount(3);
	await expect(changes.nth(1).getByRole('cell')).toHaveText(['3', '4']);
	await expect(changes.nth(1).getByRole('rowheader')).toHaveText('Travellers');
	await expect(changes.nth(1).locator('del')).toHaveText('3');
	await expect(changes.nth(1).locator('ins')).toHaveText('4');
	await expect(changes.nth(2).getByRole('cell')).toHaveText(['Not found', '3:00pm']);
	await expect(changes.nth(2).getByRole('rowheader')).toHaveText('Check-in time');
	await expect(changes.nth(2).locator('ins')).toHaveText('3:00pm');
});

test('applies a patch', async ({ page }) => {
	await open(page);
	await button(page, 'Apply').click();
	await expect(notice(page)).toHaveCount(0);
	await expect(value(page, 'Travellers')).toContainText('4');
	await expect(
		value(page, 'Travellers').getByRole('link', { name: 'Re: Dinner on the Saturday?' })
	).toBeVisible();
	await expect(value(page, 'Check-in time')).toContainText('3:00pm');
	await expect(page.locator('dl.values .gap')).toHaveCount(0);
	await expect(page.getByRole('status')).toHaveText('Applied.');
	await expect(value(page, 'Destination')).toContainText('Lisbon');
	await expect(value(page, 'Destination').locator('.note')).toHaveText(
		'Decided by you on 20 November. small-local read Lisboa.'
	);
});

test('discards a patch', async ({ page }) => {
	await open(page);
	await button(page, 'Discard').click();
	await expect(notice(page)).toHaveCount(0);
	await expect(value(page, 'Travellers')).toContainText('3');
	await expect(value(page, 'Check-in time').locator('.gap')).toHaveText('Not found');
	await expect(page.getByRole('status')).toHaveText('Discarded.');
});

test('ignores the second click of a double click on Apply', async ({ page }) => {
	await open(page);
	await button(page, 'Apply').dispatchEvent('click', { detail: 2 });
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(notice(page)).toBeVisible();
	await expect(value(page, 'Travellers')).toContainText('3');

	await button(page, 'Apply').click();
	await expect(notice(page)).toHaveCount(0);
	await expect(value(page, 'Travellers')).toContainText('4');
});

test('lists the entries a card holds, with their days', async ({ page }) => {
	await open(page);
	await expect(rows(page)).toHaveCount(7);
	await expect(rows(page).first()).toContainText('Marta Oliveira');
	await expect(rows(page).first().locator('time')).toHaveText('9:42am');
	await expect(
		rows(page).filter({ hasText: 'Reservation 48213 is confirmed' }).locator('time')
	).toHaveText('26 Nov');
	const transactions = rows(page).filter({ hasText: 'Tidewater Bank' });
	await expect(transactions).toHaveCount(2);
	await expect(transactions.first()).toContainText('Transaction');
	await expect(transactions.last()).toContainText('Transaction');
	await expect(rows(page).getByRole('link', { name: trip })).toHaveCount(0);
});

test('keeps holding the entry it was built from after a reply', async ({ page }) => {
	await page.goto('/threads/t-dinner');
	await page.getByRole('textbox', { name: 'Message' }).fill('See you all at eight.');
	await button(page, 'Send').click();
	await expect(page.getByRole('status')).toHaveText('Sent.');
	await page.getByRole('link', { name: trip, exact: true }).first().click();
	await expect(page).toHaveURL(/\/cards\/trip$/);
	await expect(rows(page).first()).toContainText('Marta Oliveira');
	await expect(rows(page).locator('.who').filter({ hasText: /^You$/ })).toHaveCount(0);
});

test('lists the cards that share an entry', async ({ page }) => {
	await open(page);
	const shared = page.getByRole('heading', { name: 'Cards that share an entry' }).locator('xpath=following-sibling::ul[1]/li');
	await expect(shared).toHaveText([
		'Flight: AB 412 on 11 December, 2 entries',
		'Flight: AB 415 on 15 December, 1 entry',
		'Purchase: Hotel Miradouro reservation 48213, 2 entries',
		'Purchase: Albatross Air booking QK7R2M, 2 entries'
	]);
	await shared.first().getByRole('link').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('AB 412 on 11 December');
	await expect(notice(page)).toHaveCount(0);
});

test('does not follow a link with the second click of a double click', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await open(page);
	// Near the top left of the button: once the notice is gone, a link to the booking is
	// what lies under that point at this width.
	await button(page, 'Apply').click({ position: { x: 10, y: 4 } });
	await expect(page.getByRole('status')).toHaveText('Applied.');
	// Without moving the pointer: what was under it has moved.
	await page.mouse.down({ clickCount: 2 });
	await page.mouse.up({ clickCount: 2 });
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(page).toHaveURL(/\/cards\/trip$/);
});

test('shows a patch being applied, and takes no other press meanwhile', async ({ page }) => {
	await page.goto('/cards/purchase-books');
	await expect(notice(page)).toContainText(
		'1 value would change. Nothing changes until you apply it.'
	);
	await button(page, 'Apply').click();
	await expect(button(page, 'Applying…')).toBeVisible();
	for (const name of ['Applying…', 'Discard']) {
		await expect(button(page, name)).toHaveAttribute('aria-disabled', 'true');
		await expect(button(page, name)).not.toHaveAttribute('disabled');
	}
	await button(page, 'Discard').dispatchEvent('click');
	await expect(page.getByRole('status')).toHaveText('Applied.');
	await expect(value(page, 'Total')).toContainText('€38.50');
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('says so when a press changed nothing', async ({ page }) => {
	await page.goto('/cards/purchase-books');
	await button(page, 'Apply').click();
	await page
		.getByRole('navigation', { name: 'Main' })
		.getByRole('link', { name: 'Entries', exact: true })
		.click();
	await expect(page).toHaveURL(/\/$/);
	await page.goBack();
	await expect(button(page, 'Apply')).toBeVisible();
	await button(page, 'Apply').click();
	await expect(page.getByRole('alert')).toHaveText(
		'Nothing was changed. That patch is no longer waiting.'
	);
	await expect(value(page, 'Total')).toContainText('€38.50');
});

test('carries nothing from one card to another', async ({ page }) => {
	await open(page);
	await button(page, 'Apply').click();
	await expect(page.getByRole('status')).toHaveText('Applied.');
	await page
		.getByRole('heading', { name: 'Cards that share an entry' })
		.locator('xpath=following-sibling::ul[1]')
		.getByRole('link', { name: 'Flight: AB 412 on 11 December', exact: true })
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('AB 412 on 11 December');
	await expect(page.getByRole('status')).toHaveText('');
});

test('says so when there is no such card', async ({ page }) => {
	for (const id of ['nope', 'toString']) {
		await page.goto(`/cards/${id}`);
		await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
		await expect(page.getByText('There is no card at this address.')).toBeVisible();
	}
});
