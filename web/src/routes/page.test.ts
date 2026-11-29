import { describe, expect, it } from 'vitest';
import type { EntryRow } from '#lib/data/index.ts';
import { load } from './+page.ts';

async function loaded(address: string) {
	const result = await load({ url: new URL('http://duplex.test' + address) } as Parameters<typeof load>[0]);
	return result as Exclude<typeof result, void>;
}

describe('the main view load', () => {
	it('shows everything for /', async () => {
		const data = await loaded('/');
		expect(data.view.rows).toHaveLength(13);
		expect(data.flag).toBeNull();
		expect(data.archived).toBe(false);
	});

	it('shows one flag', async () => {
		const data = await loaded('/?flag=promotion');
		expect(data.view.rows.map((r: EntryRow) => r.id)).toEqual(['e8']);
		expect(data.flag).toBe('promotion');
	});

	it('lets archived win over a flag', async () => {
		const data = await loaded('/?show=archived&flag=promotion');
		expect(data.view.rows.map((r: EntryRow) => r.id)).toEqual(['e14']);
		expect(data.flag).toBeNull();
		expect(data.archived).toBe(true);
	});

	it('shows everything for a flag that does not exist', async () => {
		const data = await loaded('/?flag=nope');
		expect(data.view.rows).toHaveLength(13);
		expect(data.flag).toBeNull();
	});
});
