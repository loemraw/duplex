import { describe, expect, it } from 'vitest';
import type { EntryRow } from './data/index.ts';
import { groupByDay } from './rows.ts';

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
