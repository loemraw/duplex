import { beforeEach, describe, expect, it } from 'vitest';
import { act, mainView, reset, status, thread } from './demo.ts';

beforeEach(reset);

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
			expect(found?.entries.some((e) => e.unread)).toBe(row.unread);
			expect(found?.entries.some((e) => e.starred)).toBe(row.starred);
			expect(found?.entries.every((e) => e.archived)).toBe(row.archived);
			expect(found?.entries.every((e) => e.muted)).toBe(row.muted);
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

describe('act', () => {
	const dinnerIds = ['e1-1', 'e1-2', 'e1-3', 'e1'];
	let n = 0;
	const action = (kind: Parameters<typeof act>[0]['kind'], entries: string[], id = `a${n++}`) => ({
		id,
		kind,
		entries
	});
	const rowOf = async (id: string, show = {}) =>
		(await mainView(show)).rows.find((r) => r.id === id);

	it('archives a thread only when every entry is archived', async () => {
		await act(action('archive', dinnerIds.slice(0, 3)));
		expect(await rowOf('e1')).toBeDefined();
		await act(action('archive', dinnerIds));
		expect(await rowOf('e1')).toBeUndefined();
		expect(await rowOf('e1', { archived: true })).toBeDefined();
		expect((await thread('t-dinner'))?.entries.every((e) => e.archived)).toBe(true);
		await act(action('unarchive', dinnerIds));
		expect(await rowOf('e1')).toBeDefined();
	});

	it('stars a row when any entry is starred', async () => {
		await act(action('star', ['e1-2']));
		expect((await rowOf('e1'))?.starred).toBe(true);
	});

	it('mutes a row only when every entry is muted', async () => {
		await act(action('mute', dinnerIds));
		expect((await rowOf('e1'))?.muted).toBe(true);
		await act(action('unmute', ['e1-1']));
		expect((await rowOf('e1'))?.muted).toBe(false);
	});

	it('marks read and unread', async () => {
		await act(action('mark-read', ['e1']));
		expect((await rowOf('e1'))?.unread).toBe(false);
		const needsReply = (await mainView({})).flags.find((f) => f.id === 'needs-a-reply');
		expect(needsReply?.waiting).toBe(1);
		await act(action('mark-unread', ['e9']));
		expect((await rowOf('e9'))?.unread).toBe(true);
	});

	it('makes a row unread when an older entry is marked unread', async () => {
		await act(action('mark-read', ['e1']));
		expect((await rowOf('e1'))?.unread).toBe(false);
		await act(action('mark-unread', ['e1-1']));
		expect((await rowOf('e1'))?.unread).toBe(true);
	});

	it('applies an action once however often it is delivered', async () => {
		await act(action('star', ['e1'], 'first'));
		await act(action('unstar', ['e1'], 'second'));
		expect(await act(action('star', ['e1'], 'first'))).toEqual({ kind: 'done' });
		expect((await rowOf('e1'))?.starred).toBe(false);
	});

	it('changes nothing when an entry does not exist', async () => {
		for (const missing of ['e99', 'toString', '__proto__']) {
			const outcome = await act(action('archive', ['e2', missing]));
			expect(outcome).toEqual({ kind: 'failed', why: 'There is no such entry.' });
			expect(await rowOf('e2')).toBeDefined();
		}
	});

	it('works on an entry that stands alone', async () => {
		await act(action('archive', ['e11']));
		expect(await rowOf('e11')).toBeUndefined();
		expect(await rowOf('e11', { archived: true })).toBeDefined();
	});

	it('puts everything back on reset', async () => {
		await act(action('archive', dinnerIds));
		await act(action('star', ['e2']));
		reset();
		expect(await rowOf('e1')).toBeDefined();
		expect((await rowOf('e2'))?.starred).toBe(false);
		expect(await act(action('archive', dinnerIds, 'a0'))).toEqual({ kind: 'done' });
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
