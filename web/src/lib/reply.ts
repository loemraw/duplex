import type { ReplyOffer } from '#lib/data/index.ts';
import { list } from '#lib/words.ts';

/** One choice of who a reply goes to. */
export interface ReplyTo {
	value: 'one' | 'everyone';
	name: string;
}

/** The choices of who a reply goes to. Empty when there is no choice to make. */
export function replyChoices(offer: ReplyOffer): ReplyTo[] {
	if (offer.one === null) return [];
	return [
		{ value: 'one', name: `${offer.one} only` },
		{ value: 'everyone', name: `Everyone: ${list(offer.everyone)}` }
	];
}

/** Who a reply goes to, when there is no choice to make: "To A, B and C". */
export function replyGoesTo(offer: ReplyOffer): string {
	return `To ${list(offer.everyone)}`;
}

/** What is wrong with the words, or null when they can be sent. */
export function wordsProblem(words: string): string | null {
	return words.trim() === '' ? 'Write a message before sending.' : null;
}

/** The names a reply sent with this choice goes to. */
export function recipients(offer: ReplyOffer, to: 'one' | 'everyone'): string[] {
	return to === 'one' && offer.one !== null ? [offer.one] : offer.everyone;
}

/** What a send button says: its own name, or its working words while it is the one pressed. */
export function sendText(which: 'send' | 'again', sending: 'send' | 'again' | null): string {
	if (which === 'send') return sending === 'send' ? 'Sending…' : 'Send';
	return sending === 'again' ? 'Sending again…' : 'Send again';
}

/** What to say when a reply may or may not have been sent. */
export function maybeSent(why: string, names: string[]): string {
	return `${why} If you send it again, ${list(names)} may get it twice.`;
}
