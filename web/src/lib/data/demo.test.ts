import { beforeEach, describe, expect, it } from 'vitest';
import { act, card, mainView, propose, reset, status, thread } from './demo.ts';
import type { Organize } from './types.ts';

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
	const action = (kind: Organize, entries: string[], id = `a${n++}`) => ({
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

describe('replying', () => {
	const send = (id: string, entry: string, words: string, to: 'one' | 'everyone' = 'everyone') =>
		act({ id, kind: 'reply', entry, to, words });
	const again = (id: string, threadId = 't-dinner') =>
		act({ id, kind: 'send-again', thread: threadId });
	const leave = (id: string, threadId = 't-dinner') => act({ id, kind: 'leave', thread: threadId });
	const dinner = async () => (await thread('t-dinner'))!;
	const pendingOf = async () => (await dinner()).pending;
	const people = ['Marta Oliveira', 'Tomás Ribeiro', 'Inês Carvalho'];
	const notKnown = 'Example Mail stopped answering while it was being sent.';
	const refused = 'Example Mail refused the message.';

	it('offers a reply to the newest entry of a thread', async () => {
		expect((await dinner()).reply).toEqual({
			entry: 'e1',
			one: 'Marta Oliveira',
			everyone: people,
			through: 'Example Mail',
			from: 'sam@example.org'
		});
	});

	it('offers no choice for a sender who wrote to no one else', async () => {
		expect((await thread('t-bill'))?.reply).toMatchObject({
			entry: 'e4',
			one: null,
			everyone: ['Fernhill Energy']
		});
	});

	it('offers no choice once the newest entry is the user\'s own', async () => {
		await send('abcdefgh1', 'e1', 'Hello');
		expect((await dinner()).reply).toMatchObject({ entry: 'r-abcdefgh', one: null, everyone: people });
	});

	it('adds an entry at the end for a reply to everyone', async () => {
		expect(await send('11111111-aaaa', 'e1', 'First.\n\n  Second.  \n\n\n')).toEqual({ kind: 'done' });
		const found = await dinner();
		expect(found.entries).toHaveLength(5);
		expect(found.pending).toBeNull();
		expect(found.entries[4]).toMatchObject({
			id: 'r-11111111',
			who: 'You',
			arrived: '2026-11-28T10:01',
			to: people,
			body: ['First.', 'Second.'],
			quoted: found.entries[3].body,
			attachments: [],
			flags: [],
			cards: [],
			unread: false,
			starred: false,
			archived: false,
			muted: false
		});
		const first = (await mainView({})).rows[0];
		expect(first).toMatchObject({ id: 'r-11111111', who: 'You', snippet: 'First.', inThread: 5 });
	});

	it('adds an entry to the sender alone for a reply to one', async () => {
		await send('22222222-aaaa', 'e1', 'Only you.', 'one');
		expect((await dinner()).entries[4].to).toEqual(['Marta Oliveira']);
	});

	it('adds one entry when the same id is delivered twice', async () => {
		await send('33333333-aaaa', 'e1', 'Once.');
		await send('33333333-aaaa', 'e1', 'Once.');
		expect((await dinner()).entries).toHaveLength(5);
	});

	it('sends nothing for blank words or an entry that does not exist', async () => {
		expect(await send('a1', 'e1', ' \n ')).toEqual({ kind: 'failed', why: 'There is nothing to send.' });
		expect(await send('a2', 'nope', 'Hello')).toEqual({ kind: 'failed', why: 'There is no such entry.' });
		expect(await send('a3', 'toString', 'Hello')).toEqual({ kind: 'failed', why: 'There is no such entry.' });
		expect((await dinner()).entries).toHaveLength(4);
		expect(await pendingOf()).toBeNull();
	});

	it('keeps the states of an archived or a muted thread', async () => {
		await act({ id: 'm1', kind: 'mute', entries: ['e1-1', 'e1-2', 'e1-3', 'e1'] });
		await send('r1111111', 'e1', 'Hello');
		expect((await dinner()).entries[4]).toMatchObject({ muted: true, archived: false });
		await act({ id: 'm2', kind: 'archive', entries: ['e1-1', 'e1-2', 'e1-3', 'e1', 'r-r1111111'] });
		await send('r2222222', 'r-r1111111', 'Again');
		expect((await dinner()).entries[5]).toMatchObject({ muted: true, archived: true });
		expect((await mainView({ archived: true })).rows.map((r) => r.threadId)).toContain('t-dinner');
	});

	it('moves the clock on a minute for each reply sent, so the latest sorts first', async () => {
		await send('c1111111', 'e1', 'In the dinner thread.');
		await send('c2222222', 'e4', 'In the bill thread.');
		const view = await mainView({});
		expect(view.now).toBe('2026-11-28T10:02');
		expect(view.rows.slice(0, 2).map((r) => r.threadId)).toEqual(['t-bill', 't-dinner']);
		expect((await thread('t-dinner'))?.now).toBe('2026-11-28T10:02');
		expect((await status()).now).toBe('2026-11-28T10:02');
	});

	describe('a reply on its way', () => {
		it('is on its way from the moment it is accepted, and refuses another meanwhile', async () => {
			const first = send('s1', 'e1', 'Send this slowly.', 'one');
			expect(await pendingOf()).toMatchObject({
				state: 'sending',
				entry: 'e1',
				to: 'one',
				words: 'Send this slowly.',
				names: ['Marta Oliveira'],
				why: null,
				again: null,
				tries: 1
			});
			expect(await send('s2', 'e1', 'Something else.')).toEqual({
				kind: 'failed',
				why: 'A reply in this thread is being sent.'
			});
			expect(await leave('s3')).toEqual({ kind: 'failed', why: 'A reply in this thread is being sent.' });
			expect((await status()).undecided).toEqual([]);
			expect(await first).toEqual({ kind: 'done' });
			expect(await pendingOf()).toBeNull();
			expect((await dinner()).entries).toHaveLength(5);
		});

		it('is not sent after a pause for "Fail to send this slowly."', async () => {
			const first = send('f1', 'e1', 'Fail to send this slowly.');
			expect((await pendingOf())?.state).toBe('sending');
			expect(await first).toEqual({ kind: 'failed', why: refused });
			expect(await pendingOf()).toMatchObject({ state: 'not-sent', why: refused, tries: 1 });
		});
	});

	describe('a reply that was not sent', () => {
		it('is kept, and listed as waiting on the reader', async () => {
			expect(await send('n1', 'e1', ' Fail to send this. ')).toEqual({ kind: 'failed', why: refused });
			expect(await pendingOf()).toMatchObject({
				state: 'not-sent',
				words: ' Fail to send this. ',
				why: refused,
				again: null
			});
			expect((await dinner()).entries).toHaveLength(4);
			expect((await status()).undecided).toEqual([
				{ threadId: 't-dinner', title: 'Dinner on the Saturday?', state: 'not-sent' }
			]);
		});

		it('is refused every time', async () => {
			for (const id of ['n2', 'n3']) {
				expect(await send(id, 'e1', 'Fail to send this.')).toEqual({ kind: 'failed', why: refused });
			}
		});

		it('is replaced by the next reply', async () => {
			await send('n4', 'e1', 'Fail to send this.');
			expect(await send('n5', 'e1', 'Better words.')).toEqual({ kind: 'done' });
			expect(await pendingOf()).toBeNull();
			expect((await dinner()).entries).toHaveLength(5);
			expect((await status()).undecided).toEqual([]);
		});

		it('is dropped by leaving it, which adds nothing', async () => {
			await send('n6', 'e1', 'Fail to send this.');
			expect(await leave('n7')).toEqual({ kind: 'done' });
			expect(await pendingOf()).toBeNull();
			expect((await dinner()).entries).toHaveLength(4);
		});

		it('cannot be sent again as it is', async () => {
			await send('n8', 'e1', 'Fail to send this.');
			expect(await again('n9')).toEqual({
				kind: 'failed',
				why: 'No reply in this thread is waiting to be decided.'
			});
		});

		it('is left alone by a reply with blank words', async () => {
			await send('n10', 'e1', 'Fail to send this.');
			await send('n11', 'e1', '  ');
			expect((await pendingOf())?.state).toBe('not-sent');
		});
	});

	describe('a reply that is not known', () => {
		const lose = (id = 'u1', words = 'Lose track of this.') => send(id, 'e1', words, 'one');

		it('is kept on its thread, with who it was going to', async () => {
			expect(await lose()).toEqual({ kind: 'unknown', why: notKnown });
			expect(await pendingOf()).toEqual({
				state: 'unsure',
				entry: 'e1',
				to: 'one',
				words: 'Lose track of this.',
				names: ['Marta Oliveira'],
				why: notKnown,
				again: null,
				tries: 1
			});
			expect((await dinner()).entries).toHaveLength(4);
			expect((await status()).undecided).toEqual([
				{ threadId: 't-dinner', title: 'Dinner on the Saturday?', state: 'unsure' }
			]);
		});

		it('refuses another reply in the same thread meanwhile', async () => {
			await lose();
			expect(await send('u2', 'e1', 'Something else.')).toEqual({
				kind: 'failed',
				why: 'A reply in this thread is waiting to be decided.'
			});
			expect((await pendingOf())?.words).toBe('Lose track of this.');
		});

		it('is sent as it was, to the same people, by sending again once', async () => {
			await lose();
			expect(await again('u3')).toEqual({ kind: 'done' });
			expect((await dinner()).entries[4]).toMatchObject({
				to: ['Marta Oliveira'],
				body: ['Lose track of this.']
			});
			expect(await pendingOf()).toBeNull();
			expect((await status()).undecided).toEqual([]);
		});

		it('is on its way again while it is tried again', async () => {
			await lose('u4', 'Lose track of this twice.');
			const second = again('u5');
			expect(await pendingOf()).toMatchObject({ state: 'sending', tries: 2, why: null });
			await second;
		});

		it('stays unsure, with what happened, when sending again leaves it not known', async () => {
			await lose('u6', 'Lose track of this twice.');
			expect(await again('u7')).toEqual({ kind: 'unknown', why: notKnown });
			expect(await pendingOf()).toMatchObject({
				state: 'unsure',
				tries: 2,
				why: notKnown,
				again: { kind: 'unknown', why: notKnown }
			});
			expect(await again('u8')).toEqual({ kind: 'done' });
			expect((await dinner()).entries).toHaveLength(5);
		});

		it('stays unsure, with its earlier reason, when sending again is refused', async () => {
			await lose('u9', 'Lose track of this, then fail.');
			expect(await again('u10')).toEqual({ kind: 'failed', why: refused });
			expect(await pendingOf()).toMatchObject({
				state: 'unsure',
				tries: 2,
				why: notKnown,
				again: { kind: 'failed', why: refused }
			});
			expect(await again('u11')).toEqual({ kind: 'failed', why: refused });
			expect((await pendingOf())?.tries).toBe(3);
			expect((await dinner()).entries).toHaveLength(4);
		});

		it('is dropped by leaving it, which adds nothing', async () => {
			await lose();
			expect(await leave('u12')).toEqual({ kind: 'done' });
			expect(await pendingOf()).toBeNull();
			expect((await dinner()).entries).toHaveLength(4);
			expect((await status()).undecided).toEqual([]);
		});

		it('counts tries per thread', async () => {
			await lose('p1');
			await leave('p2');
			expect((await lose('p3')).kind).toBe('unknown');
			expect((await send('p4', 'e4', 'Lose track of this.')).kind).toBe('unknown');
		});
	});

	it('answers leaving or sending again where nothing waits', async () => {
		const none = { kind: 'failed', why: 'No reply in this thread is waiting to be decided.' };
		expect(await again('x1')).toEqual(none);
		expect(await leave('x2')).toEqual(none);
		expect(await again('x3', 'nope')).toEqual({ kind: 'failed', why: 'There is no such thread.' });
		expect(await leave('x4', 'toString')).toEqual({ kind: 'failed', why: 'There is no such thread.' });
	});

	it('lists a reply waiting to be decided in each thread, and none on its way', async () => {
		await send('y1', 'e1', 'Lose track of this.');
		await send('y2', 'e4', 'Fail to send this.');
		const slow = send('y3', 'e2', 'Send this slowly.');
		expect((await status()).undecided).toEqual([
			{ threadId: 't-dinner', title: 'Dinner on the Saturday?', state: 'unsure' },
			{ threadId: 't-bill', title: 'Your November bill is ready', state: 'not-sent' }
		]);
		await slow;
	});

	it('forgets pending replies and the clock on reset', async () => {
		await send('z1', 'e1', 'Lose track of this.');
		await send('z2', 'e4', 'Hello');
		reset();
		expect(await pendingOf()).toBeNull();
		expect((await status()).undecided).toEqual([]);
		expect((await mainView({})).now).toBe('2026-11-28T10:00');
		expect((await dinner()).entries).toHaveLength(4);
		expect((await mainView({})).rows[0].id).toBe('e1');
	});

	it('keeps rows and threads consistent after a reply', async () => {
		await send('e0000000', 'e1', 'Hello');
		for (const row of (await mainView({})).rows) {
			if (row.threadId === null) continue;
			const found = (await thread(row.threadId))!;
			const newest = found.entries.at(-1)!;
			expect(found.entries, row.id).toHaveLength(row.inThread);
			expect(newest.id).toBe(row.id);
			expect(newest.who).toBe(row.who);
			expect(newest.arrived).toBe(row.arrived);
			expect(newest.body[0]).toBe(row.snippet);
			expect(newest.attachments).toHaveLength(row.attachments);
		}
	});
});

describe('card', () => {
	const trip = async () => (await card('trip'))!;
	const settle = (
		id: string,
		kind: 'apply-patch' | 'discard-patch' = 'apply-patch',
		cardId = 'trip',
		patch = 'p-trip-1'
	) => act({ id, kind, card: cardId, patch });
	const valueOf = async (attribute: string) =>
		(await trip()).attributes.find((a) => a.id === attribute)!;
	const wrong = { kind: 'failed', why: 'That patch is no longer waiting.' };

	it('holds every entry that lists it, newest first, as rows of the entries themselves', async () => {
		const found = await trip();
		expect(found.entries.map((r) => r.id)).toEqual(['e1', 'e2', 'e9', 'e10', 'e11', 'e12', 'e13']);
		expect(found.entries.some((r) => r.cards.some((c) => c.id === 'trip'))).toBe(false);
		expect(found.entries[0]).toMatchObject({
			who: 'Marta Oliveira',
			title: 'Re: Dinner on the Saturday?',
			threadId: 't-dinner',
			inThread: 4,
			attachments: 1,
			unread: true,
			cards: []
		});
		expect(found.entries[4]).toMatchObject({ id: 'e11', threadId: null, entryType: 'Transaction' });
		expect(found.entries[1].cards.map((c) => c.id)).toEqual(['flight-412']);
		expect(found.now).toBe('2026-11-28T10:00');
		expect(found).toMatchObject({ type: 'Trip', title: 'Lisbon, 11 to 15 December', version: 2 });
	});

	it('has the attributes the invented data defines', async () => {
		const found = await trip();
		const link = (id: string, threadId: string | null, title: string) => ({ id, threadId, title });
		expect(found.attributes).toEqual([
			{
				id: 'destination',
				name: 'Destination',
				value: 'Lisbon',
				decidedBy: 'you',
				decidedOn: '2026-11-20T18:05',
				replaced: { by: 'small-local', value: 'Lisboa' },
				from: [],
				lookedIn: null
			},
			{
				id: 'starts',
				name: 'Starts',
				value: 'Friday 11 December 2026',
				decidedBy: 'small-local',
				decidedOn: null,
				replaced: null,
				from: [link('e12', 't-booking', 'Your booking is confirmed: Lisbon, 11 December')],
				lookedIn: null
			},
			{
				id: 'ends',
				name: 'Ends',
				value: 'Tuesday 15 December 2026',
				decidedBy: 'small-local',
				decidedOn: null,
				replaced: null,
				from: [link('e10', 't-hotel', 'Reservation 48213 is confirmed')],
				lookedIn: null
			},
			{
				id: 'travellers',
				name: 'Travellers',
				value: '3',
				decidedBy: 'small-local',
				decidedOn: null,
				replaced: null,
				from: [link('e9', 't-packing', 'Re: Lisbon, who is bringing what')],
				lookedIn: null
			},
			{
				id: 'total-cost',
				name: 'Total cost',
				value: '€1,032.60',
				decidedBy: 'small-local',
				decidedOn: null,
				replaced: null,
				from: [link('e11', null, 'Hotel Miradouro'), link('e13', null, 'Albatross Air')],
				lookedIn: null
			},
			{
				id: 'check-in',
				name: 'Check-in time',
				value: null,
				decidedBy: 'small-local',
				decidedOn: null,
				replaced: null,
				from: [],
				lookedIn: 7
			}
		]);
		expect(found.patch).toEqual({
			id: 'p-trip-1',
			by: 'small-local',
			read: 7,
			changes: [
				{
					attribute: 'travellers',
					name: 'Travellers',
					now: '3',
					wouldBe: '4',
					from: [link('e1', 't-dinner', 'Re: Dinner on the Saturday?')]
				},
				{
					attribute: 'check-in',
					name: 'Check-in time',
					now: null,
					wouldBe: '3:00pm',
					from: [link('e10', 't-hotel', 'Reservation 48213 is confirmed')]
				}
			]
		});
	});

	it('has the other cards, and a patch only on the books', async () => {
		const expected: Record<string, [string, string, (string | null)[]]> = {
			'flight-412': ['Flight', 'AB 412 on 11 December', ['AB 412', 'Friday 11 December 2026, 7:55am']],
			'flight-415': ['Flight', 'AB 415 on 15 December', ['AB 415', null]],
			bill: ['Bill', 'Fernhill Energy, due 4 December', ['€84.20', 'Friday 4 December 2026']],
			'purchase-books': ['Purchase', 'Paperbark Books order 20931', ['20931', null]],
			'purchase-hotel': ['Purchase', 'Hotel Miradouro reservation 48213', ['48213', '€620.00']],
			'purchase-flights': ['Purchase', 'Albatross Air booking QK7R2M', ['QK7R2M', '€412.60']]
		};
		for (const [id, [type, title, values]] of Object.entries(expected)) {
			const found = (await card(id))!;
			expect(found, id).toMatchObject({ type, title, version: 1 });
			expect(found.patch === null, id).toBe(id !== 'purchase-books');
			expect(found.attributes.map((a) => a.value), id).toEqual(values);
			expect(found.attributes.every((a) => a.decidedBy === 'small-local'), id).toBe(true);
		}
		const flight = (await card('flight-415'))!;
		expect(flight.attributes[1]).toMatchObject({ value: null, lookedIn: flight.entries.length });
		expect((await card('flight-412'))!.attributes[1].from.map((e) => e.id)).toEqual(['e2']);
		expect((await card('purchase-books'))!.attributes[1]).toMatchObject({ value: null, lookedIn: 1 });
	});

	it('lists the cards that share an entry, in the order the demo defines cards', async () => {
		expect((await trip()).shared).toEqual([
			{ id: 'flight-412', type: 'Flight', title: 'AB 412 on 11 December', shared: 2 },
			{ id: 'flight-415', type: 'Flight', title: 'AB 415 on 15 December', shared: 1 },
			{ id: 'purchase-hotel', type: 'Purchase', title: 'Hotel Miradouro reservation 48213', shared: 2 },
			{ id: 'purchase-flights', type: 'Purchase', title: 'Albatross Air booking QK7R2M', shared: 2 }
		]);
		expect((await card('bill'))!.shared).toEqual([]);
	});

	it('opens every card that a row or a thread entry refers to, and each holds what lists it', async () => {
		const refs = new Set<string>();
		const view = [...(await mainView({})).rows, ...(await mainView({ archived: true })).rows];
		for (const r of view) for (const c of r.cards) refs.add(c.id);
		for (const r of view) {
			if (r.threadId === null) continue;
			for (const e of (await thread(r.threadId))!.entries) for (const c of e.cards) refs.add(c.id);
		}
		expect([...refs].sort()).toEqual(
			['bill', 'flight-412', 'flight-415', 'purchase-books', 'purchase-flights', 'purchase-hotel', 'trip']
		);
		for (const id of refs) {
			const found = await card(id);
			expect(found, id).not.toBeNull();
			for (const held of found!.entries) {
				const own = held.threadId
					? (await thread(held.threadId))!.entries.find((e) => e.id === held.id)!.cards
					: view.find((r) => r.id === held.id)!.cards;
				expect(own.map((c) => c.id), `${id} ${held.id}`).toContain(id);
			}
		}
	});

	it('titles each held entry as the main view titles it', async () => {
		const shown = (await mainView({})).rows;
		for (const held of (await trip()).entries) {
			const same = shown.find((r) => (held.threadId ? r.threadId === held.threadId : r.id === held.id));
			expect(held.title, held.id).toBe(same?.title);
		}
	});

	it('answers null for an id that is no card', async () => {
		for (const id of ['nope', 'toString', '__proto__', 'constructor']) {
			expect(await card(id), id).toBeNull();
		}
	});

	it('applies the patch', async () => {
		expect(await settle('apply-1')).toEqual({ kind: 'done' });
		const found = await trip();
		expect(found.patch).toBeNull();
		expect(found.attributes.find((a) => a.id === 'travellers')).toMatchObject({
			value: '4',
			decidedBy: 'small-local',
			decidedOn: null,
			replaced: null,
			lookedIn: null,
			from: [{ id: 'e1', threadId: 't-dinner', title: 'Re: Dinner on the Saturday?' }]
		});
		expect(found.attributes.find((a) => a.id === 'check-in')).toMatchObject({
			value: '3:00pm',
			lookedIn: null,
			from: [{ id: 'e10' }]
		});
		expect(await valueOf('destination')).toMatchObject({
			value: 'Lisbon',
			decidedBy: 'you',
			decidedOn: '2026-11-20T18:05',
			replaced: { by: 'small-local', value: 'Lisboa' }
		});
	});

	it('discards the patch and changes nothing else', async () => {
		const before = (await trip()).attributes;
		expect(await settle('discard-1', 'discard-patch')).toEqual({ kind: 'done' });
		const found = await trip();
		expect(found.patch).toBeNull();
		expect(found.attributes).toEqual(before);
	});

	it('applies the same action id once', async () => {
		expect(await settle('same-1')).toEqual({ kind: 'done' });
		expect(await settle('same-1')).toEqual({ kind: 'done' });
		expect((await valueOf('travellers')).value).toBe('4');
	});

	it('fails for a wrong patch id and changes nothing', async () => {
		const before = await trip();
		expect(await settle('w1', 'apply-patch', 'trip', 'p-other')).toEqual(wrong);
		expect(await settle('w2', 'discard-patch', 'trip', 'toString')).toEqual(wrong);
		expect(await trip()).toEqual(before);
	});

	it('fails for a card that does not exist', async () => {
		const before = await trip();
		for (const id of ['nope', 'toString', '__proto__']) {
			expect(await settle(`c-${id}`, 'apply-patch', id)).toEqual({
				kind: 'failed',
				why: 'There is no such card.'
			});
		}
		expect(await trip()).toEqual(before);
	});

	it('fails for a second apply once the patch is gone, and for a card without a patch', async () => {
		await settle('first');
		const after = await trip();
		expect(await settle('second')).toEqual(wrong);
		expect(await trip()).toEqual(after);
		expect(await settle('third', 'discard-patch', 'bill', 'p-trip-1')).toEqual(wrong);
	});

	it('gives the books a slow patch for one value read from one entry', async () => {
		const books = (await card('purchase-books'))!;
		expect(books.patch).toEqual({
			id: 'p-books-slow',
			by: 'small-local',
			read: books.entries.length,
			changes: [
				{
					attribute: 'total',
					name: 'Total',
					now: null,
					wouldBe: '€38.50',
					from: [{ id: 'e6', threadId: 't-order', title: 'Your order 20931 has shipped' }]
				}
			]
		});
		expect(await settle('slow-1', 'apply-patch', 'purchase-books', 'p-books-slow')).toEqual({
			kind: 'done'
		});
		expect((await card('purchase-books'))!.attributes[1]).toMatchObject({ value: '€38.50' });
	});

	it('never shows or applies a change to what the user decided', async () => {
		const change = (attribute: string, name: string, now: string, wouldBe: string) => ({
			attribute,
			name,
			now,
			wouldBe,
			from: []
		});
		propose('trip', {
			id: 'p-mixed',
			by: 'small-local',
			read: 7,
			changes: [
				change('destination', 'Destination', 'Lisbon', 'Lisboa'),
				change('travellers', 'Travellers', '3', '5')
			]
		});
		expect((await trip()).patch?.changes.map((c) => c.attribute)).toEqual(['travellers']);
		expect(await settle('mixed-1', 'apply-patch', 'trip', 'p-mixed')).toEqual({ kind: 'done' });
		expect(await valueOf('destination')).toMatchObject({
			value: 'Lisbon',
			decidedBy: 'you',
			replaced: { by: 'small-local', value: 'Lisboa' }
		});
		expect((await valueOf('travellers')).value).toBe('5');

		reset();
		propose('trip', {
			id: 'p-only',
			by: 'small-local',
			read: 7,
			changes: [change('destination', 'Destination', 'Lisbon', 'Lisboa')]
		});
		expect((await trip()).patch).toBeNull();
		expect(await settle('only-1', 'apply-patch', 'trip', 'p-only')).toEqual(wrong);
	});

	it('keeps the entry it was built from after a reply', async () => {
		await act({ id: 'card-reply', kind: 'reply', entry: 'e1', to: 'everyone', words: 'See you there.' });
		const found = await trip();
		expect(found.entries.map((r) => r.id)).toEqual(['e1', 'e2', 'e9', 'e10', 'e11', 'e12', 'e13']);
		expect(found.entries[0]).toMatchObject({ who: 'Marta Oliveira', inThread: 5 });
		expect(found.entries[0].snippet).toMatch(/^I can book the table/);
	});

	it('brings the patch back on reset', async () => {
		await settle('gone-1');
		reset();
		const found = await trip();
		expect(found.patch).not.toBeNull();
		expect((await valueOf('travellers')).value).toBe('3');
		expect(await settle('gone-1')).toEqual({ kind: 'done' });
	});
});

describe('status', () => {
	it('answers what is behind', async () => {
		expect(await status()).toEqual({
			now: '2026-11-28T10:00',
			newestArrived: '2026-11-28T09:42',
			unreachableModels: [{ name: 'small-local', waiting: 3 }],
			undecided: []
		});
	});

	it('counts a reply the reader sent as the newest entry', async () => {
		await act({ id: 'status-reply', kind: 'reply', entry: 'e1', to: 'everyone', words: 'On my way.' });
		expect((await status()).newestArrived).toBe('2026-11-28T10:01');
	});
});
