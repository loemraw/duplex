// The guard reads a view and reports what it writes by hand that a component draws. Each case
// is a short source and the offences it is to give.
import { describe, expect, it } from 'vitest';
import { offences } from './guard.ts';

const path = 'view.svelte';
const tag = (name: string, use: string) => `${path} writes <${name}; use ${use}`;
const klass = (name: string, use: string) => `${path} writes the class ${name}; use ${use}`;
const input = (name: string) => `${path} writes an input of type ${name}; use Button`;
const choice = (name: string) => `${path} writes a ${name}; use Choices and Choice`;
const role = `${path} writes role button; use Button`;
const values = 'Values and Value';
const choices = 'Choices and Choice';
const rows = 'Rows or EntryInThread';

const caught: [source: string, expected: string[]][] = [
	// tags
	['<button>x</button>', [tag('button', 'Button')]],
	['<nav></nav>', [tag('nav', 'Links')]],
	['<dl></dl>', [tag('dl', values)]],
	['<dt></dt>', [tag('dt', values)]],
	['<dd></dd>', [tag('dd', values)]],
	['<fieldset></fieldset>', [tag('fieldset', choices)]],
	['<legend></legend>', [tag('legend', choices)]],
	['<svelte:element this="button">x</svelte:element>', [tag('button', 'Button')]],
	["<svelte:element this={'nav'}></svelte:element>", [tag('nav', 'Links')]],
	// inputs
	['<input type="radio">', [choice('radio')]],
	['<input type=checkbox>', [choice('checkbox')]],
	["<input type={'radio'}>", [choice('radio')]],
	["<input type={several ? 'checkbox' : 'radio'}>", [choice('checkbox'), choice('radio')]],
	['<input type="submit">', [input('submit')]],
	['<input onclick={() => go()} type="submit">', [input('submit')]],
	["<input type={'submit'}>", [input('submit')]],
	['<input type=button>', [input('button')]],
	['<input type="reset">', [input('reset')]],
	['<input type="image">', [input('image')]],
	// roles
	['<div role="button"></div>', [role]],
	["<div role={'button'}></div>", [role]],
	['<span role=button></span>', [role]],
	// classes
	['<div class="notice"></div>', [klass('notice', 'Notice')]],
	["<div class='notice problem'></div>", [klass('notice', 'Notice')]],
	['<div class=notice></div>', [klass('notice', 'Notice')]],
	['<div class="a {b} notice"></div>', [klass('notice', 'Notice')]],
	["<div class={'notice'}></div>", [klass('notice', 'Notice')]],
	["<div class={['notice', kind]}></div>", [klass('notice', 'Notice')]],
	['<div class={{ notice: on }}></div>', [klass('notice', 'Notice')]],
	["<div class={{ 'notice': on }}></div>", [klass('notice', 'Notice')]],
	['<div class={{ notice }}></div>', [klass('notice', 'Notice')]],
	['<div class={`notice ${kind}`}></div>', [klass('notice', 'Notice')]],
	["<div class={`${on ? 'notice' : ''} x`}></div>", [klass('notice', 'Notice')]],
	["<div class={on ? 'notice' : undefined}></div>", [klass('notice', 'Notice')]],
	["<div class={on && 'notice'}></div>", [klass('notice', 'Notice')]],
	["<div class={tone || 'notice'}></div>", [klass('notice', 'Notice')]],
	["<div class={tone ?? 'notice'}></div>", [klass('notice', 'Notice')]],
	["<div class={'notice ' + kind}></div>", [klass('notice', 'Notice')]],
	["<div class={['notice', kind].join(' ')}></div>", [klass('notice', 'Notice')]],
	["<div class={'notice'.trim()}></div>", [klass('notice', 'Notice')]],
	['<div class:notice={on}></div>', [klass('notice', 'Notice')]],
	['<div class:notice></div>', [klass('notice', 'Notice')]],
	['<ul class="rows"></ul>', [klass('rows', rows)]],
	['<Thing class="notice" />', [klass('notice', 'Notice')]],
	// nesting
	['{#if a}<button>x</button>{/if}', [tag('button', 'Button')]],
	['{#each list as item}<dd>{item}</dd>{/each}', [tag('dd', values)]],
	['{#snippet row()}<button>x</button>{/snippet}', [tag('button', 'Button')]],
	['<Thing><button>x</button></Thing>', [tag('button', 'Button')]],
	['<details><summary>x</summary><dl></dl></details>', [tag('dl', values)]]
];

const left: string[] = [
	'<div class={notice}></div>',
	'<div class={[rows, when]}></div>',
	'<div class={entry.who}></div>',
	'<div class={on ? notice : error}></div>',
	"<div class={kind === 'error' ? 'gap' : 'note'}></div>",
	"<div class={{ gap: kind === 'notice' }}></div>",
	"<div class={!'notice'}></div>",
	"<div class={names['notice']}></div>",
	"<li class={state.startsWith('error') && 'muted'}></li>",
	"<li class={why?.includes('error') ? 'gap' : ''}></li>",
	'<p class="note">x</p>',
	'<div class="actions"></div>',
	'<span class="flag">x</span>',
	'<p class="visually-hidden">x</p>',
	"<li class={row.unread ? 'unread' : undefined}></li>",
	'<p>A notice about the search and the rows.</p>',
	'<p>&lt;button&gt;</p>',
	"<code>{'<button>'}</code>",
	'<script lang="ts">const notice = \'notice\'; const b = \'<button>\'; let x: Array<string> = [];</script><p>{notice}{b}{x}</p>',
	'<input type="text">',
	'<input type="search">',
	'<input type={kind}>',
	'<textarea></textarea>',
	'<select></select>',
	'<div role="status"></div>',
	'<p role="alert">x</p>',
	'<Button outward>Send</Button>',
	'<Notice kind="problem" announce>x</Notice>',
	'<Links label="Show" links={list} />',
	'<details><summary>Quoted text</summary></details>',
	'<table></table>',
	'<a href="/search">x</a>',
	'<div data-kind="notice"></div>',
	'<Question label="Message" error={problem} />',
	'<Thing kind="notice" />',
	'<p>x</p><style>.notice { color: red; }</style>',
	'<svelte:head><title>x</title></svelte:head>',
	'{@render children()}'
];

describe('the guard', () => {
	it.each(caught)('catches %s', (source, expected) => {
		expect(offences(path, source)).toEqual(expected);
	});

	it.each(left)('leaves %s alone', (source) => {
		expect(offences(path, source)).toEqual([]);
	});

	it('does not read a source that Svelte cannot parse', () => {
		expect(() => offences(path, '<div')).toThrow();
	});
});
