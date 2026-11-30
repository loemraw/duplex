import { error } from '@sveltejs/kit';
import { thread } from '#lib/data/index.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const found = await thread(params.id);
	if (found === null) error(404, 'There is no thread at this address.');
	return { thread: found };
};
