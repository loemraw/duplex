import type { EntryRow } from '#lib/data/index.ts';
import { cardName } from '#lib/card.ts';
import type { Fact } from '#lib/design/Facts.svelte';
import type { Row } from '#lib/design/Rows.svelte';
import { count, day, shortDate, time } from '#lib/words.ts';

/** Rows that arrived on the same day, under the name of that day. */
export interface DayGroup {
	day: string;
	rows: EntryRow[];
}

/** Splits rows, already in order, into runs that arrived on the same day. */
export function groupByDay(rows: EntryRow[], now: string): DayGroup[] {
	const groups: DayGroup[] = [];
	for (const row of rows) {
		const name = day(row.arrived, now);
		const last = groups.at(-1);
		if (last && last.day === name) last.rows.push(row);
		else groups.push({ day: name, rows: [row] });
	}
	return groups;
}

/** A row's line of facts, in the order the interface writes them. */
export function facts(row: EntryRow): Fact[] {
	const list: Fact[] = [{ kind: 'text', text: row.entryType }];
	if (row.inThread > 1) list.push({ kind: 'text', text: `${row.inThread} in thread` });
	if (row.attachments > 0) {
		list.push({ kind: 'text', text: count(row.attachments, 'attachment', 'attachments') });
	}
	for (const flag of row.flags) list.push({ kind: 'flag', name: flag.name });
	if (row.starred) list.push({ kind: 'text', text: 'Starred' });
	if (row.muted) list.push({ kind: 'text', text: 'Muted' });
	for (const card of row.cards) {
		list.push({ kind: 'link', text: cardName(card), href: `/cards/${card.id}` });
	}
	return list;
}

/** Where a row's title leads: its thread, or the entry itself when it stands alone. */
export function opens(row: EntryRow): string {
	return row.threadId ? `/threads/${row.threadId}` : `/entries/${row.id}`;
}

/**
 * The rows as the design language draws them. A row says the time it arrived, as rows under
 * the name of a day do. Given now, it says the date when that is not the day of now.
 */
export function asRows(rows: EntryRow[], now?: string): Row[] {
	return rows.map((row) => ({
		id: row.id,
		who: row.who,
		title: row.title,
		href: opens(row),
		snippet: row.snippet,
		when: {
			datetime: row.arrived,
			text: now === undefined ? time(row.arrived) : shortDate(row.arrived, now)
		},
		unread: row.unread,
		facts: facts(row)
	}));
}
