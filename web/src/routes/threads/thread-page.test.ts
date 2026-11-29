import { describe, expect, it } from 'vitest';
import { load } from './[id]/+page.ts';

const run = (id: string) => load({ params: { id } } as Parameters<typeof load>[0]);

describe('the thread view load', () => {
	it('returns the thread', async () => {
		const data = (await run('t-dinner')) as { thread: { id: string } };
		expect(data.thread.id).toBe('t-dinner');
	});

	it('throws a 404 for a thread that does not exist', async () => {
		await expect(run('nope')).rejects.toMatchObject({ status: 404 });
	});

	it('throws a 404 for names every object inherits', async () => {
		await expect(run('toString')).rejects.toMatchObject({ status: 404 });
		await expect(run('__proto__')).rejects.toMatchObject({ status: 404 });
	});
});
