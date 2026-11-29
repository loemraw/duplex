import { error } from '@sveltejs/kit';
import { card } from '#lib/data/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const found = await card(params.id);
	if (found === null) error(404, 'There is no card at this address.');
	return { card: found };
};
