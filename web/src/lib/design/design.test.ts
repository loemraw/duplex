// Two things keep the design language honest.
// The specimen page draws every component in this folder, so a component cannot go unshown.
// A view leaves the elements of a pattern to the component for it, so a pattern is drawn in one place.
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('/src/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});

const folder = '/src/lib/design/';
const specimen = '/src/routes/design/+page.svelte';

const markers: [marker: string, component: string][] = [
	['<button', 'Button'],
	['<nav', 'Links'],
	['class="search"', 'Search'],
	['class="meta"', 'Facts'],
	['class="rows"', 'Rows'],
	['class="values"', 'Values and Value'],
	['class="notice', 'Notice'],
	['class="entry"', 'EntryInThread'],
	['<div class="field"', 'Field']
];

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
		const offences: string[] = [];
		for (const [path, source] of Object.entries(sources)) {
			if (path.startsWith(folder)) continue;
			for (const [marker, component] of markers) {
				if (source.includes(marker)) offences.push(`${path} writes ${marker}; use ${component}`);
			}
		}
		expect(offences).toEqual([]);
	});
});
