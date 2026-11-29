import { describe, expect, it } from 'vitest';
import { card } from '#lib/data/index.ts';
import type { Attribute, Patch, SharedCard } from '#lib/data/index.ts';
import { cardFacts, cardName, patchSays, provenance, settles, sharedSays } from './card.ts';

const now = '2026-11-28T10:00';

const attribute = (more: Partial<Attribute>): Attribute => ({
	id: 'a',
	name: 'A',
	value: 'v',
	decidedBy: 'small-local',
	decidedOn: null,
	replaced: null,
	from: [],
	lookedIn: null,
	...more
});

describe('cardName', () => {
	it('joins the type and the title', () => {
		expect(cardName({ id: 'trip', type: 'Trip', title: 'Lisbon, 11 to 15 December' })).toBe(
			'Trip: Lisbon, 11 to 15 December'
		);
	});
});

describe('cardFacts', () => {
	it('lists the type, the version, the entries and the history', async () => {
		const trip = (await card('trip'))!;
		expect(cardFacts(trip)).toEqual([
			{ kind: 'text', text: 'Trip' },
			{ kind: 'text', text: 'Version 2' },
			{ kind: 'text', text: '7 entries' },
			{ kind: 'link', text: 'History', href: '/cards/trip/history' }
		]);
	});

	it('writes one entry in the singular', async () => {
		const trip = (await card('trip'))!;
		expect(cardFacts({ ...trip, entries: trip.entries.slice(0, 1) })[2]).toEqual({
			kind: 'text',
			text: '1 entry'
		});
	});
});

describe('provenance', () => {
	it('says what the user decided and what a model had read', () => {
		const decided = attribute({
			decidedBy: 'you',
			decidedOn: '2026-11-20T18:05',
			replaced: { by: 'small-local', value: 'Lisboa' }
		});
		expect(provenance(decided, now)).toEqual([
			{ text: 'Decided by you on 20 November.' },
			{ text: ' small-local read Lisboa.' }
		]);
	});

	it('says what the user decided when nothing was replaced', () => {
		const decided = attribute({ decidedBy: 'you', decidedOn: '2025-11-20T18:05' });
		expect(provenance(decided, now)).toEqual([{ text: 'Decided by you on 20 November 2025.' }]);
	});

	it('says where it was looked for and not found', () => {
		const none = attribute({ value: null, lookedIn: 7 });
		expect(provenance(none, now)).toEqual([{ text: 'Looked for in 7 entries by small-local.' }]);
		expect(provenance({ ...none, lookedIn: 1 }, now)).toEqual([
			{ text: 'Looked for in 1 entry by small-local.' }
		]);
	});

	it('links the one entry it was read from, in its thread', () => {
		const one = attribute({ from: [{ id: 'e12', threadId: 't-booking', title: 'Your booking' }] });
		expect(provenance(one, now)).toEqual([
			{ text: 'From ' },
			{ text: 'Your booking', href: '/threads/t-booking' },
			{ text: '. Decided by small-local.' }
		]);
	});

	it('links an entry that stands alone to the entry', () => {
		const one = attribute({ from: [{ id: 'e11', threadId: null, title: 'Hotel Miradouro' }] });
		expect(provenance(one, now)[1]).toEqual({ text: 'Hotel Miradouro', href: '/entries/e11' });
	});

	it('counts several entries', () => {
		const two = attribute({
			from: [
				{ id: 'e11', threadId: null, title: 'A' },
				{ id: 'e13', threadId: null, title: 'B' }
			]
		});
		expect(provenance(two, now)).toEqual([{ text: 'From 2 entries. Decided by small-local.' }]);
	});

	it('says who decided a value read from no entry', () => {
		expect(provenance(attribute({}), now)).toEqual([{ text: 'Decided by small-local.' }]);
	});
});

describe('patchSays', () => {
	const change = (attribute: string) => ({
		attribute,
		name: attribute,
		now: null,
		wouldBe: 'x',
		from: []
	});
	const patch = (n: number): Patch => ({
		id: 'p',
		by: 'small-local',
		read: 7,
		changes: Array.from({ length: n }, (_, i) => change(`a${i}`))
	});

	it('speaks of two values as them', () => {
		expect(patchSays(patch(2))).toEqual({
			lead: "small-local read this card's 7 entries again.",
			rest: '2 values would change. Nothing changes until you apply them.'
		});
	});

	it('speaks of one value as it', () => {
		expect(patchSays(patch(1))).toEqual({
			lead: "small-local read this card's 7 entries again.",
			rest: '1 value would change. Nothing changes until you apply it.'
		});
		expect(patchSays({ ...patch(1), read: 1 }).lead).toBe(
			"small-local read this card's 1 entry again."
		);
	});
});

describe('settles', () => {
	it('offers apply and then discard', () => {
		expect(settles()).toEqual([
			{ kind: 'apply-patch', name: 'Apply', doing: 'Applying…', done: 'Applied.' },
			{ kind: 'discard-patch', name: 'Discard', doing: 'Discarding…', done: 'Discarded.' }
		]);
	});
});

describe('sharedSays', () => {
	const shared = (n: number): SharedCard => ({ id: 'x', type: 'Flight', title: 'T', shared: n });

	it('says how many entries are shared', () => {
		expect(sharedSays(shared(2))).toBe(', 2 entries');
		expect(sharedSays(shared(1))).toBe(', 1 entry');
	});
});
