// Two things keep the design language honest.
// The specimen page draws every component in this folder, so a component cannot go unshown.
// A view leaves the elements of a pattern to the component for it. The second test catches the
// usual ways of writing a pattern's elements by hand, its tags and its classes. It is a net, not
// a proof.
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>('/src/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
});

const folder = '/src/lib/design/';
const specimen = '/src/routes/design/+page.svelte';

const tags: Record<string, string> = {
	button: 'Button',
	nav: 'Links',
	dl: 'Values and Value',
	dt: 'Values and Value',
	dd: 'Values and Value',
	fieldset: 'Choices and Choice',
	legend: 'Choices and Choice'
};

const classes: Record<string, string> = {
	outward: 'Button',
	'site-nav': 'Links',
	search: 'Search',
	meta: 'Facts',
	rows: 'Rows or EntryInThread',
	who: 'Rows or EntryInThread',
	what: 'Rows or EntryInThread',
	when: 'Rows or EntryInThread',
	snippet: 'Rows or EntryInThread',
	values: 'Values and Value',
	do: 'Values and Value',
	notice: 'Notice',
	entry: 'EntryInThread',
	question: 'Question',
	hint: 'Question',
	error: 'Question'
};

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
			for (const match of source.matchAll(/<(button|nav|dl|dt|dd|fieldset|legend)\b/g)) {
				offences.push(`${path} writes <${match[1]}; use ${tags[match[1]!]}`);
			}
			for (const match of source.matchAll(/type=["']?(radio|checkbox)/g)) {
				offences.push(`${path} writes a ${match[1]}; use Choices and Choice`);
			}
			for (const match of source.matchAll(/class=("[^"]*"|'[^']*'|\{[^}]*\})/g)) {
				for (const token of match[1]!.split(/[^A-Za-z0-9_-]+/)) {
					if (Object.hasOwn(classes, token)) {
						offences.push(`${path} writes the class ${token}; use ${classes[token]}`);
					}
				}
			}
		}
		expect(offences).toEqual([]);
	});
});
