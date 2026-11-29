import { describe, expect, it } from 'vitest';
import { load } from './[id]/+page.ts';

const run = (id: string) => load({ params: { id } } as Parameters<typeof load>[0]);

describe('the card view load', () => {
	it('returns the card', async () => {
		const data = (await run('trip')) as { card: { id: string } };
		expect(data.card.id).toBe('trip');
	});

	it('throws a 404 for a card that does not exist', async () => {
		await expect(run('nope')).rejects.toMatchObject({ status: 404 });
	});

	it('throws a 404 for names every object inherits', async () => {
		await expect(run('toString')).rejects.toMatchObject({ status: 404 });
		await expect(run('__proto__')).rejects.toMatchObject({ status: 404 });
	});
});
