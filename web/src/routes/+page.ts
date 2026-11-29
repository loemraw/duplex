import { mainView } from '#lib/data/index.ts';
import type { PageLoad } from './$types';

// The main view shows everything, or the entries that carry one flag, or the archived ones.
export const load: PageLoad = async ({ url }) => {
	const archived = url.searchParams.get('show') === 'archived';
	const asked = archived ? null : url.searchParams.get('flag');
	const view = await mainView({ flag: asked ?? undefined, archived });
	if (asked !== null && !view.flags.some((flag) => flag.id === asked)) {
		// A flag that does not exist is no choice at all.
		return { view: await mainView({}), flag: null, archived };
	}
	return { view, flag: asked, archived };
};
