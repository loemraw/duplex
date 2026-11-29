/** One of the main links. */
export interface Place {
	name: string;
	href: string;
	current: boolean;
}

const all = [
	{ name: 'Entries', href: '/' },
	{ name: 'Cards', href: '/cards' },
	{ name: 'Contacts', href: '/contacts' },
	{ name: 'Ahead', href: '/ahead' }
];

/** The main links, with the one for the place the path is in marked as current. */
export function places(path: string): Place[] {
	return all.map((place) => ({
		...place,
		current:
			place.href === '/' ? path === '/' : path === place.href || path.startsWith(`${place.href}/`)
	}));
}
