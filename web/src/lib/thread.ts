import type { Organize, Thread, ThreadEntry } from '#lib/data/index.ts';
import type { Fact } from '#lib/design/Facts.svelte';
import { capitalised } from '#lib/words.ts';

/** Whether an entry starts open: the newest one does, and so does any that is unread. */
export function startsOpen(entry: ThreadEntry, newest: boolean): boolean {
	return newest || entry.unread;
}

/** A way of organizing a thread that its view offers as a button. */
export interface Offered {
	/** Which of the four places in the row it holds. The place stays when the button changes. */
	place: 'archive' | 'star' | 'read' | 'mute';
	kind: Organize;
	/** What the button says. */
	name: string;
	/** What it says while it is working. */
	doing: string;
	/** What is said once it is done. */
	done: string;
	/** The entries it applies to. */
	entries: string[];
}

/** The ways of organizing a thread that its view offers, in order. */
export function offered(thread: Thread): Offered[] {
	const entries = thread.entries;
	if (entries.length === 0) return [];
	const all = entries.map((e) => e.id);
	const unread = unreadIn(thread);
	return [
		entries.every((e) => e.archived)
			? { place: 'archive', kind: 'unarchive', name: 'Unarchive', doing: 'Unarchiving…', done: 'Unarchived.', entries: all }
			: { place: 'archive', kind: 'archive', name: 'Archive', doing: 'Archiving…', done: 'Archived.', entries: all },
		entries.some((e) => e.starred)
			? { place: 'star', kind: 'unstar', name: 'Unstar', doing: 'Unstarring…', done: 'Unstarred.', entries: all }
			: { place: 'star', kind: 'star', name: 'Star', doing: 'Starring…', done: 'Starred.', entries: all },
		unread.length > 0
			? { place: 'read', kind: 'mark-read', name: 'Mark read', doing: 'Marking read…', done: 'Marked read.', entries: unread }
			: {
					place: 'read',
					kind: 'mark-unread',
					name: 'Mark unread',
					doing: 'Marking unread…',
					done: 'Marked unread.',
					entries: all.slice(-1)
				},
		entries.every((e) => e.muted)
			? { place: 'mute', kind: 'unmute', name: 'Unmute', doing: 'Unmuting…', done: 'Unmuted.', entries: all }
			: { place: 'mute', kind: 'mute', name: 'Mute', doing: 'Muting…', done: 'Muted.', entries: all }
	];
}

/** What a button says: its own name, or its working words while it is the one pressed. */
export function buttonText(button: Offered, pressed: Organize | null): string {
	return button.kind === pressed ? button.doing : button.name;
}

/** Whether a press counts: nothing is working, and it is not the second click of a double click. */
export function accepts(working: boolean, clicks: number): boolean {
	return !working && clicks <= 1;
}

/** The entries of a thread that are unread. */
export function unreadIn(thread: Thread): string[] {
	return thread.entries.filter((e) => e.unread).map((e) => e.id);
}

/**
 * The entries to mark read now that a thread is on the page. `shown` is the thread the page
 * was showing before, or null when it showed none. Only a thread that has just come onto the
 * page is marked, so one the reader marks unread while they stay on it is left alone.
 */
export function toMarkRead(thread: Thread, shown: string | null): string[] {
	return shown === thread.id ? [] : unreadIn(thread);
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

/**
 * Which entries are open. An entry already known keeps the state it has; a new one starts
 * open or folded by the usual rule.
 */
export function openStates(
	thread: Thread,
	earlier: Record<string, boolean>
): Record<string, boolean> {
	const states: Record<string, boolean> = {};
	for (const { entry, open } of laidOut(thread)) {
		Object.defineProperty(states, entry.id, {
			value: Object.hasOwn(earlier, entry.id) ? earlier[entry.id] : open,
			enumerable: true,
			writable: true,
			configurable: true
		});
	}
	return states;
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

/** A thread's line of facts under its title: its entry type, how many entries, and its states. */
export function threadFacts(thread: Thread): Fact[] {
	const entries = thread.entries;
	const list: Fact[] = [{ kind: 'text', text: thread.entryType }];
	if (entries.length > 1) list.push({ kind: 'text', text: `${entries.length} in thread` });
	if (entries.some((e) => e.unread)) list.push({ kind: 'text', text: 'Unread' });
	if (entries.some((e) => e.starred)) list.push({ kind: 'text', text: 'Starred' });
	if (entries.length > 0 && entries.every((e) => e.muted)) list.push({ kind: 'text', text: 'Muted' });
	if (entries.length > 0 && entries.every((e) => e.archived)) {
		list.push({ kind: 'text', text: 'Archived' });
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
