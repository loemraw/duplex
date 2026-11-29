import { describe, expect, it } from 'vitest';
import { places } from './places.ts';

const current = (path: string) => places(path).filter((p) => p.current).map((p) => p.name);

describe('places', () => {
	it('lists the four main links in order', () => {
		expect(places('/').map((p) => [p.name, p.href])).toEqual([
			['Entries', '/'],
			['Cards', '/cards'],
			['Contacts', '/contacts'],
			['Ahead', '/ahead']
		]);
	});

	it('marks Entries only for the exact path /', () => {
		expect(current('/')).toEqual(['Entries']);
	});

	it('marks a place for its address and what lies under it', () => {
		expect(current('/cards')).toEqual(['Cards']);
		expect(current('/cards/42')).toEqual(['Cards']);
	});

	it('marks nothing for a similar or unrelated path', () => {
		expect(current('/cardsharp')).toEqual([]);
		expect(current('/threads/t-dinner')).toEqual([]);
	});
});
