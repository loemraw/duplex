import { describe, expect, it } from 'vitest';
import type { EntryRow } from './data/index.ts';
import { asRows, facts, groupByDay, opens } from './rows.ts';

describe('facts', () => {
	it('lists everything in order', () => {
		const full: EntryRow = {
			...row('x', '2026-11-28T09:00'),
			threadId: 't-x',
			inThread: 4,
			attachments: 12,
			starred: true,
			flags: [
				{ id: 'a', name: 'from a person' },
				{ id: 'b', name: 'needs a reply' }
			],
			cards: [
				{ id: 'trip', type: 'Trip', title: 'Lisbon, 11 to 15 December' },
				{ id: 'bill', type: 'Bill', title: 'Fernhill Energy, due 4 December' }
			]
		};
		expect(facts(full)).toEqual([
			{ kind: 'text', text: 'Mail' },
			{ kind: 'text', text: '4 in thread' },
			{ kind: 'text', text: '12 attachments' },
			{ kind: 'flag', name: 'from a person' },
			{ kind: 'flag', name: 'needs a reply' },
			{ kind: 'text', text: 'Starred' },
			{ kind: 'link', text: 'Trip: Lisbon, 11 to 15 December', href: '/cards/trip' },
			{ kind: 'link', text: 'Bill: Fernhill Energy, due 4 December', href: '/cards/bill' }
		]);
	});

	it('writes one attachment in the singular', () => {
		expect(facts({ ...row('x', '2026-11-28T09:00'), attachments: 1 })).toEqual([
			{ kind: 'text', text: 'Mail' },
			{ kind: 'text', text: '1 attachment' }
		]);
	});

	it('lists only the entry type when nothing else applies', () => {
		expect(facts(row('x', '2026-11-28T09:00'))).toEqual([{ kind: 'text', text: 'Mail' }]);
	});
});

describe('facts and muting', () => {
	it('puts Muted after Starred and before the cards', () => {
		const made: EntryRow = {
			...row('x', '2026-11-28T09:00'),
			starred: true,
			muted: true,
			cards: [{ id: 'trip', type: 'Trip', title: 'Lisbon' }]
		};
		expect(facts(made).map((f) => (f.kind === 'flag' ? f.name : f.text))).toEqual([
			'Mail',
			'Starred',
			'Muted',
			'Trip: Lisbon'
		]);
	});

	it('leaves Muted out when not muted', () => {
		expect(facts(row('x', '2026-11-28T09:00'))).toEqual([{ kind: 'text', text: 'Mail' }]);
	});
});

describe('opens', () => {
	it('leads to the thread, or to the entry that stands alone', () => {
		expect(opens({ ...row('e1', '2026-11-28T09:00'), threadId: 't-dinner' })).toBe('/threads/t-dinner');
		expect(opens(row('e11', '2026-11-28T09:00'))).toBe('/entries/e11');
	});
});

describe('asRows', () => {
	it('gives no rows for no rows', () => {
		expect(asRows([])).toEqual([]);
	});

	it('draws a row from an unread entry in a thread with a flag', () => {
		const entry: EntryRow = {
			...row('e1', '2026-11-28T09:42'),
			threadId: 't-dinner',
			who: 'Marta Oliveira',
			title: 'Re: Dinner on the Saturday?',
			snippet: 'I can book the table.',
			unread: true,
			inThread: 4,
			flags: [{ id: 'a', name: 'needs a reply' }]
		};
		expect(asRows([entry])).toEqual([
			{
				id: 'e1',
				who: 'Marta Oliveira',
				title: 'Re: Dinner on the Saturday?',
				href: '/threads/t-dinner',
				snippet: 'I can book the table.',
				when: { datetime: '2026-11-28T09:42', text: '9:42am' },
				unread: true,
				facts: [
					{ kind: 'text', text: 'Mail' },
					{ kind: 'text', text: '4 in thread' },
					{ kind: 'flag', name: 'needs a reply' }
				]
			}
		]);
	});

	it('keeps the order of the rows', () => {
		const rows = [row('c', '2026-11-28T09:00'), row('a', '2026-11-28T08:00'), row('b', '2026-11-27T08:00')];
		expect(asRows(rows).map((r) => r.id)).toEqual(['c', 'a', 'b']);
	});

	it('says the time without now, and the date of another day with it', () => {
		const rows = [
			row('a', '2026-11-28T09:42'),
			row('b', '2026-11-26T16:31'),
			row('c', '2025-11-26T16:31')
		];
		expect(asRows(rows).map((r) => r.when.text)).toEqual(['9:42am', '4:31pm', '4:31pm']);
		expect(asRows(rows, '2026-11-28T10:00').map((r) => r.when.text)).toEqual([
			'9:42am',
			'26 Nov',
			'26 Nov 2025'
		]);
		expect(asRows(rows, '2026-11-28T10:00').map((r) => r.when.datetime)).toEqual([
			'2026-11-28T09:42',
			'2026-11-26T16:31',
			'2025-11-26T16:31'
		]);
	});
});

const now = '2026-11-28T10:00';

function row(id: string, arrived: string): EntryRow {
	return {
		id,
		threadId: null,
		entryType: 'Mail',
		who: 'Someone',
		title: 'A title',
		snippet: 'A snippet',
		arrived,
		unread: false,
		starred: false,
		archived: false,
		muted: false,
		inThread: 1,
		attachments: 0,
		flags: [],
		cards: []
	};
}

describe('groupByDay', () => {
	it('gives no groups for no rows', () => {
		expect(groupByDay([], now)).toEqual([]);
	});

	it('splits rows from three days into three groups, in order', () => {
		const rows = [
			row('a', '2026-11-28T09:00'),
			row('b', '2026-11-28T08:00'),
			row('c', '2026-11-27T18:00'),
			row('d', '2026-11-26T16:00'),
			row('e', '2026-11-26T15:00'),
			row('f', '2026-11-26T14:00')
		];
		const groups = groupByDay(rows, now);
		expect(groups.map((g) => g.day)).toEqual(['Today', 'Yesterday', 'Thursday 26 November']);
		expect(groups.map((g) => g.rows.length)).toEqual([2, 1, 3]);
		expect(groups[2].rows.map((r) => r.id)).toEqual(['d', 'e', 'f']);
	});

	it('puts rows from one day in one group', () => {
		const groups = groupByDay([row('a', '2026-11-28T09:00'), row('b', '2026-11-28T08:00')], now);
		expect(groups).toHaveLength(1);
		expect(groups[0].day).toBe('Today');
		expect(groups[0].rows).toHaveLength(2);
	});
});
