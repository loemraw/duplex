import type { Flag } from '#lib/data/index.ts';
import { capitalised } from '#lib/words.ts';

/** One choice of what the main view shows. */
export interface Choice {
	name: string;
	href: string;
	current: boolean;
}

/** Which entries an address asks for. Archived wins over a flag. */
export function asked(params: URLSearchParams): { flag: string | null; archived: boolean } {
	const archived = params.get('show') === 'archived';
	if (archived) return { flag: null, archived };
	return { flag: params.get('flag') || null, archived };
}

/** The choices in order: everything, each flag, the archived entries. Exactly one is current. */
export function choices(flags: Flag[], flag: string | null, archived: boolean): Choice[] {
	const known = !archived && flags.some((f) => f.id === flag);
	return [
		{ name: 'All', href: '/', current: !archived && !known },
		...flags.map((f) => ({
			name:
				capitalised(f.name) +
				(f.waiting !== null && f.waiting > 0 ? ` (${f.waiting})` : ''),
			href: `/?flag=${f.id}`,
			current: known && f.id === flag
		})),
		{ name: 'Archived', href: '/?show=archived', current: archived }
	];
}
