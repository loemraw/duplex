import type { Attribute, Card, CardRef, Patch, SharedCard } from '#lib/data/index.ts';
import type { Fact } from '#lib/design/Facts.svelte';
import { count, dayMonth } from '#lib/words.ts';

/** A piece of a sentence: plain words, or words that are a link. */
export type Part = { text: string } | { text: string; href: string };

/** A card as a row or a sentence names it: its type, a colon and its title. */
export function cardName(card: CardRef): string {
	return `${card.type}: ${card.title}`;
}

/** The line of facts under a card's title. */
export function cardFacts(card: Card): Fact[] {
	return [
		{ kind: 'text', text: card.type },
		{ kind: 'text', text: `Version ${card.version}` },
		{ kind: 'text', text: count(card.entries.length, 'entry', 'entries') },
		{ kind: 'link', text: 'History', href: `/cards/${card.id}/history` }
	];
}

/** Where an attribute's value came from and who decided it. */
export function provenance(attribute: Attribute, now: string): Part[] {
	const { decidedBy, from } = attribute;
	if (attribute.decidedOn !== null) {
		const parts: Part[] = [{ text: `Decided by you on ${dayMonth(attribute.decidedOn, now)}.` }];
		if (attribute.replaced) {
			parts.push({ text: ` ${attribute.replaced.by} read ${attribute.replaced.value}.` });
		}
		return parts;
	}
	if (attribute.value === null) {
		const n = attribute.lookedIn ?? 0;
		return [{ text: `Looked for in ${count(n, 'entry', 'entries')} by ${decidedBy}.` }];
	}
	if (from.length === 1) {
		const [entry] = from;
		const href = entry.threadId ? `/threads/${entry.threadId}` : `/entries/${entry.id}`;
		return [{ text: 'From ' }, { text: entry.title, href }, { text: `. Decided by ${decidedBy}.` }];
	}
	if (from.length > 1) return [{ text: `From ${from.length} entries. Decided by ${decidedBy}.` }];
	return [{ text: `Decided by ${decidedBy}.` }];
}

/** What a waiting patch says about itself. */
export function patchSays(patch: Patch): { lead: string; rest: string } {
	const n = patch.changes.length;
	return {
		lead: `${patch.by} read this card's ${count(patch.read, 'entry', 'entries')} again.`,
		rest: `${count(n, 'value', 'values')} would change. Nothing changes until you apply ${n === 1 ? 'it' : 'them'}.`
	};
}

/** A way of settling a patch that the card view offers as a button. */
export interface Settle {
	kind: 'apply-patch' | 'discard-patch';
	name: string;
	doing: string;
	done: string;
}

/** The two ways of settling a patch, in order. */
export function settles(): Settle[] {
	return [
		{ kind: 'apply-patch', name: 'Apply', doing: 'Applying…', done: 'Applied.' },
		{ kind: 'discard-patch', name: 'Discard', doing: 'Discarding…', done: 'Discarded.' }
	];
}

/** What a shared card says after its name. */
export function sharedSays(card: SharedCard): string {
	return `, ${count(card.shared, 'entry', 'entries')}`;
}
