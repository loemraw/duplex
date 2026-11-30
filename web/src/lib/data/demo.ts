import type { CardRef, EntryRow, Flag, FlagRef, MainView, Show, Status } from './types.ts';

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
		{ unread: true, inThread: 4 }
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
		{ inThread: 7 }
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

function flags(): Flag[] {
	return Object.values(flagRefs).map((f) => ({
		...f,
		waiting:
			f.id === waitingFlag
				? rows.filter((r) => !r.archived && r.flags.some((x) => x.id === f.id)).length
				: null
	}));
}

export async function mainView(show: Show): Promise<MainView> {
	const { flag } = show;
	const shown = rows
		.filter((r) => r.archived === (show.archived === true))
		.filter((r) => flag === undefined || r.flags.some((f) => f.id === flag))
		.sort((a, b) => (a.arrived < b.arrived ? 1 : a.arrived > b.arrived ? -1 : 0));
	return { now: NOW, flags: flags(), rows: shown };
}

export async function status(): Promise<Status> {
	return {
		now: NOW,
		newestArrived: '2026-11-28T09:42',
		unreachableModels: [{ name: 'small-local', waiting: 3 }]
	};
}
