import { describe, expect, it } from 'vitest';
import { thread } from '#lib/data/index.ts';
import type { Thread, ThreadEntry } from '#lib/data/index.ts';
import {
	accepts,
	buttonText,
	openStates,
	entryFacts,
	laidOut,
	offered,
	startsOpen,
	threadFacts,
	toMarkRead,
	understanding,
	unreadIn
} from './thread.ts';

describe('offered', () => {
	const withEntries = (
		made: Thread,
		change: (e: ThreadEntry, i: number) => Partial<ThreadEntry>
	) => ({ ...made, entries: made.entries.map((e, i) => ({ ...e, ...change(e, i) })) });
	const all = ['e1-1', 'e1-2', 'e1-3', 'e1'];

	it('offers four ways, as the thread starts', async () => {
		expect(offered(await dinner())).toEqual([
			{ place: 'archive', kind: 'archive', name: 'Archive', doing: 'Archiving…', done: 'Archived.', entries: all },
			{ place: 'star', kind: 'star', name: 'Star', doing: 'Starring…', done: 'Starred.', entries: all },
			{ place: 'read', kind: 'mark-read', name: 'Mark read', doing: 'Marking read…', done: 'Marked read.', entries: ['e1'] },
			{ place: 'mute', kind: 'mute', name: 'Mute', doing: 'Muting…', done: 'Muted.', entries: all }
		]);
	});

	it('offers the other half of each pair once the first is done', async () => {
		const made = await dinner();
		expect(offered(withEntries(made, () => ({ archived: true })))[0]).toEqual({
			place: 'archive', kind: 'unarchive', name: 'Unarchive', doing: 'Unarchiving…', done: 'Unarchived.', entries: all
		});
		expect(offered(withEntries(made, (_, i) => ({ starred: i === 1 })))[1]).toEqual({
			place: 'star', kind: 'unstar', name: 'Unstar', doing: 'Unstarring…', done: 'Unstarred.', entries: all
		});
		expect(offered(withEntries(made, () => ({ unread: false })))[2]).toEqual({
			place: 'read', kind: 'mark-unread', name: 'Mark unread', doing: 'Marking unread…', done: 'Marked unread.', entries: ['e1']
		});
		expect(offered(withEntries(made, () => ({ muted: true })))[3]).toEqual({
			place: 'mute', kind: 'unmute', name: 'Unmute', doing: 'Unmuting…', done: 'Unmuted.', entries: all
		});
	});

	it('keeps the archive and mute halves when only some entries are done', async () => {
		const made = await dinner();
		expect(offered(withEntries(made, (_, i) => ({ archived: i > 0 })))[0].kind).toBe('archive');
		expect(offered(withEntries(made, (_, i) => ({ muted: i > 0 })))[3].kind).toBe('mute');
	});

	it('names only the unread entries for Mark read', async () => {
		const made = withEntries(await dinner(), (_, i) => ({ unread: i === 0 || i === 2 }));
		expect(offered(made)[2]).toMatchObject({ kind: 'mark-read', entries: ['e1-1', 'e1-3'] });
	});

	it('names only the newest entry for Mark unread', async () => {
		const made = withEntries(await dinner(), () => ({ unread: false }));
		expect(offered(made)[2].entries).toEqual(['e1']);
	});

	it('offers nothing for a thread with no entries', () => {
		expect(offered({ entries: [] } as unknown as Thread)).toEqual([]);
	});
});

describe('accepts', () => {
	it('counts a press only when nothing is working and it is not a second click', () => {
		for (const clicks of [0, 1]) expect(accepts(false, clicks)).toBe(true);
		expect(accepts(false, 2)).toBe(false);
		for (const clicks of [0, 1, 2]) expect(accepts(true, clicks)).toBe(false);
	});
});

describe('threadFacts and states', () => {
	const mapped = (made: Thread, change: Partial<ThreadEntry>) => ({
		...made,
		entries: made.entries.map((e) => ({
			...e,
			unread: false,
			starred: false,
			archived: false,
			muted: false,
			...change
		}))
	});
	const texts = (made: Thread) => threadFacts(made).map((f) => (f.kind === 'text' ? f.text : ''));

	it('says each state alone', async () => {
		const made = await dinner();
		expect(texts(mapped(made, {}))).toEqual(['Mail', '4 in thread']);
		expect(texts(mapped(made, { unread: true }))).toEqual(['Mail', '4 in thread', 'Unread']);
		expect(texts(mapped(made, { starred: true }))).toEqual(['Mail', '4 in thread', 'Starred']);
		expect(texts(mapped(made, { muted: true }))).toEqual(['Mail', '4 in thread', 'Muted']);
		expect(texts(mapped(made, { archived: true }))).toEqual(['Mail', '4 in thread', 'Archived']);
	});

	it('says all four in order', async () => {
		const all = mapped(await dinner(), { unread: true, starred: true, muted: true, archived: true });
		expect(texts(all)).toEqual(['Mail', '4 in thread', 'Unread', 'Starred', 'Muted', 'Archived']);
	});

	it('says Starred and Unread for any entry but Muted and Archived only for every entry', async () => {
		const made = await dinner();
		const some = {
			...made,
			entries: made.entries.map((e, i) => ({
				...e,
				unread: i === 0,
				starred: i === 0,
				muted: i === 0,
				archived: i === 0
			}))
		};
		expect(texts(some)).toEqual(['Mail', '4 in thread', 'Unread', 'Starred']);
	});
});

describe('openStates', () => {
	const ids = ['e1-1', 'e1-2', 'e1-3', 'e1'];

	it('follows the usual rule for a thread first shown', async () => {
		const made = await dinner();
		expect(openStates(made, {})).toEqual(
			Object.fromEntries(laidOut(made).map((l) => [l.entry.id, l.open]))
		);
	});

	it('keeps what the reader did through a reload', async () => {
		const made = await dinner();
		const earlier = { 'e1-1': false, 'e1-2': true, 'e1-3': false, e1: false };
		expect(openStates(made, earlier)).toEqual(earlier);
	});

	it('starts a new entry by the rule and keeps the others', async () => {
		const made = await dinner();
		const fewer = { ...made, entries: made.entries.slice(0, 3) };
		const earlier = { 'e1-1': true, 'e1-2': false, 'e1-3': false };
		const states = openStates(made, earlier);
		expect(states).toEqual({ 'e1-1': true, 'e1-2': false, 'e1-3': false, e1: true });
		expect(Object.keys(openStates(fewer, earlier))).toEqual(ids.slice(0, 3));
	});

	it('drops an entry that is no longer in the thread', async () => {
		const made = await dinner();
		const fewer = { ...made, entries: made.entries.slice(1) };
		expect(Object.keys(openStates(fewer, { 'e1-1': true }))).toEqual(['e1-2', 'e1-3', 'e1']);
	});

	it('treats an inherited name as an entry id like any other', async () => {
		const made = await dinner();
		const odd = { ...made, entries: [{ ...made.entries[3], id: 'toString' }] };
		expect(openStates(odd, {})).toEqual({ toString: true });
		expect(openStates(odd, { toString: false })).toEqual({ toString: false });
	});
});

describe('buttonText', () => {
	it('shows the working words only on the pressed button', async () => {
		const [archive, star] = offered(await dinner());
		expect(buttonText(archive, 'archive')).toBe('Archiving…');
		expect(buttonText(star, 'archive')).toBe('Star');
		expect(buttonText(star, null)).toBe('Star');
	});
});

describe('unreadIn', () => {
	it('lists the unread entries', async () => {
		expect(unreadIn(await dinner())).toEqual(['e1']);
		const packing = await thread('t-packing');
		expect(packing && unreadIn(packing)).toEqual([]);
	});
});

describe('laidOut', () => {
	it('opens only the newest entry of t-dinner, with each first paragraph as its snippet', async () => {
		const found = await dinner();
		const laid = laidOut(found);
		expect(laid.map((l) => l.open)).toEqual([false, false, false, true]);
		expect(laid.map((l) => l.snippet)).toEqual(found.entries.map((e) => e.body[0]));
	});

	it('opens an unread entry as well as the newest', () => {
		const entry = (unread: boolean, body: string[]) => ({ unread, body }) as ThreadEntry;
		const made = {
			entries: [entry(true, ['a']), entry(false, ['b'])]
		} as Thread;
		expect(laidOut(made).map((l) => l.open)).toEqual([true, true]);
	});

	it('gives an empty snippet for an entry with an empty body', () => {
		const made = { entries: [{ unread: false, body: [] } as unknown as ThreadEntry] } as Thread;
		expect(laidOut(made)[0].snippet).toBe('');
	});

	it('gives an empty list for a thread with no entries', () => {
		expect(laidOut({ entries: [] } as unknown as Thread)).toEqual([]);
	});
});

async function dinner(): Promise<Thread> {
	const found = await thread('t-dinner');
	if (found === null) throw new Error('t-dinner is missing');
	return found;
}

describe('startsOpen', () => {
	const entry = (unread: boolean) => ({ unread }) as ThreadEntry;

	it('opens the newest entry and any that is unread', () => {
		expect(startsOpen(entry(false), false)).toBe(false);
		expect(startsOpen(entry(true), false)).toBe(true);
		expect(startsOpen(entry(false), true)).toBe(true);
		expect(startsOpen(entry(true), true)).toBe(true);
	});
});

describe('understanding', () => {
	it('lists flags, then cards', async () => {
		const newest = (await dinner()).entries[3];
		expect(understanding(newest)).toEqual([
			{ kind: 'flag', name: 'From a person', decidedBy: 'small-local' },
			{ kind: 'flag', name: 'Needs a reply', decidedBy: 'small-local' },
			{
				kind: 'card',
				text: 'Trip: Lisbon, 11 to 15 December',
				href: '/cards/trip',
				decidedBy: 'small-local'
			}
		]);
	});

	it('is empty for an entry with no flags and no cards', async () => {
		expect(understanding((await dinner()).entries[2])).toEqual([]);
	});
});

describe('entryFacts', () => {
	it('lists flags as they are named, then cards', async () => {
		const newest = (await dinner()).entries[3];
		expect(entryFacts(newest)).toEqual([
			{ kind: 'flag', name: 'from a person' },
			{ kind: 'flag', name: 'needs a reply' },
			{ kind: 'link', text: 'Trip: Lisbon, 11 to 15 December', href: '/cards/trip' }
		]);
	});

	it('is empty for an entry with no flags and no cards', async () => {
		expect(entryFacts((await dinner()).entries[2])).toEqual([]);
	});
});

describe('threadFacts', () => {
	it('gives the entry type and, for more than one entry, how many', async () => {
		expect(threadFacts(await dinner())).toEqual([
			{ kind: 'text', text: 'Mail' },
			{ kind: 'text', text: '4 in thread' },
			{ kind: 'text', text: 'Unread' }
		]);
		const single = await thread('t-bill');
		expect(single && threadFacts(single)).toEqual([{ kind: 'text', text: 'Mail' }]);
	});
});

describe('toMarkRead', () => {
	it('marks the unread entries of a thread that has just come onto the page', async () => {
		expect(toMarkRead(await dinner(), null)).toEqual(['e1']);
		expect(toMarkRead(await dinner(), 't-packing')).toEqual(['e1']);
	});

	it('marks nothing when the thread has nothing unread', async () => {
		const packing = await thread('t-packing');
		expect(packing && toMarkRead(packing, null)).toEqual([]);
	});

	it('leaves alone a thread the reader marked unread while staying on it', async () => {
		// The thread was read when it came onto the page, then its newest entry was marked unread.
		const packing = await thread('t-packing');
		if (!packing) throw new Error('no packing thread');
		const marked: Thread = {
			...packing,
			entries: packing.entries.map((e, i) => (i === packing.entries.length - 1 ? { ...e, unread: true } : e))
		};
		expect(toMarkRead(marked, 't-packing')).toEqual([]);
	});

	it('leaves alone a thread that was unread when it came, on a later load', async () => {
		expect(toMarkRead(await dinner(), 't-dinner')).toEqual([]);
	});
});
