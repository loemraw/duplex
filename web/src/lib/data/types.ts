/** A flag as an entry carries it. */
export interface FlagRef {
	id: string;
	/** The flag's name as the interface writes it, such as "needs a reply". */
	name: string;
}

/** A flag, as a choice of what the main view shows. */
export interface Flag extends FlagRef {
	/**
	 * How many entries that are not archived carry the flag, when the flag marks something
	 * waiting on the user. Null for every other flag.
	 */
	waiting: number | null;
}

/** A card as a row names it: its type and its title. */
export interface CardRef {
	id: string;
	/** The card type's name as the interface writes it, such as "Trip". */
	type: string;
	title: string;
}

/** One row of the main view: the newest entry of a thread, or an entry that stands alone. */
export interface EntryRow {
	id: string;
	/** The thread the entry belongs to. Null for an entry that stands alone. */
	threadId: string | null;
	/** The entry type's name as the interface writes it, such as "Mail". */
	entryType: string;
	who: string;
	title: string;
	snippet: string;
	/** When the entry arrived, as local time without a zone: 2026-11-28T09:42. */
	arrived: string;
	unread: boolean;
	starred: boolean;
	archived: boolean;
	muted: boolean;
	/** How many entries the thread holds. 1 for an entry that stands alone. */
	inThread: number;
	attachments: number;
	flags: FlagRef[];
	cards: CardRef[];
}

/** Which entries the main view is asked to show. */
export interface Show {
	/** Only entries that carry this flag. */
	flag?: string;
	/** Archived entries in place of the ones that are not. */
	archived?: boolean;
}

export interface MainView {
	/** The moment the view was put together, as local time without a zone. */
	now: string;
	flags: Flag[];
	/** Newest first. */
	rows: EntryRow[];
}

/** A flag set on an entry, with who decided it. */
export interface EntryFlag extends FlagRef {
	/** The name of the model that decided it, or "you". */
	decidedBy: string;
}

/** A card an entry is on, with who decided it. */
export interface EntryCard extends CardRef {
	/** The name of the model that decided it, or "you". */
	decidedBy: string;
}

export interface Attachment {
	id: string;
	name: string;
	/** The kind of file as the interface writes it, such as "PDF". */
	kind: string;
	/** The size as the interface writes it, such as "240 KB". */
	size: string;
}

/** One entry of a thread, as its view shows it. */
export interface ThreadEntry {
	id: string;
	who: string;
	/** When the entry arrived, as local time without a zone. */
	arrived: string;
	/** Who else it went to, as the interface names them, such as "Inês Carvalho" or "you". */
	to: string[];
	/** The entry's own words, one paragraph each. */
	body: string[];
	/** Words it quotes from an earlier entry, one paragraph each. Empty when it quotes none. */
	quoted: string[];
	attachments: Attachment[];
	unread: boolean;
	starred: boolean;
	archived: boolean;
	muted: boolean;
	flags: EntryFlag[];
	cards: EntryCard[];
}

export interface Thread {
	id: string;
	/** The moment the view was put together, as local time without a zone. */
	now: string;
	title: string;
	/** The entry type's name as the interface writes it, such as "Mail". */
	entryType: string;
	/** Oldest first. */
	entries: ThreadEntry[];
	/** What replying in the thread would be. Null when the thread cannot be replied to. */
	reply: ReplyOffer | null;
	/** The reply the reader sent that is not settled. Null when there is none. */
	pending: PendingReply | null;
}

/** A reply the reader sent that is not settled: on its way, not sent, or not known. */
export interface PendingReply {
	state: 'sending' | 'not-sent' | 'unsure';
	/** The entry it answers. */
	entry: string;
	to: 'one' | 'everyone';
	words: string;
	/** Who it is going to, as the interface names them. */
	names: string[];
	/** Why it was not sent, or why its outcome is not known. Null while it is on its way. */
	why: string | null;
	/**
	 * What happened when the reader last sent an unsure reply again, when that did not settle
	 * it: it was not sent, or its outcome is again not known. Null otherwise.
	 */
	again: { kind: 'failed' | 'unknown'; why: string } | null;
	/** How many times it has been tried. */
	tries: number;
}

/** What replying in a thread would be. */
export interface ReplyOffer {
	/** The entry a reply answers: the newest in the thread. */
	entry: string;
	/**
	 * The sender of that entry, when a reply can go to them alone. Null when the entry is the
	 * user's own, or when it went to no one else.
	 */
	one: string | null;
	/** Everyone a reply to all goes to, as the interface names them. */
	everyone: string[];
	/** The source it goes through, as the interface names it. */
	through: string;
	/** The account it is sent from. */
	from: string;
}

/** A way of organizing entries. Read, archived, starred and muted are states duplex keeps. */
export type Organize =
	| 'archive'
	| 'unarchive'
	| 'star'
	| 'unstar'
	| 'mute'
	| 'unmute'
	| 'mark-read'
	| 'mark-unread';

/**
 * Something the user asks duplex to do. It carries its own id, so that it is applied once
 * however often it is delivered.
 */
export type Action =
	| {
			id: string;
			kind: Organize;
			/** The entries it applies to. */
			entries: string[];
	  }
	| {
			id: string;
			kind: 'reply';
			/** The entry it answers. */
			entry: string;
			/** Whether it goes to the sender alone or to everyone. */
			to: 'one' | 'everyone';
			words: string;
	  }
	| { id: string; kind: 'send-again'; thread: string }
	| { id: string; kind: 'leave'; thread: string };

/** How an action ended. */
export type Outcome =
	| { kind: 'done' }
	| { kind: 'failed'; why: string }
	/** The action may or may not have reached the source. */
	| { kind: 'unknown'; why: string };

/** What is not working or is behind. */
export interface Status {
	/** The moment the status was read, as local time without a zone. */
	now: string;
	/** When the newest entry arrived. */
	newestArrived: string;
	/** Each model that cannot be reached, with how many entries wait on it. */
	unreachableModels: { name: string; waiting: number }[];
	/** The threads whose reply waits on the reader: not sent, or not known. */
	undecided: { threadId: string; title: string; state: 'not-sent' | 'unsure' }[];
}
