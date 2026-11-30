// @vitest-environment happy-dom
// Each component is drawn in a DOM, and what it draws and does is checked.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import Button from '#lib/design/Button.svelte';
import Choice from '#lib/design/Choice.svelte';
import Choices from '#lib/design/Choices.svelte';
import EntryInThread from '#lib/design/EntryInThread.svelte';
import Facts from '#lib/design/Facts.svelte';
import Links from '#lib/design/Links.svelte';
import Notice from '#lib/design/Notice.svelte';
import Question, { type Wiring } from '#lib/design/Question.svelte';
import Rows from '#lib/design/Rows.svelte';
import Search from '#lib/design/Search.svelte';
import Value from '#lib/design/Value.svelte';
import Values from '#lib/design/Values.svelte';

const drawn: { instance: Record<string, unknown>; target: HTMLElement }[] = [];

/** Draws a component into a fresh element of the page and returns that element. */
function draw(component: any, props: Record<string, unknown>, target?: HTMLElement) {
	const host = target ?? document.createElement('div');
	if (!target) document.body.appendChild(host);
	const instance = mount(component, { target: host, props });
	flushSync();
	drawn.push({ instance, target: host });
	return host;
}

afterEach(() => {
	for (const { instance, target } of drawn.splice(0)) {
		unmount(instance);
		target.remove();
	}
});

/** A snippet that draws the given words. */
const words = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

/** A snippet for a question's box: an input that is written from what the question hands it. */
const box = createRawSnippet<[Wiring]>((wiring) => ({
	render: () => {
		const w = wiring();
		const attributes = [
			`id="${w.id}"`,
			w['aria-describedby'] ? `aria-describedby="${w['aria-describedby']}"` : '',
			w['aria-invalid'] ? `aria-invalid="${w['aria-invalid']}"` : ''
		].filter(Boolean);
		return `<input type="text" ${attributes.join(' ')}>`;
	}
}));

const q = <T extends Element = HTMLElement>(host: ParentNode, selector: string) =>
	host.querySelector<T>(selector);

describe('Button', () => {
	it('draws a plain button with its words', () => {
		const button = q(draw(Button, { children: words('Archive') }), 'button')!;
		expect(button.getAttribute('type')).toBe('button');
		expect(button.textContent).toBe('Archive');
		expect(button.hasAttribute('class')).toBe(false);
		expect(button.hasAttribute('aria-disabled')).toBe(false);
	});

	it('is outlined or filled, and sends a form only when it is a submit button', () => {
		const outward = q(draw(Button, { outward: true, children: words('Send') }), 'button')!;
		expect(outward.className).toBe('outward');
		const submit = q(draw(Button, { submit: true, children: words('Search') }), 'button')!;
		expect(submit.getAttribute('type')).toBe('submit');
	});

	it('calls what a press does once', () => {
		const onpress = vi.fn();
		q(draw(Button, { onpress, children: words('Archive') }), 'button')!.click();
		expect(onpress).toHaveBeenCalledTimes(1);
	});

	it('ignores presses while it is working, and keeps the keyboard', () => {
		const onpress = vi.fn();
		const button = q(draw(Button, { working: true, onpress, children: words('Archiving…') }), 'button')!;
		expect(button.getAttribute('aria-disabled')).toBe('true');
		expect(button.hasAttribute('disabled')).toBe(false);
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		button.dispatchEvent(click);
		expect(onpress).not.toHaveBeenCalled();
		expect(click.defaultPrevented).toBe(true);
	});

	it('sends no form while it is working', () => {
		const form = document.createElement('form');
		document.body.appendChild(form);
		const submitted = vi.fn((event: Event) => event.preventDefault());
		form.addEventListener('submit', submitted);
		const button = q(draw(Button, { submit: true, working: true, children: words('Sending…') }, form), 'button')!;
		button.click();
		expect(submitted).not.toHaveBeenCalled();
		form.remove();
	});

	it('passes other attributes on to the button', () => {
		const button = q(
			draw(Button, { disabled: true, 'data-show': 'hover', children: words('Archive') }),
			'button'
		)!;
		expect(button.hasAttribute('disabled')).toBe(true);
		expect(button.getAttribute('data-show')).toBe('hover');
	});
});

describe('Links', () => {
	const links = [
		{ name: 'All', href: '/a', current: true },
		{ name: 'From a person', href: '/b' }
	];

	it('draws a row of links in order under its label', () => {
		const nav = q(draw(Links, { label: 'Example', links }), 'nav')!;
		expect(nav.getAttribute('aria-label')).toBe('Example');
		const anchors = [...nav.querySelectorAll('a')];
		expect(anchors.map((a) => [a.getAttribute('href'), a.textContent])).toEqual([
			['/a', 'All'],
			['/b', 'From a person']
		]);
	});

	it('marks the current link', () => {
		const anchors = [...draw(Links, { label: 'Example', links }).querySelectorAll('a')];
		expect(anchors.map((a) => a.getAttribute('aria-current'))).toEqual(['true', null]);
	});

	it('draws the main links with the class site-nav and marks the current page', () => {
		const host = draw(Links, { label: 'Main', links, main: true });
		expect(q(host, 'nav')!.className).toBe('site-nav');
		expect(q(host, 'a')!.getAttribute('aria-current')).toBe('page');
	});
});

describe('Search', () => {
	it('draws one box and its button on one line', () => {
		const host = draw(Search, { label: 'Search everything', action: '/search' });
		const form = q(host, 'form')!;
		expect(form.getAttribute('role')).toBe('search');
		expect(form.getAttribute('action')).toBe('/search');
		const input = q<HTMLInputElement>(form, 'input')!;
		expect(input.getAttribute('type')).toBe('search');
		expect(input.getAttribute('name')).toBe('q');
		const label = q(form, 'label')!;
		expect(label.getAttribute('for')).toBe(input.id);
		expect(label.textContent).toBe('Search everything');
		expect(q(form, 'button')!.getAttribute('type')).toBe('submit');
	});

	it('gives two on one page different ids', () => {
		const first = q(draw(Search, { label: 'One', action: '/search' }), 'input')!;
		const second = q(draw(Search, { label: 'Two', action: '/search' }), 'input')!;
		expect(first.id).not.toBe('');
		expect(first.id).not.toBe(second.id);
	});
});

describe('Facts', () => {
	it('draws text as words, a flag in a span and a link as a link', () => {
		const host = draw(Facts, {
			facts: [
				{ kind: 'text', text: 'Mail' },
				{ kind: 'flag', name: 'needs a reply' },
				{ kind: 'link', text: 'Trip', href: '/trip' }
			]
		});
		const items = [...host.querySelectorAll('ul.meta > li')];
		expect(items).toHaveLength(3);
		expect(items[0]!.textContent!.trim()).toBe('Mail');
		expect(items[0]!.children).toHaveLength(0);
		const flag = q(items[1]!, 'span.flag')!;
		expect(flag.textContent).toBe('needs a reply');
		const link = q(items[2]!, 'a')!;
		expect(link.getAttribute('href')).toBe('/trip');
		expect(link.textContent).toBe('Trip');
	});
});

describe('Rows', () => {
	const row = {
		id: 'one',
		who: 'Marta Oliveira',
		title: 'Re: Dinner',
		href: '/dinner',
		snippet: 'I can book the table.',
		when: { datetime: '2026-11-28T09:42', text: '9:42am' },
		unread: false,
		facts: [{ kind: 'text' as const, text: 'Mail' }]
	};

	it('draws who, the title as a link, the snippet, the time and the facts', () => {
		const li = q(draw(Rows, { rows: [row] }), 'ul.rows > li')!;
		expect(q(li, '.who')!.textContent).toBe('Marta Oliveira');
		const link = q(li, '.what a')!;
		expect(link.getAttribute('href')).toBe('/dinner');
		expect(link.textContent).toBe('Re: Dinner');
		expect(q(li, '.snippet')!.textContent).toBe('I can book the table.');
		const time = q(li, 'time')!;
		expect(time.getAttribute('datetime')).toBe('2026-11-28T09:42');
		expect(time.textContent).toBe('9:42am');
		expect(q(li, 'ul.meta')!.textContent!.trim()).toBe('Mail');
	});

	it('marks an unread row, and says so in words', () => {
		const [read, unread] = [...draw(Rows, { rows: [row, { ...row, id: 'two', unread: true }] }).querySelectorAll('ul.rows > li')];
		expect(read!.className).toBe('');
		expect(q(read!, '.visually-hidden')).toBeNull();
		expect(unread!.className).toBe('unread');
		expect(q(unread!, '.who')!.textContent!.trim()).toBe('Unread. Marta Oliveira');
		expect(q(unread!, '.who > .visually-hidden')!.textContent).toBe('Unread.');
	});
});

describe('Values and Value', () => {
	it('draws the name and the value', () => {
		const div = q(draw(Value, { name: 'Destination', children: words('Lisbon') }), 'div')!;
		expect(q(div, 'dt')!.textContent).toBe('Destination');
		expect(q(div, 'dd')!.textContent!.trim()).toBe('Lisbon');
	});

	it('draws a note inside the value when it has one', () => {
		const withNote = draw(Value, { name: 'Destination', children: words('Lisbon'), note: words('Decided by you.') });
		const note = q(withNote, 'dd > span.note')!;
		expect(note.textContent).toBe('Decided by you.');
		expect(q(withNote, 'dd')!.contains(note)).toBe(true);
		const without = draw(Value, { name: 'Destination', children: words('Lisbon') });
		expect(q(without, 'span.note')).toBeNull();
	});

	it('draws a link to change the value when it can be changed', () => {
		const withChange = draw(Value, { name: 'Destination', children: words('Lisbon'), change: '/change' });
		const link = q(withChange, 'dd.do a')!;
		expect(link.textContent).toBe('Change');
		expect(link.getAttribute('href')).toBe('/change');
		const without = draw(Value, { name: 'Destination', children: words('Lisbon') });
		expect(q(without, 'dd.do')).toBeNull();
	});

	it('draws Values as a list of its values', () => {
		const dl = q(draw(Values, { children: words('inside') }), 'dl')!;
		expect(dl.className).toBe('values');
		expect(dl.textContent).toBe('inside');
	});
});

describe('Notice', () => {
	it('draws a plain notice with no role', () => {
		const notice = q(draw(Notice, { children: words('Hello') }), '.notice')!;
		expect(notice.className).toBe('notice');
		expect(notice.hasAttribute('role')).toBe(false);
		expect(notice.textContent).toBe('Hello');
	});

	it('draws the kind it is told', () => {
		expect(q(draw(Notice, { kind: 'decide', children: words('x') }), '.notice')!.className).toBe('notice decide');
		expect(q(draw(Notice, { kind: 'problem', children: words('x') }), '.notice')!.className).toBe('notice problem');
	});

	it('is read out when it is told to announce itself', () => {
		const notice = q(draw(Notice, { announce: true, children: words('x') }), '.notice')!;
		expect(notice.getAttribute('role')).toBe('alert');
	});
});

describe('EntryInThread', () => {
	const props = {
		who: 'Tomás Ribeiro',
		snippet: 'I am in.',
		when: { datetime: '2026-11-25T08:03', text: 'Wed 25 Nov, 8:03am' }
	};

	it('draws one line and what follows it', () => {
		const details = q(draw(EntryInThread, { ...props, children: words('The body') }), 'details.entry')!;
		const summary = q(details, 'summary')!;
		expect(q(summary, '.who')!.textContent).toBe('Tomás Ribeiro');
		expect(q(summary, '.snippet')!.textContent).toBe('I am in.');
		const time = q(summary, 'time')!;
		expect(time.getAttribute('datetime')).toBe('2026-11-25T08:03');
		expect(time.textContent).toBe('Wed 25 Nov, 8:03am');
		expect(summary.nextElementSibling!.textContent).toBe('The body');
	});

	it('starts folded unless it is told to be open', () => {
		const folded = q<HTMLDetailsElement>(draw(EntryInThread, { ...props, children: words('x') }), 'details')!;
		expect(folded.open).toBe(false);
		const open = q<HTMLDetailsElement>(draw(EntryInThread, { ...props, open: true, children: words('x') }), 'details')!;
		expect(open.open).toBe(true);
	});

	it('can be bound to a value that is not set yet', () => {
		let value: boolean | undefined;
		const details = q<HTMLDetailsElement>(
			draw(EntryInThread, {
				...props,
				children: words('x'),
				get open() {
					return value;
				},
				set open(v: boolean | undefined) {
					value = v;
				}
			}),
			'details'
		)!;
		expect(details.open).toBe(false);
	});

	it('tells the view when the reader opens or folds it', () => {
		let value: boolean | undefined;
		const details = q<HTMLDetailsElement>(
			draw(EntryInThread, {
				...props,
				children: words('x'),
				get open() {
					return value;
				},
				set open(v: boolean | undefined) {
					value = v;
				}
			}),
			'details'
		)!;
		details.open = true;
		details.dispatchEvent(new Event('toggle'));
		flushSync();
		expect(value).toBe(true);
		details.open = false;
		details.dispatchEvent(new Event('toggle'));
		flushSync();
		expect(value).toBe(false);
	});
});

describe('Question', () => {
	const ask = (props: Record<string, unknown> = {}) =>
		draw(Question, { label: 'Email address', control: box, ...props });

	it('ties its label to its box', () => {
		const host = ask();
		const input = q(host, 'input')!;
		expect(q(host, 'label')!.getAttribute('for')).toBe(input.id);
		expect(input.id).not.toBe('');
	});

	it('wires nothing to the box when there is no hint and no problem', () => {
		const input = q(ask(), 'input')!;
		expect(input.hasAttribute('aria-describedby')).toBe(false);
		expect(input.hasAttribute('aria-invalid')).toBe(false);
	});

	it('shows a hint and ties it to the box', () => {
		const host = ask({ hint: 'Shown wherever this contact appears.' });
		const hint = q(host, 'p.hint')!;
		expect(hint.textContent).toBe('Shown wherever this contact appears.');
		expect(q(host, 'input')!.getAttribute('aria-describedby')).toBe(hint.id);
		expect(hint.id).not.toBe('');
	});

	it('shows what is wrong, ties it to the box and marks the box invalid', () => {
		const host = ask({ error: 'Enter a full email address.' });
		const error = q(host, 'p.error')!;
		expect(error.textContent).toBe('Enter a full email address.');
		const input = q(host, 'input')!;
		expect(input.getAttribute('aria-describedby')).toBe(error.id);
		expect(input.getAttribute('aria-invalid')).toBe('true');
	});

	it('names the hint and then the problem when it has both', () => {
		const host = ask({ hint: 'A hint.', error: 'A problem.' });
		expect(q(host, 'input')!.getAttribute('aria-describedby')).toBe(
			`${q(host, 'p.hint')!.id} ${q(host, 'p.error')!.id}`
		);
	});

	it('gives two on one page different ids', () => {
		const first = q(ask(), 'input')!;
		const second = q(ask(), 'input')!;
		expect(first.id).not.toBe(second.id);
	});
});

describe('Choices and Choice', () => {
	it('draws a fieldset with its legend around its answers', () => {
		const fieldset = q(draw(Choices, { legend: 'Reply to', children: words('answers') }), 'fieldset')!;
		expect(fieldset.className).toBe('question');
		expect(q(fieldset, 'legend')!.textContent).toBe('Reply to');
		expect(fieldset.textContent).toContain('answers');
	});

	it('draws a radio button beside its words, or a checkbox when several can be chosen', () => {
		const radio = q(draw(Choice, { children: words('Everyone') }), 'label')!;
		expect(q(radio, 'input')!.getAttribute('type')).toBe('radio');
		expect(radio.textContent!.trim()).toBe('Everyone');
		const checkbox = q(draw(Choice, { several: true, children: words('Archived') }), 'input')!;
		expect(checkbox.getAttribute('type')).toBe('checkbox');
	});

	it('draws it chosen, and passes name, value and disabled on', () => {
		const chosen = q<HTMLInputElement>(draw(Choice, { checked: true, children: words('x') }), 'input')!;
		expect(chosen.checked).toBe(true);
		const input = q<HTMLInputElement>(
			draw(Choice, { name: 'to', value: 'all', disabled: true, children: words('x') }),
			'input'
		)!;
		expect(input.getAttribute('name')).toBe('to');
		expect(input.getAttribute('value')).toBe('all');
		expect(input.hasAttribute('disabled')).toBe(true);
	});

	it('says so when it is chosen', () => {
		const onchoose = vi.fn();
		q<HTMLInputElement>(draw(Choice, { onchoose, children: words('x') }), 'input')!.click();
		expect(onchoose).toHaveBeenCalledTimes(1);
		expect(onchoose).toHaveBeenCalledWith(true);
	});

	it('says so when a choice among several is taken back', () => {
		const onchoose = vi.fn();
		const input = q<HTMLInputElement>(
			draw(Choice, { several: true, checked: true, onchoose, children: words('x') }),
			'input'
		)!;
		input.click();
		expect(onchoose).toHaveBeenCalledTimes(1);
		expect(onchoose).toHaveBeenCalledWith(false);
	});

	it('ignores presses while it is locked, and keeps the keyboard', () => {
		const onchoose = vi.fn();
		const input = q<HTMLInputElement>(draw(Choice, { locked: true, onchoose, children: words('x') }), 'input')!;
		expect(input.getAttribute('aria-disabled')).toBe('true');
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		input.dispatchEvent(click);
		expect(click.defaultPrevented).toBe(true);
		expect(onchoose).not.toHaveBeenCalled();
	});
});
