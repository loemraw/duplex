import { describe, expect, it } from 'vitest';
import { thread } from '#lib/data/index.ts';
import type { Thread, ThreadEntry } from '#lib/data/index.ts';
import {
	buttonText,
	entryFacts,
	laidOut,
	offered,
	startsOpen,
	threadFacts,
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
			{ kind: 'archive', name: 'Archive', doing: 'Archiving…', entries: all, leaves: true },
			{ kind: 'star', name: 'Star', doing: 'Starring…', entries: all, leaves: false },
			{
				kind: 'mark-unread',
				name: 'Mark unread',
				doing: 'Marking unread…',
				entries: ['e1'],
				leaves: true
			},
			{ kind: 'mute', name: 'Mute', doing: 'Muting…', entries: all, leaves: false }
		]);
	});

	it('offers to undo what is done', async () => {
		const made = await dinner();
		const archived = offered(withEntries(made, () => ({ archived: true })))[0];
		expect(archived).toMatchObject({ kind: 'unarchive', name: 'Unarchive', leaves: false });
		const starred = offered(withEntries(made, (_, i) => ({ starred: i === 1 })))[1];
		expect(starred).toMatchObject({ kind: 'unstar', name: 'Unstar', doing: 'Unstarring…' });
		const muted = offered(withEntries(made, () => ({ muted: true })))[3];
		expect(muted).toMatchObject({ kind: 'unmute', name: 'Unmute', doing: 'Unmuting…' });
		const mostlyMuted = offered(withEntries(made, (_, i) => ({ muted: i > 0 })))[3];
		expect(mostlyMuted).toMatchObject({ kind: 'mute', name: 'Mute' });
	});

	it('offers nothing for a thread with no entries', () => {
		expect(offered({ entries: [] } as unknown as Thread)).toEqual([]);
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
			{ kind: 'card', text: 'Trip: Lisbon, 11 to 15 December', href: '/cards/trip' }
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
			{ kind: 'text', text: '4 in thread' }
		]);
		const single = await thread('t-bill');
		expect(single && threadFacts(single)).toEqual([{ kind: 'text', text: 'Mail' }]);
	});
});
