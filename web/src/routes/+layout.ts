import { status } from '#lib/data/index.ts';
import type { LayoutLoad } from './$types';

// Every view is drawn on the device from data, never on a server. That is what lets the
// interface keep working on a device that cannot reach duplex.
export const ssr = false;

export const load: LayoutLoad = async () => {
	return { status: await status() };
};
