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

/** What is not working or is behind. */
export interface Status {
	/** The moment the status was read, as local time without a zone. */
	now: string;
	/** When the newest entry arrived. */
	newestArrived: string;
	/** Each model that cannot be reached, with how many entries wait on it. */
	unreachableModels: { name: string; waiting: number }[];
}
