import { describe, expect, it } from 'vitest';
import { mainView, type Flag } from '#lib/data/index.ts';
import { asked, choices } from './choices.ts';

const params = (query: string) => new URLSearchParams(query);

describe('asked', () => {
	it('asks for everything with no parameters', () => {
		expect(asked(params(''))).toEqual({ flag: null, archived: false });
	});

	it('reads a flag', () => {
		expect(asked(params('flag=promotion'))).toEqual({ flag: 'promotion', archived: false });
	});

	it('reads archived', () => {
		expect(asked(params('show=archived'))).toEqual({ flag: null, archived: true });
	});

	it('lets archived win over a flag, in either order', () => {
		expect(asked(params('show=archived&flag=promotion'))).toEqual({ flag: null, archived: true });
		expect(asked(params('flag=promotion&show=archived'))).toEqual({ flag: null, archived: true });
	});

	it('cares about case', () => {
		expect(asked(params('show=Archived'))).toEqual({ flag: null, archived: false });
	});

	it('reads an empty flag as none', () => {
		expect(asked(params('flag='))).toEqual({ flag: null, archived: false });
	});
});

describe('choices', () => {
	const flagsOf = async () => (await mainView({})).flags;
	const currentName = (list: { name: string; current: boolean }[]) => {
		const current = list.filter((c) => c.current);
		expect(current).toHaveLength(1);
		return current[0].name;
	};

	it('lists everything, each flag, then the archived entries', async () => {
		const list = choices(await flagsOf(), null, false);
		expect(list.map((c) => c.name)).toEqual([
			'All',
			'From a person',
			'Needs a reply (1)',
			'Newsletter',
			'Promotion',
			'Sign-in code',
			'Archived'
		]);
		expect(list.map((c) => c.href)).toEqual([
			'/',
			'/?flag=from-a-person',
			'/?flag=needs-a-reply',
			'/?flag=newsletter',
			'/?flag=promotion',
			'/?flag=sign-in-code',
			'/?show=archived'
		]);
	});

	it('writes no brackets for a count of 0 or none', () => {
		const flags: Flag[] = [
			{ id: 'a', name: 'zero', waiting: 0 },
			{ id: 'b', name: 'none', waiting: null }
		];
		expect(choices(flags, null, false).map((c) => c.name)).toEqual(['All', 'Zero', 'None', 'Archived']);
	});

	it('marks exactly one choice current', async () => {
		const flags = await flagsOf();
		expect(currentName(choices(flags, null, false))).toBe('All');
		expect(currentName(choices(flags, 'promotion', false))).toBe('Promotion');
		expect(currentName(choices(flags, null, true))).toBe('Archived');
		expect(currentName(choices(flags, 'promotion', true))).toBe('Archived');
		expect(currentName(choices(flags, 'nope', false))).toBe('All');
	});
});
