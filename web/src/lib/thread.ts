import type { Organize, Thread, ThreadEntry } from '#lib/data/index.ts';
import type { Fact } from '#lib/rows.ts';
import { capitalised } from '#lib/words.ts';

/** Whether an entry starts open: the newest one does, and so does any that is unread. */
export function startsOpen(entry: ThreadEntry, newest: boolean): boolean {
	return newest || entry.unread;
}

/** A way of organizing a thread that its view offers as a button. */
export interface Offered {
	kind: Organize;
	/** What the button says. */
	name: string;
	/** What it says while it is working. */
	doing: string;
	/** The entries it applies to. */
	entries: string[];
	/** Whether the view goes back to the main view once it is done. */
	leaves: boolean;
}

/** The ways of organizing a thread that its view offers, in order. */
export function offered(thread: Thread): Offered[] {
	const all = thread.entries.map((e) => e.id);
	const newest = all.slice(-1);
	if (all.length === 0) return [];
	const archived = thread.entries.every((e) => e.archived);
	const starred = thread.entries.some((e) => e.starred);
	const muted = thread.entries.every((e) => e.muted);
	return [
		archived
			? { kind: 'unarchive', name: 'Unarchive', doing: 'Unarchiving…', entries: all, leaves: false }
			: { kind: 'archive', name: 'Archive', doing: 'Archiving…', entries: all, leaves: true },
		starred
			? { kind: 'unstar', name: 'Unstar', doing: 'Unstarring…', entries: all, leaves: false }
			: { kind: 'star', name: 'Star', doing: 'Starring…', entries: all, leaves: false },
		{
			kind: 'mark-unread',
			name: 'Mark unread',
			doing: 'Marking unread…',
			entries: newest,
			leaves: true
		},
		muted
			? { kind: 'unmute', name: 'Unmute', doing: 'Unmuting…', entries: all, leaves: false }
			: { kind: 'mute', name: 'Mute', doing: 'Muting…', entries: all, leaves: false }
	];
}

/** What a button says: its own name, or its working words while it is the one pressed. */
export function buttonText(button: Offered, pressed: Organize | null): string {
	return button.kind === pressed ? button.doing : button.name;
}

/** The entries of a thread that are unread. */
export function unreadIn(thread: Thread): string[] {
	return thread.entries.filter((e) => e.unread).map((e) => e.id);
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
			(c): Fact => ({ kind: 'card', text: `${c.type}: ${c.title}`, href: `/cards/${c.id}` })
		)
	];
}
