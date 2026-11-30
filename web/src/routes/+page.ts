import { asked } from '#lib/choices.ts';
import { mainView } from '#lib/data/index.ts';
import type { PageLoad } from './$types';

// The main view shows everything, or the entries that carry one flag, or the archived ones.
export const load: PageLoad = async ({ url }) => {
	const { flag, archived } = asked(url.searchParams);
	const view = await mainView({ flag: flag ?? undefined, archived });
	if (flag !== null && !view.flags.some((f) => f.id === flag)) {
		// A flag that does not exist is no choice at all.
		return { view: await mainView({}), flag: null, archived };
	}
	return { view, flag, archived };
};
