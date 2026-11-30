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

/** What the main view says about a reply that waits on the reader. */
export function waiting(state: 'not-sent' | 'unsure'): {
	lead: string;
	before: string;
	after: string;
} {
	return {
		lead: state === 'unsure' ? 'A reply may or may not have been sent.' : 'A reply was not sent.',
		before: 'It is in ',
		after: ', waiting for you to decide.'
	};
}

/** What the send button says while a reply is on its way. */
export function sendingText(tries: number): string {
	return tries > 1 ? 'Sending again…' : 'Sending…';
}

/** What is said once a reply is sent. */
export function sent(): string {
	return 'Sent.';
}

/** What is said once the reader leaves a reply as it is. */
export function left(): string {
	return 'Left as it is.';
}

/** Which source a reply goes through, and from which account. */
export function sentThrough(offer: ReplyOffer): string {
	return `Sent through ${offer.through} from ${offer.from}.`;
}

/** What to say when sending a reply again did not work. */
export function againFailed(why: string): string {
	return `Sending it again did not work. ${why}`;
}

/** What to say when sending a reply again left it not known. */
export function stillUnknown(): string {
	return 'It is still not known whether it was sent.';
}

/** What to say when a reply may or may not have been sent. */
export function maybeSent(why: string, names: string[]): string {
	return `${why} If you send it again, ${list(names)} may get it twice.`;
}
