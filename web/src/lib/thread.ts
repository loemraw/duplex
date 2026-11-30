import type { Thread, ThreadEntry } from '#lib/data/index.ts';
import type { Fact } from '#lib/design/Facts.svelte';
import { capitalised } from '#lib/words.ts';

/** Whether an entry starts open: the newest one does, and so does any that is unread. */
export function startsOpen(entry: ThreadEntry, newest: boolean): boolean {
	return newest || entry.unread;
}

/** An entry as the thread view lays it out. */
export interface Laid {
	entry: ThreadEntry;
	/** Whether it starts open. */
	open: boolean;
	/** The words its folded line shows: its first paragraph, or nothing when it has no words. */
	snippet: string;
}

/** A thread's entries as its view lays them out, oldest first. */
export function laidOut(thread: Thread): Laid[] {
	return thread.entries.map((entry, i) => ({
		entry,
		open: startsOpen(entry, i === thread.entries.length - 1),
		snippet: entry.body[0] ?? ''
	}));
}

/** One line of an entry's understanding: a flag that is set, or a card it is on. */
export type Understood =
	| { kind: 'flag'; name: string; decidedBy: string }
	| { kind: 'card'; text: string; href: string; decidedBy: string };

/** What duplex concluded about an entry, flags first and then cards. */
export function understanding(entry: ThreadEntry): Understood[] {
	return [
		...entry.flags.map((f): Understood => ({
			kind: 'flag',
			name: capitalised(f.name),
			decidedBy: f.decidedBy
		})),
		...entry.cards.map((c): Understood => ({
			kind: 'card',
			text: `${c.type}: ${c.title}`,
			href: `/cards/${c.id}`,
			decidedBy: c.decidedBy
		}))
	];
}

/** A thread's line of facts under its title: its entry type, and how many entries it holds. */
export function threadFacts(thread: Thread): Fact[] {
	const list: Fact[] = [{ kind: 'text', text: thread.entryType }];
	if (thread.entries.length > 1) {
		list.push({ kind: 'text', text: `${thread.entries.length} in thread` });
	}
	return list;
}

/** The entry's line of facts under its recipients: its flags, then its cards. */
export function entryFacts(entry: ThreadEntry): Fact[] {
	return [
		...entry.flags.map((f): Fact => ({ kind: 'flag', name: f.name })),
		...entry.cards.map(
			(c): Fact => ({ kind: 'link', text: `${c.type}: ${c.title}`, href: `/cards/${c.id}` })
		)
	];
}
