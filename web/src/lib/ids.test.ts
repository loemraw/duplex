import { describe, expect, it } from 'vitest';
import { newId } from './ids.ts';

describe('newId', () => {
	it('is 32 lower-case hexadecimal characters', () => {
		expect(newId()).toMatch(/^[0-9a-f]{32}$/);
	});

	it('does not repeat', () => {
		const made = new Set(Array.from({ length: 1000 }, () => newId()));
		expect(made.size).toBe(1000);
	});
});
