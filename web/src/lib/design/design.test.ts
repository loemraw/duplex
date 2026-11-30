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

/** The words inside the string literals of a piece of code. Other words are names, not classes. */
function literalWords(code: string): string[] {
	const words: string[] = [];
	for (const literal of code.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)) {
		words.push(...(literal[1] ?? literal[2] ?? literal[3] ?? '').split(/[^A-Za-z0-9_-]+/));
	}
	return words;
}

/** Every class a Svelte source gives an element: in class attributes and in class directives. */
function classesIn(source: string): string[] {
	const names: string[] = [];
	for (const match of source.matchAll(/class=("[^"]*"|'[^']*'|\{[^}]*\}|[^\s>]+)/g)) {
		const value = match[1]!;
		if (value.startsWith('{')) {
			names.push(...literalWords(value.slice(1, -1)));
		} else if (value.startsWith('"') || value.startsWith("'")) {
			const inside = value.slice(1, -1);
			names.push(...inside.replace(/\{[^}]*\}/g, ' ').split(/[^A-Za-z0-9_-]+/));
			for (const part of inside.matchAll(/\{([^}]*)\}/g)) names.push(...literalWords(part[1]!));
		} else {
			names.push(...value.split(/[^A-Za-z0-9_-]+/));
		}
	}
	for (const match of source.matchAll(/class:([A-Za-z0-9_-]+)/g)) names.push(match[1]!);
	return names.filter(Boolean);
}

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
			for (const match of source.matchAll(/type=(?:["']?|\{[^}]*?['"`])(radio|checkbox)\b/g)) {
				offences.push(`${path} writes a ${match[1]}; use Choices and Choice`);
			}
			for (const match of source.matchAll(/<input\b[^>]*\btype=["']?(submit|button|reset|image)\b/g)) {
				offences.push(`${path} writes an input of type ${match[1]}; use Button`);
			}
			if (/role=["']?button\b/.test(source)) offences.push(`${path} writes role button; use Button`);
			for (const name of classesIn(source)) {
				if (Object.hasOwn(classes, name)) {
					offences.push(`${path} writes the class ${name}; use ${classes[name]}`);
				}
			}
		}
		expect(offences).toEqual([]);
	});
});
