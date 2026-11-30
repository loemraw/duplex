import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const dinner = 'Re: Dinner on the Saturday?';
const everyone = 'To Marta Oliveira, Tomás Ribeiro and Inês Carvalho';
const maybe = 'Your reply may or may not have been sent.';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const message = (page: Page) => page.getByRole('textbox', { name: 'Message' });
const entries = (page: Page) => page.locator('details.entry');
const decide = (page: Page) => page.getByRole('alert').filter({ hasText: maybe });
const rows = (page: Page) => page.locator('.rows > li');

async function open(page: Page, title: string) {
	await page.goto('/');
	await page.getByRole('link', { name: title, exact: true }).click();
	await expect(page).toHaveURL(/\/threads\//);
	await expect(button(page, 'Star')).toBeVisible();
}

async function reply(page: Page, words: string) {
	await message(page).fill(words);
	await button(page, 'Send').click();
}

test('sends a reply to everyone', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'See you all at eight.');
	await expect(entries(page)).toHaveCount(5);
	const sent = entries(page).nth(4);
	await expect(sent).toHaveJSProperty('open', true);
	await expect(sent.locator('summary .who')).toHaveText('You');
	await expect(sent).toContainText('See you all at eight.');
	await expect(sent).toContainText(everyone);
	await expect(message(page)).toHaveValue('');
	await expect(page.getByRole('status')).toHaveText('Sent.');
	await expect(page.getByText('Sent through Example Mail from sam@example.org.')).toBeVisible();

	await page.getByRole('link', { name: 'Back to entries' }).click();
	const first = rows(page).first();
	await expect(first.locator('.who')).toHaveText('You');
	await expect(first).toContainText('See you all at eight.');
});

test('sends a reply to the sender alone', async ({ page }) => {
	await open(page, dinner);
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await reply(page, 'Only for you.');
	await expect(entries(page)).toHaveCount(5);
	await expect(entries(page).nth(4)).toContainText('To Marta Oliveira');
	await expect(entries(page).nth(4)).not.toContainText('Tomás Ribeiro');
});

test('asks for words before sending', async ({ page }) => {
	await open(page, dinner);
	await button(page, 'Send').click();
	await expect(page.getByText('Write a message before sending.')).toBeVisible();
	await expect(message(page)).toBeFocused();
	await expect(message(page)).toHaveAttribute('aria-invalid', 'true');
	await expect(message(page)).toHaveAccessibleDescription('Write a message before sending.');
	await expect(entries(page)).toHaveCount(4);
	await message(page).pressSequentially('a');
	await expect(page.getByText('Write a message before sending.')).toHaveCount(0);
	await expect(message(page)).not.toHaveAttribute('aria-invalid', 'true');
	await expect(message(page)).toHaveAccessibleDescription('');
});

test('says when a reply was not sent, and keeps the words', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Fail to send this.');
	await expect(page.getByRole('alert')).toContainText(
		'Your reply was not sent. Example Mail refused the message.'
	);
	await expect(message(page)).toHaveValue('Fail to send this.');
	await expect(entries(page)).toHaveCount(4);
});

test('clears the not-sent notice on the next send', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Fail to send this.');
	await expect(page.getByText('Your reply was not sent.')).toBeVisible();
	await reply(page, 'Something that works.');
	await expect(entries(page)).toHaveCount(5);
	await expect(page.getByText('Your reply was not sent.')).toHaveCount(0);
});

test('lets the reader decide when it is not known whether a reply was sent', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this.');
	await expect(decide(page)).toContainText(
		'Marta Oliveira, Tomás Ribeiro and Inês Carvalho may get it twice'
	);
	await expect(button(page, 'Send')).toHaveCount(0);

	await button(page, 'Leave it').click();
	await expect(message(page)).toHaveValue('');
	await expect(button(page, 'Send')).toBeVisible();
	await expect(entries(page)).toHaveCount(4);
});

test('leaves it as it is', async ({ page }) => {
	await open(page, dinner);
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await reply(page, 'Lose track of this.');
	await expect(decide(page)).toBeVisible();
	await button(page, 'Leave it').click();
	await expect(page.getByRole('status')).toHaveText('Left as it is.');
	await expect(message(page)).toHaveValue('');
	await expect(page.getByRole('radio', { name: /^Everyone/ })).toBeChecked();
});

test('names only the sender when the reply was to them alone', async ({ page }) => {
	await open(page, dinner);
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await reply(page, 'Lose track of this.');
	await expect(decide(page)).toContainText('Marta Oliveira may get it twice');
	await expect(decide(page)).not.toContainText('Tomás Ribeiro');
	await expect(message(page)).toHaveAttribute('readonly', '');
	// A forced click: the page must turn it away, as a person could still attempt it.
	await page.getByRole('radio', { name: /^Everyone/ }).click({ force: true });
	await expect(page.getByRole('radio', { name: 'Marta Oliveira only' })).toBeChecked();
});

test('sends again only when the reader says so', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this.');
	await expect(button(page, 'Send again')).toBeVisible();
	// A fixed wait, to show that nothing is retried by itself.
	await page.waitForTimeout(800);
	await expect(entries(page)).toHaveCount(4);

	await button(page, 'Send again').click();
	await expect(entries(page)).toHaveCount(5);
	await expect(page.getByRole('status')).toHaveText('Sent.');
});

test('says so when sending again leaves it not known', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this twice.');
	await button(page, 'Send again').click();
	await expect(page.getByText('It is still not known whether it was sent.')).toBeVisible();
	await expect(decide(page)).toBeVisible();
	await expect(entries(page)).toHaveCount(4);

	await button(page, 'Send again').click();
	await expect(entries(page)).toHaveCount(5);
});

test('says so when sending again does not work', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this, then fail.');
	await button(page, 'Send again').click();
	await expect(
		page.getByText('Sending it again did not work. Example Mail refused the message.')
	).toBeVisible();
	await expect(decide(page)).toBeVisible();

	await button(page, 'Leave it').click();
	await expect(page.getByText(maybe)).toHaveCount(0);
});

test('keeps a reply that waits to be decided when the reader leaves', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this.');
	await expect(decide(page)).toBeVisible();
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(
		page.getByText(
			'A reply may or may not have been sent. It is in Dinner on the Saturday?, waiting for you to decide.'
		)
	).toBeVisible();
	await page.getByRole('link', { name: 'Dinner on the Saturday?', exact: true }).click();
	await expect(decide(page)).toBeVisible();
	await expect(message(page)).toHaveValue('Lose track of this.');

	await button(page, 'Leave it').click();
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(rows(page).first()).toBeVisible();
	await expect(page.getByText('A reply may or may not have been sent.')).toHaveCount(0);
});

test('does not carry a reply to another thread', async ({ page }) => {
	await open(page, 'Re: Lisbon, who is bringing what');
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await page.getByRole('link', { name: dinner, exact: true }).click();
	await expect(button(page, 'Star')).toBeVisible();
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await reply(page, 'Lose track of this.');
	await expect(decide(page)).toBeVisible();

	await page.evaluate(() => history.go(-2));
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lisbon, who is bringing what');
	await expect(message(page)).toHaveValue('');
	await expect(page.getByRole('radio', { name: /^Everyone/ })).toBeChecked();
	await expect(page.getByText(maybe)).toHaveCount(0);
	await expect(button(page, 'Send')).toBeVisible();
});

test('shows a reply being sent, and takes no other press meanwhile', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Send this slowly.');
	const sending = button(page, 'Sending…');
	await expect(sending).toHaveAttribute('aria-disabled', 'true');
	await expect(message(page)).toHaveAttribute('readonly', '');
	// A forced click: the page must turn it away while the reply is on its way.
	await button(page, 'Star').click({ force: true });
	await expect(button(page, 'Star')).toBeVisible();
	await expect(entries(page)).toHaveCount(5);
	await expect(button(page, 'Star')).toBeVisible();
});

test('ignores the second click of a double click on Send', async ({ page }) => {
	await open(page, dinner);
	await message(page).fill('Once is enough.');
	await button(page, 'Send').evaluate((element) => {
		element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
	});
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(entries(page)).toHaveCount(4);
	await expect(message(page)).toHaveValue('Once is enough.');

	await button(page, 'Send').click();
	await expect(entries(page)).toHaveCount(5);
});

test('offers no choice when a reply can only go to one', async ({ page }) => {
	await open(page, 'Your November bill is ready');
	await expect(page.getByRole('group', { name: 'Reply to' })).toHaveCount(0);
	await expect(page.getByText('To Fernhill Energy', { exact: true })).toBeVisible();
});

test('keeps a thread muted and archived when the reader replies', async ({ page }) => {
	await open(page, dinner);
	await button(page, 'Mute').click();
	await expect(button(page, 'Unmute')).toBeVisible();
	await reply(page, 'Hello.');
	await expect(entries(page)).toHaveCount(5);
	await expect(button(page, 'Unmute')).toBeVisible();

	await button(page, 'Archive').click();
	await expect(button(page, 'Unarchive')).toBeVisible();
	await reply(page, 'Hello again.');
	await expect(entries(page)).toHaveCount(6);
	await expect(button(page, 'Unarchive')).toBeVisible();

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(rows(page)).toHaveCount(12);
	await expect(rows(page).filter({ hasText: dinner })).toHaveCount(0);
});

test('puts the thread replied to last first', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'First reply.');
	await expect(entries(page)).toHaveCount(5);
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await page.getByRole('link', { name: 'Your November bill is ready', exact: true }).click();
	await expect(button(page, 'Star')).toBeVisible();
	await reply(page, 'Second reply.');
	await expect(entries(page)).toHaveCount(2);

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(rows(page).nth(0)).toContainText('Your November bill is ready');
	await expect(rows(page).nth(1)).toContainText('Dinner on the Saturday?');
});

test('breaks a long address', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await open(page, dinner);
	await reply(page, `https://example.org/${'a'.repeat(100)}`);
	await expect(entries(page)).toHaveCount(5);
	const fits = await page.evaluate(
		() => document.documentElement.scrollWidth <= document.documentElement.clientWidth
	);
	expect(fits).toBe(true);
});

test('keeps a reply that is on its way when the reader leaves and comes back', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Send this slowly.');
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await page.getByRole('link', { name: dinner, exact: true }).click();
	const sending = button(page, 'Sending…');
	await expect(sending).toHaveAttribute('aria-disabled', 'true');
	await expect(message(page)).toHaveValue('Send this slowly.');
	await expect(message(page)).toHaveAttribute('readonly', '');
	// A click turned away while the reply is on its way.
	await sending.evaluate((element) => {
		element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	});

	// Nothing is pressed: the page looks again by itself until the reply settles.
	await expect(entries(page)).toHaveCount(5);
	await expect(page.getByRole('status')).toHaveText('Sent.');
	await expect(message(page)).toHaveValue('');
	// A fixed wait, to show that nothing sends it a second time.
	await page.waitForTimeout(800);
	await expect(entries(page)).toHaveCount(5);
});

test('keeps a reply that was not sent when the reader leaves', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Fail to send this slowly.');
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(
		page.getByText(
			'A reply was not sent. It is in Dinner on the Saturday?, waiting for you to decide.'
		)
	).toBeVisible();
	await page.getByRole('link', { name: 'Dinner on the Saturday?', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText('Your reply was not sent.');
	await expect(message(page)).toHaveValue('Fail to send this slowly.');
	await expect(message(page)).not.toHaveAttribute('readonly', '');

	await reply(page, 'Better words.');
	await expect(entries(page)).toHaveCount(5);
	await expect(page.getByRole('alert')).toHaveCount(0);
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(rows(page).first()).toBeVisible();
	await expect(page.getByText('A reply was not sent.')).toHaveCount(0);
});

test('leaves a reply that was not sent', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Fail to send this.');
	await expect(page.getByRole('alert')).toContainText('Your reply was not sent.');
	await button(page, 'Leave it').click();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(message(page)).toHaveValue('');
	await expect(page.getByRole('status')).toHaveText('Left as it is.');
	await expect(entries(page)).toHaveCount(4);
});

test('keeps what happened when sending again, when the reader leaves', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this, then fail.');
	await button(page, 'Send again').click();
	await expect(page.getByText('Sending it again did not work.')).toBeVisible();
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await page.getByRole('link', { name: dinner, exact: true }).click();
	await expect(page.getByText('Sending it again did not work.')).toBeVisible();
});

test('announces each try that does not settle it', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this, then fail.');
	for (let press = 0; press < 2; press++) {
		await button(page, 'Send again').click();
		const announced = decide(page).getByRole('alert');
		await expect(announced).toHaveCount(1);
		await expect(announced).toHaveText(
			'Sending it again did not work. Example Mail refused the message.'
		);
	}
});

test('ignores the second click of a double click on Send again', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this twice.');
	await expect(decide(page)).toBeVisible();
	await button(page, 'Send again').evaluate((element) => {
		element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
	});
	// A fixed wait, to show that nothing follows the second click.
	await page.waitForTimeout(500);
	await expect(decide(page).getByRole('alert')).toHaveCount(0);
	await expect(entries(page)).toHaveCount(4);

	await button(page, 'Send again').click();
	await expect(page.getByText('It is still not known whether it was sent.')).toBeVisible();
});

test('does not call an unsure reply not sent', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Lose track of this, then fail.');
	await button(page, 'Send again').click();
	await expect(page.getByText('Sending it again did not work.')).toBeVisible();
	await expect(page.getByText('Your reply was not sent.')).toHaveCount(0);
	await expect(page.getByRole('main').locator('.notice')).toHaveCount(1);

	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(
		page.locator('.notice', { hasText: 'A reply may or may not have been sent.' })
	).toBeVisible();
});

test('announces a second refusal', async ({ page }) => {
	await open(page, dinner);
	await reply(page, 'Fail to send this.');
	const refusal = page.getByRole('alert').filter({ hasText: 'Your reply was not sent.' });
	await expect(refusal).toBeVisible();
	await refusal.evaluate((element) => {
		element.dataset.seen = 'yes';
	});

	await button(page, 'Send').click();
	await expect(button(page, 'Send')).toBeVisible();
	await expect(refusal).toBeVisible();
	await expect(refusal).not.toHaveAttribute('data-seen', 'yes');
});

test('hands back the choice of a reply that was not sent', async ({ page }) => {
	await open(page, dinner);
	await page.getByRole('radio', { name: 'Marta Oliveira only' }).check();
	await reply(page, 'Fail to send this slowly.');
	await page.getByRole('link', { name: 'Back to entries' }).click();
	await expect(page.getByText('A reply was not sent.')).toBeVisible();
	await page.getByRole('link', { name: 'Dinner on the Saturday?', exact: true }).click();
	await expect(page.getByRole('radio', { name: 'Marta Oliveira only' })).toBeChecked();
	await expect(message(page)).toHaveValue('Fail to send this slowly.');
});
