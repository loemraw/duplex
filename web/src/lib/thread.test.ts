import { describe, expect, it } from 'vitest';
import { thread } from '#lib/data/index.ts';
import type { Thread, ThreadEntry } from '#lib/data/index.ts';
import { entryFacts, laidOut, startsOpen, threadFacts, understanding } from './thread.ts';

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
			{ kind: 'text', text: '4 in thread' }
		]);
		const single = await thread('t-bill');
		expect(single && threadFacts(single)).toEqual([{ kind: 'text', text: 'Mail' }]);
	});
});
