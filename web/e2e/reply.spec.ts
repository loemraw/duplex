import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const dinner = 'Re: Dinner on the Saturday?';
const everyone = 'To Marta Oliveira, Tomás Ribeiro and Inês Carvalho';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const message = (page: Page) => page.getByRole('textbox', { name: 'Message' });
const entries = (page: Page) => page.locator('details.entry');

async function open(page: Page, title: string) {
	await page.goto('/');
	await page.getByRole('link', { name: title, exact: true }).click();
	await expect(page).toHaveURL(/\/threads\//);
	await expect(button(page, 'Star')).toBeVisible();
}

test('sends a reply to everyone', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('See you all at eight.');
	await button(page, 'Send').click();
	await expect(entries(page)).toHaveCount(5);
	const sent = entries(page).nth(4);
	await expect(sent).toHaveJSProperty('open', true);
	await expect(sent.locator('summary .who')).toHaveText('You');
	await expect(sent).toContainText('See you all at eight.');
	await expect(sent).toContainText(everyone);
	await expect(message(page)).toHaveValue('');
	await expect(page.getByRole('status')).toHaveText('Sent.');

	await page.getByRole('link', { name: 'Back to entries' }).click();
	const first = page.locator('.rows > li').first();
	await expect(first.locator('.who')).toHaveText('You');
	await expect(first).toContainText('See you all at eight.');
});

test('sends a reply to the sender alone', async ({ page }) => {
	await open(page, dinner);
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await message(page).fill('Only for you.');
	await button(page, 'Send').click();
	await expect(entries(page)).toHaveCount(5);
	await expect(entries(page).nth(4)).toContainText('To Marta Oliveira');
	await expect(entries(page).nth(4)).not.toContainText('Tomás Ribeiro');
});

test('asks for words before sending', async ({ page }) => {
	await open(page, dinner);
	await button(page, 'Send').click();
	await expect(page.getByText('Write a message before sending.')).toBeVisible();
	await expect(message(page)).toBeFocused();
	await expect(entries(page)).toHaveCount(4);
	await message(page).pressSequentially('a');
	await expect(page.getByText('Write a message before sending.')).toHaveCount(0);
});

test('says when a reply was not sent, and keeps the words', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('Fail to send this.');
	await button(page, 'Send').click();
	await expect(page.getByRole('alert')).toHaveText(
		'Your reply was not sent. Example Mail refused the message.'
	);
	await expect(message(page)).toHaveValue('Fail to send this.');
	await expect(entries(page)).toHaveCount(4);
});

test('lets the reader decide when it is not known whether a reply was sent', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('Lose track of this.');
	await button(page, 'Send').click();
	const alert = page.getByRole('alert');
	await expect(alert).toContainText('Your reply may or may not have been sent.');
	await expect(alert).toContainText(
		'Marta Oliveira, Tomás Ribeiro and Inês Carvalho may get it twice'
	);
	await expect(button(page, 'Send')).toHaveCount(0);

	await button(page, 'Leave it').click();
	await expect(message(page)).toHaveValue('');
	await expect(button(page, 'Send')).toBeVisible();
	await expect(entries(page)).toHaveCount(4);
});

test('sends again only when the reader says so', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('Lose track of this.');
	await button(page, 'Send').click();
	await expect(button(page, 'Send again')).toBeVisible();
	// A fixed wait, to show that nothing is retried by itself.
	await page.waitForTimeout(800);
	await expect(entries(page)).toHaveCount(4);

	await button(page, 'Send again').click();
	await expect(entries(page)).toHaveCount(5);
});

test('sends once on a double click', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('Once is enough.');
	await button(page, 'Send').click();
	await expect(entries(page)).toHaveCount(5);
	// The second click of a double click, as a person sends it: after the page has changed,
	// at the same place.
	await page.mouse.down({ clickCount: 2 });
	await page.mouse.up({ clickCount: 2 });
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(entries(page)).toHaveCount(5);
	await expect(page.getByText('Write a message before sending.')).toHaveCount(0);
});

test('offers no choice when a reply can only go to one', async ({ page }) => {
	await open(page, 'Your November bill is ready');
	await expect(page.getByRole('group', { name: 'Reply to' })).toHaveCount(0);
	await expect(page.getByText('To Fernhill Energy', { exact: true })).toBeVisible();
});
