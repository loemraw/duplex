// Three things keep the design language honest.
// The specimen page draws every component in this folder, so a component cannot go unshown.
// A view leaves the elements of a pattern to the component for it. The second test reads Svelte's
// own parse of each view and reports the tags, roles and classes of a pattern written by hand. It
// is a net, not a proof.
// The third test draws the same net over the components themselves, which write those elements,
// so a net that has gone slack shows at once.
import { describe, expect, it } from 'vitest';
import { offences } from './guard.ts';

const sources = import.meta.glob<string>('/src/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});

const folder = '/src/lib/design/';
const specimen = '/src/routes/design/+page.svelte';

describe('the design language', () => {
	it('shows every component on the specimen page', () => {
		const names = Object.keys(sources)
			.filter((path) => path.startsWith(folder))
			.map((path) => path.slice(folder.length));
		const page = sources[specimen] ?? '';
		const missing = names.filter((name) => !page.includes(`#lib/design/${name}`));
		expect(names.length).toBeGreaterThan(0);
		expect(missing).toEqual([]);
	});

	it('leaves the elements of a pattern to its component', () => {
		const found = Object.entries(sources)
			.filter(([path]) => !path.startsWith(folder))
			.flatMap(([path, source]) => offences(path, source));
		expect(found).toEqual([]);
	});

	it('would catch every component of the design language were it a view', () => {
		const files = Object.entries(sources).filter(([path]) => path.startsWith(folder));
		expect(files.length).toBeGreaterThan(0);
		const quiet = files.filter(([path, source]) => offences(path, source).length === 0).map(([path]) => path);
		expect(quiet).toEqual([]);
	});
});
