import type {
	Action,
	Attachment,
	Attribute,
	Card,
	CardRef,
	EntryLink,
	EntryRow,
	Flag,
	FlagRef,
	MainView,
	Organize,
	Outcome,
	Patch,
	PatchChange,
	PendingReply,
	ReplyOffer,
	SharedCard,
	Show,
	Status,
	Thread,
	ThreadEntry
} from './types.ts';

const NOW = '2026-11-28T10:00';

const flagRefs = {
	'from-a-person': { id: 'from-a-person', name: 'from a person' },
	'needs-a-reply': { id: 'needs-a-reply', name: 'needs a reply' },
	newsletter: { id: 'newsletter', name: 'newsletter' },
	promotion: { id: 'promotion', name: 'promotion' },
	'sign-in-code': { id: 'sign-in-code', name: 'sign-in code' }
} satisfies Record<string, FlagRef>;

const cards = {
	trip: { id: 'trip', type: 'Trip', title: 'Lisbon, 11 to 15 December' },
	'flight-412': { id: 'flight-412', type: 'Flight', title: 'AB 412 on 11 December' },
	'flight-415': { id: 'flight-415', type: 'Flight', title: 'AB 415 on 15 December' },
	bill: { id: 'bill', type: 'Bill', title: 'Fernhill Energy, due 4 December' },
	'purchase-books': { id: 'purchase-books', type: 'Purchase', title: 'Paperbark Books order 20931' },
	'purchase-hotel': {
		id: 'purchase-hotel',
		type: 'Purchase',
		title: 'Hotel Miradouro reservation 48213'
	},
	'purchase-flights': {
		id: 'purchase-flights',
		type: 'Purchase',
		title: 'Albatross Air booking QK7R2M'
	}
} satisfies Record<string, CardRef>;

type FlagId = keyof typeof flagRefs;
type CardId = keyof typeof cards;
type Notes = Partial<Pick<EntryRow, 'unread' | 'starred' | 'archived' | 'inThread' | 'attachments'>>;

function row(
	id: string,
	threadId: string | null,
	entryType: string,
	who: string,
	title: string,
	snippet: string,
	arrived: string,
	flagIds: FlagId[],
	cardIds: CardId[],
	notes: Notes = {}
): EntryRow {
	return {
		id,
		threadId,
		entryType,
		who,
		title,
		snippet,
		arrived,
		unread: false,
		starred: false,
		archived: false,
		muted: false,
		inThread: 1,
		attachments: 0,
		...notes,
		flags: flagIds.map((f) => flagRefs[f]),
		cards: cardIds.map((c) => cards[c])
	};
}

const rows: EntryRow[] = [
	row(
		'e1',
		't-dinner',
		'Mail',
		'Marta Oliveira',
		'Re: Dinner on the Saturday?',
		'I can book the table for eight if everyone is in by tonight. Tomás, are you still bringing your sister?',
		'2026-11-28T09:42',
		['from-a-person', 'needs-a-reply'],
		['trip'],
		{ unread: true, inThread: 4, attachments: 1 }
	),
	row(
		'e2',
		't-delay',
		'Mail',
		'Albatross Air',
		'Your flight AB 412 has a new departure time',
		'Your flight to Lisbon on 11 December now departs at 7:55am, fifteen minutes later than booked.',
		'2026-11-28T08:15',
		[],
		['flight-412', 'trip'],
		{ unread: true }
	),
	row(
		'e3',
		't-code',
		'Mail',
		'Tidewater Bank',
		'Your sign-in code is 481 902',
		'Use this code to finish signing in. It stops working after ten minutes.',
		'2026-11-28T07:58',
		['sign-in-code'],
		[],
		{ unread: true }
	),
	row(
		'e4',
		't-bill',
		'Mail',
		'Fernhill Energy',
		'Your November bill is ready',
		'The amount due is €84.20, to be paid by 4 December. Your bill is attached.',
		'2026-11-28T07:30',
		[],
		['bill'],
		{ attachments: 1 }
	),
	row(
		'e5',
		't-hike',
		'Mail',
		'Tomás Ribeiro',
		'Photos from the hike',
		'Finally sorted through them. The ones from the ridge came out better than I expected.',
		'2026-11-27T18:20',
		['from-a-person'],
		[],
		{ starred: true, attachments: 12 }
	),
	row(
		'e6',
		't-order',
		'Mail',
		'Paperbark Books',
		'Your order 20931 has shipped',
		'Two items are on their way and should reach you by Wednesday.',
		'2026-11-27T14:05',
		[],
		['purchase-books']
	),
	row(
		'e7',
		't-slow',
		'Mail',
		'The Slow Post',
		'Issue 88: the case for boring software',
		'This week: why the best tools are the ones you forget you are using.',
		'2026-11-27T11:00',
		['newsletter'],
		[],
		{ unread: true }
	),
	row(
		'e8',
		't-sale',
		'Mail',
		'Paperbark Books',
		'Winter sale: 30% off this weekend',
		'Three days only, on everything in the shop.',
		'2026-11-27T09:10',
		['promotion'],
		[]
	),
	row(
		'e9',
		't-packing',
		'Mail',
		'Inês Carvalho',
		'Re: Lisbon, who is bringing what',
		'I have the adapter and the guidebook. Someone else needs to remember the umbrella this time.',
		'2026-11-26T20:44',
		['from-a-person'],
		['trip'],
		{ inThread: 3 }
	),
	row(
		'e10',
		't-hotel',
		'Mail',
		'Hotel Miradouro',
		'Reservation 48213 is confirmed',
		'We look forward to welcoming you on 11 December for four nights.',
		'2026-11-26T16:31',
		[],
		['trip', 'purchase-hotel']
	),
	row(
		'e11',
		null,
		'Transaction',
		'Tidewater Bank',
		'Hotel Miradouro',
		'€620.00 paid with the card ending 4471.',
		'2026-11-26T16:30',
		[],
		['trip', 'purchase-hotel']
	),
	row(
		'e12',
		't-booking',
		'Mail',
		'Albatross Air',
		'Your booking is confirmed: Lisbon, 11 December',
		'Thank you for flying with us. Your booking reference is QK7R2M.',
		'2026-11-26T16:02',
		[],
		['flight-412', 'flight-415', 'trip', 'purchase-flights'],
		{ attachments: 1 }
	),
	row(
		'e13',
		null,
		'Transaction',
		'Tidewater Bank',
		'Albatross Air',
		'€412.60 paid with the card ending 4471.',
		'2026-11-26T16:01',
		[],
		['trip', 'purchase-flights']
	),
	row(
		'e14',
		't-catalogue',
		'Mail',
		'Paperbark Books',
		'The autumn catalogue is here',
		'Forty new titles, and a few old favourites back in print.',
		'2026-11-25T10:15',
		['promotion'],
		[],
		{ archived: true }
	)
];

/** The one flag that marks something waiting on the user. */
const waitingFlag = 'needs-a-reply';

function flags(current: EntryRow[]): Flag[] {
	return Object.values(flagRefs).map((f) => ({
		...f,
		waiting:
			f.id === waitingFlag
				? current.filter((r) => !r.archived && r.flags.some((x) => x.id === f.id)).length
				: null
	}));
}

/** The rows as they stand now: a row shows the newest entry of its thread, and its states. */
function currentRows(): EntryRow[] {
	return rows.map((r) => {
		if (r.threadId === null) return { ...r, ...stateOf(r.id) };
		const list = entriesOf(r.threadId);
		const newest = list[list.length - 1];
		const own = list.map((e) => stateOf(e.id));
		return {
			...r,
			id: newest.id,
			who: newest.who,
			snippet: newest.body[0] ?? '',
			arrived: newest.arrived,
			attachments: newest.attachments.length,
			flags: newest.flags.map(({ id, name }) => ({ id, name })),
			cards: newest.cards.map(({ id, type, title }) => ({ id, type, title })),
			inThread: list.length,
			unread: own.some((s) => s.unread),
			starred: own.some((s) => s.starred),
			archived: own.every((s) => s.archived),
			muted: own.every((s) => s.muted)
		};
	});
}

export async function mainView(show: Show): Promise<MainView> {
	const { flag } = show;
	const current = currentRows();
	const shown = current
		.filter((r) => r.archived === (show.archived === true))
		.filter((r) => flag === undefined || r.flags.some((f) => f.id === flag))
		.sort((a, b) => (a.arrived < b.arrived ? 1 : a.arrived > b.arrived ? -1 : 0));
	return { now: clock(), flags: flags(current), rows: shown };
}

const DECIDER = 'small-local';

function entry(
	id: string,
	who: string,
	arrived: string,
	to: string[],
	body: string[],
	more: {
		quoted?: string[];
		attachments?: Attachment[];
		unread?: boolean;
		flags?: FlagId[];
		cards?: CardId[];
	} = {}
): ThreadEntry {
	return {
		id,
		who,
		arrived,
		to,
		body,
		quoted: more.quoted ?? [],
		attachments: more.attachments ?? [],
		unread: more.unread ?? false,
		starred: false,
		archived: false,
		muted: false,
		flags: (more.flags ?? []).map((f) => ({ ...flagRefs[f], decidedBy: DECIDER })),
		cards: (more.cards ?? []).map((c) => ({ ...cards[c], decidedBy: DECIDER }))
	};
}

const dinnerFirst = [
	'Has anyone thought about dinner on the Saturday? There is a place in Alfama I have wanted to try for years, and it takes bookings for groups.',
	'It fills up, so I would rather book this week than hope for the best.'
];
const dinnerCount = ['Count me in too. Eight o\'clock works for me.'];

/** A thread as the invented data defines it, before replies and what is not decided. */
type BaseThread = Omit<Thread, 'reply' | 'pending'>;

const writtenThreads: Record<string, BaseThread> = {
	't-dinner': {
		id: 't-dinner',
		now: NOW,
		title: 'Dinner on the Saturday?',
		entryType: 'Mail',
		entries: [
			entry(
				'e1-1',
				'Marta Oliveira',
				'2026-11-24T19:12',
				['Tomás Ribeiro', 'Inês Carvalho', 'you'],
				dinnerFirst,
				{ flags: ['from-a-person'] }
			),
			entry(
				'e1-2',
				'Tomás Ribeiro',
				'2026-11-25T08:03',
				['Marta Oliveira', 'Inês Carvalho', 'you'],
				['I am in. My sister might join us for the weekend. I will know by Friday.'],
				{ quoted: [dinnerFirst[0]], flags: ['from-a-person'] }
			),
			entry(
				'e1-3',
				'You',
				'2026-11-25T12:40',
				['Marta Oliveira', 'Tomás Ribeiro', 'Inês Carvalho'],
				dinnerCount
			),
			entry(
				'e1',
				'Marta Oliveira',
				'2026-11-28T09:42',
				['Tomás Ribeiro', 'Inês Carvalho', 'you'],
				[
					'I can book the table for eight if everyone is in by tonight. Tomás, are you still bringing your sister?',
					'The menu is attached, so we can tell them about allergies in advance.'
				],
				{
					quoted: dinnerCount,
					attachments: [{ id: 'a-menu', name: 'dinner-menu.pdf', kind: 'PDF', size: '240 KB' }],
					unread: true,
					flags: ['from-a-person', 'needs-a-reply'],
					cards: ['trip']
				}
			)
		]
	},
	't-packing': {
		id: 't-packing',
		now: NOW,
		title: 'Lisbon, who is bringing what',
		entryType: 'Mail',
		entries: [
			entry(
				'e9-1',
				'You',
				'2026-11-25T19:02',
				['Marta Oliveira', 'Tomás Ribeiro', 'Inês Carvalho'],
				['Shall we split who brings what for Lisbon? I can take the travel kettle.']
			),
			entry(
				'e9-2',
				'Marta Oliveira',
				'2026-11-26T08:30',
				['Tomás Ribeiro', 'Inês Carvalho', 'you'],
				['Good idea. I will bring the first aid kit and a spare phone charger.'],
				{ flags: ['from-a-person'] }
			),
			entry(
				'e9',
				'Inês Carvalho',
				'2026-11-26T20:44',
				['Marta Oliveira', 'Tomás Ribeiro', 'you'],
				[
					'I have the adapter and the guidebook. Someone else needs to remember the umbrella this time.'
				],
				{ flags: ['from-a-person'], cards: ['trip'] }
			)
		]
	}
};

const attachmentsOf: Record<string, Attachment[]> = {
	e4: [{ id: 'a-bill', name: 'bill-november.pdf', kind: 'PDF', size: '96 KB' }],
	e12: [{ id: 'a-booking', name: 'booking-QK7R2M.pdf', kind: 'PDF', size: '118 KB' }],
	e5: Array.from({ length: 12 }, (_, i) => {
		const n = String(i + 1).padStart(2, '0');
		return { id: `a-ridge-${n}`, name: `ridge-${n}.jpg`, kind: 'JPEG', size: '2.4 MB' };
	})
};

/** A thread of one entry, built from the row that stands for it. */
function fromRow(r: EntryRow & { threadId: string }): BaseThread {
	return {
		id: r.threadId,
		now: NOW,
		title: r.title,
		entryType: r.entryType,
		entries: [
			{
				id: r.id,
				who: r.who,
				arrived: r.arrived,
				to: ['you'],
				body: [r.snippet],
				quoted: [],
				attachments: attachmentsOf[r.id] ?? [],
				unread: r.unread,
				starred: r.starred,
				archived: r.archived,
				muted: false,
				flags: r.flags.map((f) => ({ ...f, decidedBy: DECIDER })),
				cards: r.cards.map((c) => ({ ...c, decidedBy: DECIDER }))
			}
		]
	};
}

/** Every thread as the invented data defines it, by id. Looked up with get, never by key. */
const baseThreads = new Map<string, BaseThread>(Object.entries(writtenThreads));
for (const r of rows) {
	if (r.threadId !== null && !baseThreads.has(r.threadId)) {
		baseThreads.set(r.threadId, fromRow({ ...r, threadId: r.threadId }));
	}
}

function threadOf(id: string): BaseThread {
	const found = baseThreads.get(id);
	if (!found) throw new Error(`No thread ${id}`);
	return found;
}

/** The entries added by replies, by thread id. */
const added = new Map<string, ThreadEntry[]>();

/** The reply the reader sent that is not settled, by thread id. */
const pending = new Map<string, PendingReply>();

/** How many replies have been sent. The clock of the invented data moves on a minute for each. */
let sentCount = 0;

/** The clock of the invented data: 10:00, and a minute later for each reply sent. */
function clock(): string {
	const total = 10 * 60 + sentCount;
	const pad = (n: number) => String(n).padStart(2, '0');
	return `2026-11-28T${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Every entry of a thread as it stands now, oldest first. */
function entriesOf(id: string): ThreadEntry[] {
	return [...threadOf(id).entries, ...(added.get(id) ?? [])];
}

/** What replying to the newest of these entries would be. */
function offerFor(list: ThreadEntry[]): ReplyOffer | null {
	const newest = list[list.length - 1];
	if (!newest) return null;
	const others = newest.to.filter((name) => name !== 'you');
	const everyone = newest.who === 'You' ? newest.to : [newest.who, ...others];
	const one = newest.who !== 'You' && everyone.length > 1 ? newest.who : null;
	return { entry: newest.id, one, everyone, through: 'Example Mail', from: 'sam@example.org' };
}

/** An attribute as it is kept: the entries it was read from are named by id. */
type StoredAttribute = Omit<Attribute, 'from' | 'lookedIn'> & {
	from: string[];
	/** Whether it was looked for in every entry the card holds and not found. */
	notFound: boolean;
};

/** A patch as it is kept. */
type StoredPatch = Omit<Patch, 'read' | 'changes'> & {
	changes: (Omit<PatchChange, 'from'> & { from: string[] })[];
};

interface StoredCard {
	version: number;
	patch: StoredPatch | null;
	attributes: StoredAttribute[];
}

/** One attribute a model read from entries. */
function readFrom(id: string, name: string, value: string, from: string[]): StoredAttribute {
	return { id, name, value, decidedBy: DECIDER, decidedOn: null, replaced: null, from, notFound: false };
}

/** One attribute a model looked for and did not find. */
function missing(id: string, name: string): StoredAttribute {
	return { id, name, value: null, decidedBy: DECIDER, decidedOn: null, replaced: null, from: [], notFound: true };
}

/** Every card as the invented data defines it, by id. Looked up with get, never by key. */
function initialCards(): Map<string, StoredCard> {
	return new Map<string, StoredCard>([
		[
			'trip',
			{
				version: 2,
				patch: {
					id: 'p-trip-1',
					by: DECIDER,
					changes: [
						{ attribute: 'travellers', name: 'Travellers', now: '3', wouldBe: '4', from: ['e1'] },
						{ attribute: 'check-in', name: 'Check-in time', now: null, wouldBe: '3:00pm', from: ['e10'] }
					]
				},
				attributes: [
					{
						id: 'destination',
						name: 'Destination',
						value: 'Lisbon',
						decidedBy: 'you',
						decidedOn: '2026-11-20T18:05',
						replaced: { by: DECIDER, value: 'Lisboa' },
						from: [],
						notFound: false
					},
					readFrom('starts', 'Starts', 'Friday 11 December 2026', ['e12']),
					readFrom('ends', 'Ends', 'Tuesday 15 December 2026', ['e10']),
					readFrom('travellers', 'Travellers', '3', ['e9']),
					readFrom('total-cost', 'Total cost', '€1,032.60', ['e11', 'e13']),
					missing('check-in', 'Check-in time')
				]
			}
		],
		[
			'flight-412',
			{
				version: 1,
				patch: null,
				attributes: [
					readFrom('number', 'Flight number', 'AB 412', ['e12']),
					readFrom('departs', 'Departs', 'Friday 11 December 2026, 7:55am', ['e2'])
				]
			}
		],
		[
			'flight-415',
			{
				version: 1,
				patch: null,
				attributes: [readFrom('number', 'Flight number', 'AB 415', ['e12']), missing('departs', 'Departs')]
			}
		],
		[
			'bill',
			{
				version: 1,
				patch: null,
				attributes: [
					readFrom('amount', 'Amount', '€84.20', ['e4']),
					readFrom('due', 'Due', 'Friday 4 December 2026', ['e4'])
				]
			}
		],
		[
			'purchase-books',
			{
				version: 1,
				patch: {
					id: 'p-books-slow',
					by: DECIDER,
					changes: [
						{ attribute: 'total', name: 'Total', now: null, wouldBe: '€38.50', from: ['e6'] }
					]
				},
				attributes: [readFrom('order', 'Order', '20931', ['e6']), missing('total', 'Total')]
			}
		],
		[
			'purchase-hotel',
			{
				version: 1,
				patch: null,
				attributes: [readFrom('order', 'Order', '48213', ['e10']), readFrom('total', 'Total', '€620.00', ['e11'])]
			}
		],
		[
			'purchase-flights',
			{
				version: 1,
				patch: null,
				attributes: [readFrom('order', 'Order', 'QK7R2M', ['e12']), readFrom('total', 'Total', '€412.60', ['e13'])]
			}
		]
	]);
}

/** The cards as they stand now, by id. */
let cardStates = initialCards();

/** The four states duplex keeps for an entry. */
interface State {
	unread: boolean;
	starred: boolean;
	archived: boolean;
	muted: boolean;
}

/** The changeable place the states live in, by entry id. */
const states = new Map<string, State>();
/** The ids of the actions already applied. */
const applied = new Set<string>();

function stateOf(id: string): State {
	const found = states.get(id);
	if (!found) throw new Error(`No entry ${id}`);
	return found;
}

/** Puts every state back as the invented data defines it, and forgets the applied ids. */
export function reset(): void {
	states.clear();
	applied.clear();
	added.clear();
	pending.clear();
	sentCount = 0;
	cardStates = initialCards();
	for (const t of baseThreads.values()) {
		for (const e of t.entries) {
			states.set(e.id, {
				unread: e.unread,
				starred: e.starred,
				archived: e.archived,
				muted: e.muted
			});
		}
	}
	for (const r of rows) {
		if (r.threadId === null) {
			states.set(r.id, {
				unread: r.unread,
				starred: r.starred,
				archived: r.archived,
				muted: r.muted
			});
		}
	}
}
reset();

export async function thread(id: string): Promise<Thread | null> {
	const found = baseThreads.get(id);
	if (!found) return null;
	const list = entriesOf(id);
	const open = pending.get(id);
	return {
		...found,
		now: clock(),
		entries: list.map((e) => ({ ...e, ...stateOf(e.id) })),
		reply: offerFor(list),
		pending: open ? { ...open } : null
	};
}

const changes: Record<Organize, Partial<State>> = {
	archive: { archived: true },
	unarchive: { archived: false },
	star: { starred: true },
	unstar: { starred: false },
	mute: { muted: true },
	unmute: { muted: false },
	'mark-read': { unread: false },
	'mark-unread': { unread: true }
};

const notKnown = 'Example Mail stopped answering while it was being sent.';
const refused = 'Example Mail refused the message.';

/** How a try at sending ended. */
type Attempt = { kind: 'sent' } | { kind: 'failed' | 'unknown'; why: string };

// Long enough for a reader, or a test on a slow machine, to leave the thread and come back.
const pause = () => new Promise((resolve) => setTimeout(resolve, 1500));

/*
 * These six sentences exist so that the rarer outcomes of sending can be seen in the
 * interface and tested: a refusal, not knowing once, not knowing twice, not knowing and then
 * a refusal, a slow send and a slow refusal. Real words never meet them by accident. `tries`
 * is how many times the reply has already been tried.
 */
async function attempt(words: string, tries: number): Promise<Attempt> {
	switch (words.trim()) {
		// Not sent, every time.
		case 'Fail to send this.':
			return { kind: 'failed', why: refused };
		// Not sent, every time, after a pause.
		case 'Fail to send this slowly.':
			await pause();
			return { kind: 'failed', why: refused };
		// Not known on the first try, sent on the next.
		case 'Lose track of this.':
			return tries === 0 ? { kind: 'unknown', why: notKnown } : { kind: 'sent' };
		// Not known on the first two tries, sent on the third.
		case 'Lose track of this twice.':
			return tries < 2 ? { kind: 'unknown', why: notKnown } : { kind: 'sent' };
		// Not known on the first try, then not sent every time after.
		case 'Lose track of this, then fail.':
			return tries === 0 ? { kind: 'unknown', why: notKnown } : { kind: 'failed', why: refused };
		// Sent, after a pause.
		case 'Send this slowly.':
			await pause();
			return { kind: 'sent' };
		default:
			return { kind: 'sent' };
	}
}

/** The thread an entry belongs to, if any. */
function threadHolding(entry: string): string | undefined {
	return [...baseThreads.keys()].find((id) => entriesOf(id).some((e) => e.id === entry));
}

/** Who a reply to this entry with this choice goes to. */
function namesFor(threadId: string, entry: string, to: 'one' | 'everyone'): string[] {
	const list = entriesOf(threadId);
	const offer = offerFor(list.slice(0, list.findIndex((e) => e.id === entry) + 1));
	if (!offer) return [];
	return to === 'one' && offer.one !== null ? [offer.one] : offer.everyone;
}

/** Adds the entry a sent reply becomes, in the states its thread has at that moment. */
function addReply(
	threadId: string,
	actionId: string,
	entry: string,
	to: 'one' | 'everyone',
	words: string
): void {
	const list = entriesOf(threadId);
	sentCount++;
	const made: ThreadEntry = {
		id: `r-${actionId.slice(0, 8)}`,
		who: 'You',
		arrived: clock(),
		to: namesFor(threadId, entry, to),
		body: words
			.split(/\n\s*\n/)
			.map((p) => p.trim())
			.filter((p) => p !== ''),
		quoted: list.find((e) => e.id === entry)?.body ?? [],
		attachments: [],
		unread: false,
		starred: false,
		archived: list.every((e) => stateOf(e.id).archived),
		muted: list.every((e) => stateOf(e.id).muted),
		flags: [],
		cards: []
	};
	added.set(threadId, [...list.slice(threadOf(threadId).entries.length), made]);
	states.set(made.id, {
		unread: false,
		starred: false,
		archived: made.archived,
		muted: made.muted
	});
	applied.add(actionId);
}

const being = 'A reply in this thread is being sent.';
const waitingToBeDecided = 'A reply in this thread is waiting to be decided.';
const nothingWaits = 'No reply in this thread is waiting to be decided.';

async function reply(action: Extract<Action, { kind: 'reply' }>): Promise<Outcome> {
	const threadId = threadHolding(action.entry);
	if (threadId === undefined) return { kind: 'failed', why: 'There is no such entry.' };
	const earlier = pending.get(threadId);
	if (earlier?.state === 'sending') return { kind: 'failed', why: being };
	if (earlier?.state === 'unsure') return { kind: 'failed', why: waitingToBeDecided };
	if (action.words.trim() === '') return { kind: 'failed', why: 'There is nothing to send.' };
	// On its way from this moment, so that anything that looks meanwhile sees it.
	const sending: PendingReply = {
		state: 'sending',
		entry: action.entry,
		to: action.to,
		words: action.words,
		names: namesFor(threadId, action.entry, action.to),
		why: null,
		again: null,
		tries: 1
	};
	pending.set(threadId, sending);
	const result = await attempt(action.words, 0);
	if (result.kind === 'sent') {
		pending.delete(threadId);
		addReply(threadId, action.id, action.entry, action.to, action.words);
		return { kind: 'done' };
	}
	pending.set(threadId, {
		...sending,
		state: result.kind === 'failed' ? 'not-sent' : 'unsure',
		why: result.why
	});
	return result;
}

async function decide(
	action: Extract<Action, { kind: 'send-again' | 'leave' }>
): Promise<Outcome> {
	if (!baseThreads.has(action.thread)) return { kind: 'failed', why: 'There is no such thread.' };
	const open = pending.get(action.thread);
	if (action.kind === 'leave') {
		if (!open) return { kind: 'failed', why: nothingWaits };
		if (open.state === 'sending') return { kind: 'failed', why: being };
		pending.delete(action.thread);
		applied.add(action.id);
		return { kind: 'done' };
	}
	if (open?.state !== 'unsure') return { kind: 'failed', why: nothingWaits };
	const earlierWhy = open.why;
	pending.set(action.thread, { ...open, state: 'sending', why: null, again: null, tries: open.tries + 1 });
	const result = await attempt(open.words, open.tries);
	if (result.kind === 'sent') {
		pending.delete(action.thread);
		addReply(action.thread, action.id, open.entry, open.to, open.words);
		return { kind: 'done' };
	}
	pending.set(action.thread, {
		...open,
		state: 'unsure',
		why: result.kind === 'failed' ? earlierWhy : result.why,
		again: { kind: result.kind, why: result.why },
		tries: open.tries + 1
	});
	return result;
}

/** The title the main view shows for each thread, by thread id. */
const rowTitles = new Map(rows.filter((r) => r.threadId !== null).map((r) => [r.threadId, r.title]));

/** Every entry as a row built from the entry itself, with every card it is on. */
function heldRows(): EntryRow[] {
	const made: EntryRow[] = [];
	for (const id of baseThreads.keys()) {
		const found = threadOf(id);
		const list = entriesOf(id);
		for (const e of list) {
			made.push({
				id: e.id,
				threadId: id,
				entryType: found.entryType,
				who: e.who,
				title: rowTitles.get(id) ?? found.title,
				snippet: e.body[0] ?? '',
				arrived: e.arrived,
				...stateOf(e.id),
				inThread: list.length,
				attachments: e.attachments.length,
				flags: e.flags.map(({ id, name }) => ({ id, name })),
				cards: e.cards.map(({ id, type, title }) => ({ id, type, title }))
			});
		}
	}
	for (const r of rows) {
		if (r.threadId === null) made.push({ ...r, ...stateOf(r.id) });
	}
	// Times written this way sort as text.
	return made.sort((a, b) => (a.arrived < b.arrived ? 1 : a.arrived > b.arrived ? -1 : 0));
}

export async function card(id: string): Promise<Card | null> {
	const kept = cardStates.get(id);
	if (!kept) return null;
	const everything = heldRows();
	const held = everything
		.filter((r) => r.cards.some((c) => c.id === id))
		.map((r) => ({ ...r, cards: r.cards.filter((c) => c.id !== id) }));
	const link = (entry: string): EntryLink => {
		const found = everything.find((r) => r.id === entry);
		if (!found) throw new Error(`No entry ${entry}`);
		return { id: found.id, threadId: found.threadId, title: found.title };
	};
	const waiting = waitingPatch(kept);
	const shared: SharedCard[] = [];
	for (const other of cardStates.keys()) {
		if (other === id) continue;
		const n = everything.filter((r) => r.cards.some((c) => c.id === id) && r.cards.some((c) => c.id === other)).length;
		if (n > 0) shared.push({ ...cardOf(other), shared: n });
	}
	return {
		now: clock(),
		...cardOf(id),
		version: kept.version,
		patch: waiting
			? {
					id: waiting.id,
					by: waiting.by,
					read: held.length,
					changes: waiting.changes.map((c) => ({ ...c, from: c.from.map(link) }))
				}
			: null,
		attributes: kept.attributes.map(({ notFound, from, ...a }) => ({
			...a,
			from: from.map(link),
			lookedIn: notFound ? held.length : null
		})),
		entries: held,
		shared
	};
}

/** The type and title of a card, which the names of its entries do not change. */
function cardOf(id: string): CardRef {
	const found = Object.hasOwn(cards, id) ? cards[id as CardId] : undefined;
	if (!found) throw new Error(`No card ${id}`);
	return { ...found };
}

/**
 * The patch waiting on a card, without any change to an attribute the user decided. Null when
 * none is waiting, or when nothing is left of it.
 */
function waitingPatch(kept: StoredCard): StoredPatch | null {
	if (!kept.patch) return null;
	const changes = kept.patch.changes.filter(
		(c) => kept.attributes.find((a) => a.id === c.attribute)?.decidedBy !== 'you'
	);
	return changes.length > 0 ? { ...kept.patch, changes } : null;
}

/**
 * Makes a patch the one waiting on a card, as a model would. For the invented data and its
 * tests only: no view proposes anything. `reset()` undoes it.
 */
export function propose(cardId: string, patch: Patch): void {
	const kept = cardStates.get(cardId);
	if (!kept) throw new Error(`No card ${cardId}`);
	kept.patch = {
		id: patch.id,
		by: patch.by,
		changes: patch.changes.map((c) => ({ ...c, from: c.from.map((e) => e.id) }))
	};
}

async function settle(action: Extract<Action, { kind: 'apply-patch' | 'discard-patch' }>): Promise<Outcome> {
	// A patch whose id ends in -slow takes as long as a slow reply, so that a press can be
	// seen working and a second press can meet the first. It is looked at after the wait.
	if (action.patch.endsWith('-slow')) await pause();
	const kept = cardStates.get(action.card);
	if (!kept) return { kind: 'failed', why: 'There is no such card.' };
	const waiting = waitingPatch(kept);
	if (!waiting || waiting.id !== action.patch) {
		return { kind: 'failed', why: 'That patch is no longer waiting.' };
	}
	if (action.kind === 'apply-patch') {
		for (const change of waiting.changes) {
			const target = kept.attributes.find((a) => a.id === change.attribute);
			if (!target) continue;
			Object.assign(target, {
				value: change.wouldBe,
				decidedBy: waiting.by,
				decidedOn: null,
				replaced: null,
				from: [...change.from],
				notFound: false
			});
		}
	}
	kept.patch = null;
	applied.add(action.id);
	return { kind: 'done' };
}

export async function act(action: Action): Promise<Outcome> {
	if (applied.has(action.id)) return { kind: 'done' };
	if (action.kind === 'reply') return reply(action);
	if (action.kind === 'send-again' || action.kind === 'leave') return decide(action);
	if ('patch' in action) return settle(action);
	if (!action.entries.every((id) => states.has(id))) {
		return { kind: 'failed', why: 'There is no such entry.' };
	}
	const change = changes[action.kind];
	for (const id of action.entries) Object.assign(stateOf(id), change);
	applied.add(action.id);
	return { kind: 'done' };
}

export async function status(): Promise<Status> {
	const arrivals = currentRows().map((r) => r.arrived);
	return {
		now: clock(),
		// Times written this way sort as text.
		newestArrived: arrivals.sort().at(-1) ?? NOW,
		unreachableModels: [{ name: 'small-local', waiting: 3 }],
		undecided: [...pending]
			.filter(([, reply]) => reply.state !== 'sending')
			.map(([threadId, reply]) => ({
				threadId,
				title: threadOf(threadId).title,
				state: reply.state as 'not-sent' | 'unsure'
			}))
	};
}
