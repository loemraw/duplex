import { describe, expect, it } from 'vitest';
import type { ReplyOffer } from '#lib/data/index.ts';
import {
	againFailed,
	left,
	maybeSent,
	sent,
	sentThrough,
	stillUnknown,
	recipients,
	replyChoices,
	replyGoesTo,
	sendText,
	sendingText,
	waiting,
	wordsProblem
} from './reply.ts';

const offer = (one: string | null, everyone: string[]): ReplyOffer => ({
	entry: 'e1',
	one,
	everyone,
	through: 'Example Mail',
	from: 'sam@example.org'
});

const three = offer('Marta Oliveira', ['Marta Oliveira', 'Tomás Ribeiro', 'Inês Carvalho']);
const two = offer('Marta Oliveira', ['Marta Oliveira', 'Tomás Ribeiro']);
const single = offer(null, ['Fernhill Energy']);
const none = offer(null, []);

describe('replyChoices', () => {
	it('offers two choices when a reply can go to the sender alone', () => {
		expect(replyChoices(three)).toEqual([
			{ value: 'one', name: 'Marta Oliveira only' },
			{ value: 'everyone', name: 'Everyone: Marta Oliveira, Tomás Ribeiro and Inês Carvalho' }
		]);
		expect(replyChoices(two)[1].name).toBe('Everyone: Marta Oliveira and Tomás Ribeiro');
	});

	it('offers none when there is no choice to make', () => {
		expect(replyChoices(single)).toEqual([]);
		expect(replyChoices(none)).toEqual([]);
	});
});

describe('replyGoesTo', () => {
	it('lists everyone', () => {
		expect(replyGoesTo(three)).toBe('To Marta Oliveira, Tomás Ribeiro and Inês Carvalho');
		expect(replyGoesTo(two)).toBe('To Marta Oliveira and Tomás Ribeiro');
		expect(replyGoesTo(single)).toBe('To Fernhill Energy');
		expect(replyGoesTo(none)).toBe('To ');
	});
});

describe('wordsProblem', () => {
	it('finds blank words', () => {
		expect(wordsProblem('')).toBe('Write a message before sending.');
		expect(wordsProblem(' \n\t ')).toBe('Write a message before sending.');
	});

	it('accepts words', () => {
		expect(wordsProblem('Hello')).toBeNull();
		expect(wordsProblem('  Hello  ')).toBeNull();
	});
});

describe('recipients', () => {
	it('follows the choice', () => {
		expect(recipients(three, 'one')).toEqual(['Marta Oliveira']);
		expect(recipients(three, 'everyone')).toEqual(three.everyone);
	});

	it('falls back to everyone when there is no one to choose', () => {
		expect(recipients(single, 'one')).toEqual(['Fernhill Energy']);
	});
});

describe('sendText', () => {
	it('shows the working words only on the button that was pressed', () => {
		expect(sendText('send', null)).toBe('Send');
		expect(sendText('send', 'send')).toBe('Sending…');
		expect(sendText('again', 'send')).toBe('Send again');
		expect(sendText('again', 'again')).toBe('Sending again…');
	});
});

describe('waiting', () => {
	it('words what the main view says for each state', () => {
		expect(waiting('unsure')).toEqual({
			lead: 'A reply may or may not have been sent.',
			before: 'It is in ',
			after: ', waiting for you to decide.'
		});
		expect(waiting('not-sent').lead).toBe('A reply was not sent.');
	});
});

describe('sendingText', () => {
	it('says again once it has been tried before', () => {
		expect(sendingText(1)).toBe('Sending…');
		expect(sendingText(2)).toBe('Sending again…');
		expect(sendingText(5)).toBe('Sending again…');
	});
});

describe('what is said', () => {
	it('says each outcome in words', () => {
		expect(sent()).toBe('Sent.');
		expect(left()).toBe('Left as it is.');
		expect(sentThrough(three)).toBe('Sent through Example Mail from sam@example.org.');
		expect(againFailed('It broke.')).toBe('Sending it again did not work. It broke.');
		expect(stillUnknown()).toBe('It is still not known whether it was sent.');
	});
});

describe('maybeSent', () => {
	it('says who may get it twice', () => {
		expect(maybeSent('It stopped.', ['A', 'B', 'C'])).toBe(
			'It stopped. If you send it again, A, B and C may get it twice.'
		);
		expect(maybeSent('It stopped.', ['A'])).toBe(
			'It stopped. If you send it again, A may get it twice.'
		);
	});
});
