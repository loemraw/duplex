// @vitest-environment happy-dom
// The thread view is drawn in a DOM with the data's answers replaced, to show what it says when the data refuses an action.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { act, thread } from '#lib/data/index.ts';
import ThreadView from '#lib/ThreadView.svelte';

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn(async () => {}) }));
vi.mock('#lib/data/index.ts', async (original) => ({
	...(await original<typeof import('#lib/data/index.ts')>()),
	act: vi.fn()
}));

let drawn: { instance: Record<string, unknown>; target: HTMLElement } | null = null;

afterEach(() => {
	if (drawn) {
		unmount(drawn.instance);
		drawn.target.remove();
		drawn = null;
	}
	vi.mocked(act).mockReset();
});

/** Draws the dinner thread, with the data answering done to everything except one kind of action. */
async function draw(refused: string, why: string) {
	vi.mocked(act).mockImplementation(async (action) =>
		action.kind === refused ? { kind: 'failed', why } : { kind: 'done' }
	);
	const dinner = await thread('t-dinner');
	if (dinner === null) throw new Error('The dinner thread is missing from the data.');
	const target = document.createElement('div');
	document.body.appendChild(target);
	const instance = mount(ThreadView, { target, props: { thread: dinner } });
	flushSync();
	drawn = { instance, target };
	return target;
}

function buttonNamed(target: HTMLElement, text: string): HTMLButtonElement {
	const found = [...target.querySelectorAll('button')].find((b) => b.textContent === text);
	if (!found) throw new Error(`There is no button with the text "${text}".`);
	return found;
}

const press = (button: HTMLButtonElement) =>
	button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));

const alertIn = (target: HTMLElement) => target.querySelector('[role="alert"]');
const said = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();

describe('the thread view', () => {
	it('announces that nothing was changed when an organizing press is refused', async () => {
		const target = await draw('archive', 'There is no such entry.');
		press(buttonNamed(target, 'Archive'));
		await vi.waitFor(() => expect(alertIn(target)).not.toBeNull());
		const notice = alertIn(target)!;
		expect(notice.classList.contains('notice')).toBe(true);
		expect(notice.classList.contains('problem')).toBe(true);
		expect(said(notice)).toBe('Nothing was changed. There is no such entry.');
		expect(target.querySelectorAll('[role="alert"]')).toHaveLength(1);
	});

	it('announces that a reply was not sent when the data turns it away', async () => {
		const target = await draw('reply', 'A reply in this thread is being sent.');
		const box = target.querySelector('textarea')!;
		box.value = 'See you there.';
		box.dispatchEvent(new Event('input', { bubbles: true }));
		flushSync();
		press(buttonNamed(target, 'Send'));
		await vi.waitFor(() => expect(alertIn(target)).not.toBeNull());
		const notice = alertIn(target)!;
		expect(notice.classList.contains('notice')).toBe(true);
		expect(notice.classList.contains('problem')).toBe(true);
		expect(said(notice)).toBe('Your reply was not sent. A reply in this thread is being sent.');
		expect(target.querySelectorAll('[role="alert"]')).toHaveLength(1);
		expect(box.value).toBe('See you there.');
	});
});
