import { describe, expect, it } from 'vitest';
import { mainView, status, thread } from './demo.ts';

describe('thread', () => {
	it('answers t-dinner with its four entries, oldest first', async () => {
		const found = await thread('t-dinner');
		expect(found?.entries.map((e) => e.id)).toEqual(['e1-1', 'e1-2', 'e1-3', 'e1']);
		const last = found?.entries[3];
		expect(last?.quoted).toEqual(found?.entries[2].body);
		expect(last?.attachments).toHaveLength(1);
	});

	it('answers null for an id that is no thread', async () => {
		expect(await thread('nope')).toBeNull();
	});

	it('answers null for the names every object inherits', async () => {
		for (const id of ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'valueOf']) {
			expect(await thread(id), id).toBeNull();
		}
	});

	it('shows no rows for a flag named like an inherited property', async () => {
		expect((await mainView({ flag: 'toString' })).rows).toEqual([]);
		expect((await mainView({ flag: '__proto__' })).rows).toEqual([]);
	});

	it('agrees with the main view for every row that has a thread', async () => {
		const shown = [...(await mainView({})).rows, ...(await mainView({ archived: true })).rows];
		let checked = 0;
		for (const row of shown) {
			if (row.threadId === null) continue;
			const found = await thread(row.threadId);
			expect(found, row.id).not.toBeNull();
			expect(found?.entries, row.id).toHaveLength(row.inThread);
			const newest = found?.entries.at(-1);
			expect(newest?.id).toBe(row.id);
			expect(newest?.who).toBe(row.who);
			expect(newest?.arrived).toBe(row.arrived);
			expect(newest?.unread).toBe(row.unread);
			expect(newest?.flags.map((f) => f.id)).toEqual(row.flags.map((f) => f.id));
			expect(newest?.cards.map((c) => c.id)).toEqual(row.cards.map((c) => c.id));
			expect(newest?.attachments).toHaveLength(row.attachments);
			checked++;
		}
		expect(checked).toBe(12);
	});
});

const ids = (view: Awaited<ReturnType<typeof mainView>>) => view.rows.map((r) => r.id);

describe('mainView', () => {
	it('shows the entries that are not archived, newest first', async () => {
		const view = await mainView({});
		expect(view.rows).toHaveLength(13);
		expect(view.rows.every((r) => !r.archived)).toBe(true);
		expect(view.rows[0].id).toBe('e1');
		expect(view.rows.at(-1)?.id).toBe('e13');
		const arrived = view.rows.map((r) => r.arrived);
		expect(arrived).toEqual([...arrived].sort().reverse());
	});

	it('shows only entries that carry the flag', async () => {
		expect(ids(await mainView({ flag: 'promotion' }))).toEqual(['e8']);
	});

	it('shows archived entries in place of the others', async () => {
		expect(ids(await mainView({ archived: true }))).toEqual(['e14']);
	});

	it('combines archived with a flag', async () => {
		expect((await mainView({ archived: true, flag: 'newsletter' })).rows).toEqual([]);
	});

	it('shows nothing for a flag that does not exist', async () => {
		expect((await mainView({ flag: 'no-such-flag' })).rows).toEqual([]);
	});

	it('counts only what waits on the user, whatever is asked', async () => {
		for (const show of [{}, { flag: 'promotion' }, { archived: true }, { flag: 'no-such-flag' }]) {
			const { flags } = await mainView(show);
			expect(flags).toHaveLength(5);
			for (const flag of flags) {
				expect(flag.waiting).toBe(flag.id === 'needs-a-reply' ? 1 : null);
			}
		}
	});
});

describe('status', () => {
	it('answers what is behind', async () => {
		expect(await status()).toEqual({
			now: '2026-11-28T10:00',
			newestArrived: '2026-11-28T09:42',
			unreachableModels: [{ name: 'small-local', waiting: 3 }]
		});
	});
});
