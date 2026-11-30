import { describe, expect, it } from 'vitest';
import { repeated } from './presses.ts';

describe('repeated', () => {
	it('is false for a keyboard press and a single click', () => {
		expect(repeated(0)).toBe(false);
		expect(repeated(1)).toBe(false);
	});

	it('is true for the second click and any after', () => {
		expect(repeated(2)).toBe(true);
		expect(repeated(3)).toBe(true);
	});
});
