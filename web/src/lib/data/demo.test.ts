import { describe, expect, it } from 'vitest';
import { mainView, status } from './demo.ts';

const ids = (view: Awaited<ReturnType<typeof mainView>>) => view.rows.map((r) => r.id);

describe('mainView', () => {
	it('shows the entries that are not archived, newest first', async () => {
		const view = await mainView({});
		expect(view.rows).toHaveLength(13);
		expect(view.rows.every((r) => !r.archived)).toBe(true);
		expect(view.rows[0].id).toBe('e1');
		expect(view.rows.at(-1)?.id).toBe('e13');
		const arrived = view.rows.map((r) => r.arrived);
		expect(arrived).toEqual([...arrived].sort().reverse());
	});

	it('shows only entries that carry the flag', async () => {
		expect(ids(await mainView({ flag: 'promotion' }))).toEqual(['e8']);
	});

	it('shows archived entries in place of the others', async () => {
		expect(ids(await mainView({ archived: true }))).toEqual(['e14']);
	});

	it('combines archived with a flag', async () => {
		expect((await mainView({ archived: true, flag: 'newsletter' })).rows).toEqual([]);
	});

	it('shows nothing for a flag that does not exist', async () => {
		expect((await mainView({ flag: 'no-such-flag' })).rows).toEqual([]);
	});

	it('counts only what waits on the user, whatever is asked', async () => {
		for (const show of [{}, { flag: 'promotion' }, { archived: true }, { flag: 'no-such-flag' }]) {
			const { flags } = await mainView(show);
			expect(flags).toHaveLength(5);
			for (const flag of flags) {
				expect(flag.waiting).toBe(flag.id === 'needs-a-reply' ? 1 : null);
			}
		}
	});
});

describe('status', () => {
	it('answers what is behind', async () => {
		expect(await status()).toEqual({
			now: '2026-11-28T10:00',
			newestArrived: '2026-11-28T09:42',
			unreachableModels: [{ name: 'small-local', waiting: 3 }]
		});
	});
});
