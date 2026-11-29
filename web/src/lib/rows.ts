import type { EntryRow } from '#lib/data/index.ts';
import { day } from '#lib/words.ts';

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
