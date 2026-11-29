<script lang="ts">
	import Button from '#lib/design/Button.svelte';
	import Choice from '#lib/design/Choice.svelte';
	import Choices from '#lib/design/Choices.svelte';
	import EntryInThread from '#lib/design/EntryInThread.svelte';
	import Facts, { type Fact } from '#lib/design/Facts.svelte';
	import Links, { type Link } from '#lib/design/Links.svelte';
	import Notice from '#lib/design/Notice.svelte';
	import Question from '#lib/design/Question.svelte';
	import Rows, { type Row } from '#lib/design/Rows.svelte';
	import Search from '#lib/design/Search.svelte';
	import Value from '#lib/design/Value.svelte';
	import Values from '#lib/design/Values.svelte';

	// An address with no view, which shows the app's "Not implemented" page.
	const nowhere = '/design/example';

	const sections: Link[] = [
		{ name: 'Principles', href: '#principles' },
		{ name: 'Foundations', href: '#foundations' },
		{ name: 'Elements', href: '#elements' },
		{ name: 'Patterns', href: '#patterns' },
		{ name: 'Words', href: '#words' }
	];

	const rowOfLinks: Link[] = [
		{ name: 'All', href: nowhere, current: true },
		{ name: 'From a person', href: nowhere },
		{ name: 'Needs a reply (1)', href: nowhere },
		{ name: 'Newsletters', href: nowhere }
	];

	const trip: Fact = { kind: 'link', text: 'Trip: Lisbon, 11 to 15 December', href: nowhere };

	const underATitle: Fact[] = [
		{ kind: 'text', text: 'Mail' },
		{ kind: 'text', text: '4 in thread' },
		{ kind: 'flag', name: 'from a person' },
		{ kind: 'flag', name: 'needs a reply' },
		trip
	];

	const onTheMessage: Fact[] = [
		{ kind: 'flag', name: 'from a person' },
		{ kind: 'flag', name: 'needs a reply' },
		trip
	];

	const rows: Row[] = [
		{
			id: 'example-1',
			who: 'Marta Oliveira',
			title: 'Re: Dinner on the Saturday?',
			href: nowhere,
			snippet:
				'I can book the table for eight if everyone is in by tonight. Tomás, are you still bringing your sister?',
			when: { datetime: '2026-11-28T09:42', text: '9:42am' },
			unread: true,
			facts: underATitle
		},
		{
			id: 'example-2',
			who: 'Fernhill Energy',
			title: 'Your November bill is ready',
			href: nowhere,
			snippet: 'The amount due is €84.20, to be paid by 4 December. Your bill is attached.',
			when: { datetime: '2026-11-28T07:30', text: '7:30am' },
			unread: false,
			facts: [
				{ kind: 'text', text: 'Mail' },
				{ kind: 'text', text: '1 attachment' },
				{ kind: 'link', text: 'Bill: Fernhill Energy, due 4 December', href: nowhere }
			]
		},
		{
			id: 'example-3',
			who: 'Paperbark Books',
			title: 'Your order 20931 has shipped',
			href: nowhere,
			snippet: 'Two items are on their way and should reach you by Wednesday.',
			when: { datetime: '2026-11-27T14:05', text: '2:05pm' },
			unread: false,
			facts: [
				{ kind: 'text', text: 'Mail' },
				{ kind: 'link', text: 'Purchase: Paperbark Books order 20931', href: nowhere }
			]
		}
	];
</script>

<svelte:head>
	<title>Design language · duplex</title>
</svelte:head>

<main>
	<h1>The duplex design language</h1>
	<p>Every view is built from what is on this page and nothing else. Something new is added here before a view uses it.</p>
	<p>The design language is the folder <code>web/src/lib/design</code>: one stylesheet, and one component for each pattern made of several elements. This page draws them from that folder, so a change made there shows here and in every view.</p>

	<Links label="On this page" links={sections} />

	<h2 id="principles">Principles</h2>
	<ol>
		<li>Text is the interface.
			<ul>
				<li>State is written out in words.</li>
				<li>Colour and position support the words.</li>
			</ul>
		</li>
		<li>A link goes somewhere, and a button does something.
			<ul>
				<li>Following a link changes nothing.</li>
			</ul>
		</li>
		<li>A filled button is seen by others.
			<ul>
				<li>It carries out an action through a source.</li>
				<li>An outlined button changes only duplex.</li>
			</ul>
		</li>
		<li>The page is one column, read from top to bottom.</li>
		<li>A gap is shown as a gap.
			<ul>
				<li>A value that was looked for and not found is a blank, as on a paper form.</li>
			</ul>
		</li>
		<li>Understanding says who decided it.
			<ul>
				<li>Every flag and attribute names the model or the user who decided it.</li>
				<li>Each leads back to the entries it came from.</li>
			</ul>
		</li>
		<li>Each colour means one thing.</li>
		<li>Waiting is said in words.
			<ul>
				<li>A button that is working says so and cannot be pressed again.</li>
			</ul>
		</li>
		<li>Everything can be pressed with a finger and reached from the keyboard.</li>
	</ol>

	<h2 id="foundations">Foundations</h2>
	<p>The named values everything else is made of. They are set once, at the top of duplex.css.</p>

	<h3>Type</h3>
	<p>One family, five sizes and two weights.</p>
	<div class="example">
		<div class="scroll">
			<table>
				<thead>
					<tr><th>Name</th><th>Size</th><th>Looks like</th></tr>
				</thead>
				<tbody>
					<tr><td>Title</td><td>2rem</td><td><span class="size-h1">Lisbon, 11 to 15 December</span></td></tr>
					<tr><td>Heading</td><td>1.5rem</td><td><span class="size-h2">Cards that share an entry</span></td></tr>
					<tr><td>Subheading</td><td>1.125rem</td><td><span class="size-h3">Attachments</span></td></tr>
					<tr><td>Body</td><td>1rem</td><td><span class="size-body">I can book the table for eight if everyone is in by tonight.</span></td></tr>
					<tr><td>Small</td><td>0.875rem</td><td><span class="size-small">Decided by small-local</span></td></tr>
				</tbody>
			</table>
		</div>
		<p class="note">On a small screen the title is 1.625rem and the heading 1.375rem.</p>
	</div>
	<div class="example">
		<p>Regular is for reading. <strong>Bold is for names, headings and what is unread.</strong></p>
	</div>
	<p>Running text stops at the measure, about 70 characters, however wide the page is.</p>
	<div class="example">
		<p>Has anyone thought about dinner on the Saturday? There is a place in Alfama I have wanted to try for years, and it takes bookings for groups. It fills up, so I would rather book this week than hope for the best. The menu is attached, so we can tell them about allergies in advance.</p>
	</div>

	<h3>Space</h3>
	<p>Six steps, each a multiple of one unit. Every gap on a page is one of them.</p>
	<div class="example">
		<table>
			<thead>
				<tr><th>Step</th><th>Size</th><th>Looks like</th></tr>
			</thead>
			<tbody>
				<tr><td>1</td><td>0.25rem</td><td><span class="bar bar-1"></span></td></tr>
				<tr><td>2</td><td>0.5rem</td><td><span class="bar bar-2"></span></td></tr>
				<tr><td>3</td><td>1rem</td><td><span class="bar bar-3"></span></td></tr>
				<tr><td>4</td><td>1.5rem</td><td><span class="bar bar-4"></span></td></tr>
				<tr><td>5</td><td>2rem</td><td><span class="bar bar-5"></span></td></tr>
				<tr><td>6</td><td>3rem</td><td><span class="bar bar-6"></span></td></tr>
			</tbody>
		</table>
	</div>

	<h3>Colour</h3>
	<p>Each colour is named by what it is for, and has a light and a dark value.</p>
	<div class="example">
		<table>
			<thead>
				<tr><th><span class="visually-hidden">Colour</span></th><th>Name</th><th>What it is for</th></tr>
			</thead>
			<tbody>
				<tr><td><span class="swatch swatch-page"></span></td><td>page</td><td>What everything sits on.</td></tr>
				<tr><td><span class="swatch swatch-text"></span></td><td>text</td><td>Words, and the lines that matter.</td></tr>
				<tr><td><span class="swatch swatch-muted"></span></td><td>muted</td><td>Words that support other words.</td></tr>
				<tr><td><span class="swatch swatch-line"></span></td><td>line</td><td>Lines that separate.</td></tr>
				<tr><td><span class="swatch swatch-surface"></span></td><td>surface</td><td>A pointer is over it, or it is switched off.</td></tr>
				<tr><td><span class="swatch swatch-link"></span></td><td>link</td><td>It takes you somewhere.</td></tr>
				<tr><td><span class="swatch swatch-link-hover"></span></td><td>link-hover</td><td>A pointer is over a link.</td></tr>
				<tr><td><span class="swatch swatch-problem"></span></td><td>problem</td><td>Something is not working.</td></tr>
				<tr><td><span class="swatch swatch-added"></span></td><td>added</td><td>A value a patch would put in.</td></tr>
				<tr><td><span class="swatch swatch-mark"></span></td><td>mark</td><td>The words a search matched.</td></tr>
			</tbody>
		</table>
	</div>

	<h3>Lines</h3>
	<p>Three lines. Corners are square and nothing casts a shadow.</p>
	<div class="example">
		<p class="note">Separates, 1px</p>
		<div class="line-rule"></div>
		<p class="note">Matters, 2px</p>
		<div class="line-strong"></div>
		<p class="note">Under the top of the page, 4px</p>
		<div class="line-site"></div>
	</div>

	<h2 id="elements">Elements</h2>
	<p>How the things HTML already has are drawn.</p>

	<h3>Text</h3>
	<div class="example">
		<p>A paragraph of running text with <a href={nowhere}>a link</a>, <strong>strong words</strong>, <code>code</code> and <mark>the words a search matched</mark>.</p>
		<ul>
			<li>An item in a list</li>
			<li>Another item</li>
		</ul>
		<ol>
			<li>The first step</li>
			<li>The second step</li>
		</ol>
		<blockquote><p>Quoted text, as in a reply to a message.</p></blockquote>
		<pre><code>SELECT count(*) FROM entries;</code></pre>
		<hr>
		<p class="note">A note: small and muted, for words that support other words.</p>
	</div>

	<h3>Links</h3>
	<p>A link is for going somewhere. Following one changes nothing.</p>
	<div class="example">
		<div class="states">
			<div>
				<p class="note">At rest</p>
				<a href={nowhere}>Trip: Lisbon, 11 to 15 December</a>
			</div>
			<div>
				<p class="note">Pointer over it</p>
				<a href={nowhere} data-show="hover">Trip: Lisbon, 11 to 15 December</a>
			</div>
			<div>
				<p class="note">Keyboard on it</p>
				<a href={nowhere} data-show="focus">Trip: Lisbon, 11 to 15 December</a>
			</div>
		</div>
	</div>

	<h3>Buttons</h3>
	<p>A button is for doing something. A filled button is an action others see, carried out through a source. An outlined button changes only duplex.</p>
	<div class="example">
		<p class="note">Changes only duplex</p>
		<div class="states">
			<div>
				<p class="note">At rest</p>
				<Button>Archive</Button>
			</div>
			<div>
				<p class="note">Pointer over it</p>
				<Button data-show="hover">Archive</Button>
			</div>
			<div>
				<p class="note">Keyboard on it</p>
				<Button data-show="focus">Archive</Button>
			</div>
			<div>
				<p class="note">Pressed</p>
				<Button data-show="pressed">Archive</Button>
			</div>
			<div>
				<p class="note">Switched off</p>
				<Button disabled>Archive</Button>
			</div>
			<div>
				<p class="note">Working</p>
				<Button working>Archiving…</Button>
			</div>
		</div>
	</div>
	<div class="example">
		<p class="note">Seen by others</p>
		<div class="states">
			<div>
				<p class="note">At rest</p>
				<Button outward>Send</Button>
			</div>
			<div>
				<p class="note">Pointer over it</p>
				<Button outward data-show="hover">Send</Button>
			</div>
			<div>
				<p class="note">Keyboard on it</p>
				<Button outward data-show="focus">Send</Button>
			</div>
			<div>
				<p class="note">Pressed</p>
				<Button outward data-show="pressed">Send</Button>
			</div>
			<div>
				<p class="note">Switched off</p>
				<Button outward disabled>Send</Button>
			</div>
			<div>
				<p class="note">Working</p>
				<Button outward working>Sending…</Button>
			</div>
		</div>
	</div>

	<h3>Forms</h3>
	<p>A label sits above its box. A hint, and what is wrong with the answer, sit between them.</p>
	<div class="example">
		<Question label="Display name" hint="Shown wherever this contact appears.">
			{#snippet control(wiring)}<input type="text" {...wiring}>{/snippet}
		</Question>
		<Question label="Display name, with the keyboard on it">
			{#snippet control(wiring)}<input type="text" value="Marta Oliveira" data-show="focus" {...wiring}>{/snippet}
		</Question>
		<Question label="Model, switched off">
			{#snippet control(wiring)}<input type="text" value="small-local" disabled {...wiring}>{/snippet}
		</Question>
		<Question label="Email address, answered wrongly" error="Enter a full email address, such as name@example.org.">
			{#snippet control(wiring)}<input type="email" value="marta@" {...wiring}>{/snippet}
		</Question>
		<Question label="Message">
			{#snippet control(wiring)}<textarea {...wiring}></textarea>{/snippet}
		</Question>
		<Question label="Entry type">
			{#snippet control(wiring)}<select {...wiring}><option>Mail</option><option>Chat</option></select>{/snippet}
		</Question>
		<Choices legend="Reply to">
			<Choice name="specimen-to">Marta Oliveira only</Choice>
			<Choice name="specimen-to" checked>Everyone</Choice>
		</Choices>
		<Choices legend="Show">
			<Choice several checked>Archived entries</Choice>
			<Choice several>Promotions</Choice>
			<Choice several disabled>Sign-in codes</Choice>
		</Choices>
	</div>

	<h3>Tables</h3>
	<div class="example">
		<div class="scroll">
			<table>
				<caption>Trips this year</caption>
				<thead>
					<tr><th>Trip</th><th>Starts</th><th class="number">Nights</th><th class="number">Total cost</th></tr>
				</thead>
				<tbody>
					<tr><td>Lisbon</td><td>11 December</td><td class="number">4</td><td class="number">€1,032.60</td></tr>
					<tr><td>Porto</td><td>3 March</td><td class="number">2</td><td class="number">€418.00</td></tr>
					<tr><td>Madrid</td><td>19 June</td><td class="number">3</td><td class="number">€655.25</td></tr>
				</tbody>
			</table>
		</div>
	</div>

	<h3>Folding</h3>
	<p>Anything long that is not needed at once is folded. It opens in place.</p>
	<div class="example">
		<details>
			<summary>Quoted text</summary>
			<blockquote><p>Count me in too. Eight o'clock works for me.</p></blockquote>
		</details>
		<details open>
			<summary>Quoted text</summary>
			<blockquote><p>Count me in too. Eight o'clock works for me.</p></blockquote>
		</details>
	</div>

	<h3>A change</h3>
	<p>What is there now is struck through. What would replace it is not.</p>
	<div class="example">
		<p>Travellers: <del>3</del> <ins>4</ins></p>
	</div>

	<h2 id="patterns">Patterns</h2>
	<p>The arrangements views are assembled from.</p>

	<h3>The top of every page</h3>
	<p>The name, the main links and the one search box that finds anything. The place you are in is bold and not blue. On a phone the main links sit at the bottom of the screen, under the thumb. It is at the top of this page, and the search box is shown again here.</p>
	<div class="example">
		<Search label="Search entries, attachments, contacts and cards" action="/search" />
	</div>

	<h3>A row of links</h3>
	<div class="example">
		<Links label="Example of a row of links" links={rowOfLinks} />
	</div>

	<h3>The line under a title</h3>
	<p>Short facts about the thing above it, separated by dots. A flag is written in square brackets.</p>
	<div class="example">
		<Facts facts={underATitle} />
	</div>

	<h3>Rows</h3>
	<p>A list of entries or cards. What is unread is bold. The whole row opens what its title links to, and is shaded while a pointer is over it.</p>
	<div class="example">
		<h4 class="group">Today</h4>
		<Rows {rows} />
	</div>

	<h3>Named values</h3>
	<p>The fields of an entry and the attributes of a card. Under each value is where it came from and who decided it.</p>
	<div class="example">
		<Values>
			<Value name="Destination" change={nowhere}>
				Lisbon
				{#snippet note()}Decided by you on 20 November. small-local read Lisboa.{/snippet}
			</Value>
			<Value name="Starts" change={nowhere}>
				Friday 11 December 2026
				{#snippet note()}From <a href={nowhere}>Your booking is confirmed: Lisbon, 11 December</a>. Decided by small-local.{/snippet}
			</Value>
			<Value name="Check-in time" change={nowhere}>
				<span class="gap">Not found</span>
				{#snippet note()}Looked for in 9 entries by small-local.{/snippet}
			</Value>
		</Values>
	</div>

	<h3>Gaps</h3>
	<p>A value that was looked for and not found is a blank, as on a paper form. A value that was never looked for says so, with no blank.</p>
	<div class="example">
		<div class="scroll">
			<table>
				<thead>
					<tr><th>Card</th><th>Destination</th><th>Check-in time</th></tr>
				</thead>
				<tbody>
					<tr><td>Lisbon, 11 to 15 December</td><td>Lisbon</td><td><span class="gap">Not found</span></td></tr>
					<tr><td>Porto, 3 to 5 March</td><td>Porto</td><td>2:00pm</td></tr>
					<tr><td>Madrid, 19 to 22 June</td><td>Madrid</td><td><span class="muted">Not looked for</span></td></tr>
				</tbody>
			</table>
		</div>
	</div>

	<h3>Notices</h3>
	<p>Something the page has to tell you. The bar on the left says what kind.</p>
	<div class="example">
		<p class="note">For your information</p>
		<Notice>
			<p><strong>This card can be upgraded.</strong> It was made under version 2 of trip, and version 3 is the newest.</p>
			<div class="actions">
				<Button>Upgrade</Button>
			</div>
		</Notice>
	</div>
	<div class="example">
		<p class="note">Waiting for you to decide</p>
		<Notice kind="decide">
			<p><strong>small-local read this card's 9 entries again.</strong> 2 values would change. Nothing changes until you apply them.</p>
			<div class="scroll">
				<table>
					<thead>
						<tr><th>Attribute</th><th>Now</th><th>Would be</th></tr>
					</thead>
					<tbody>
						<tr><th>Travellers</th><td><del>3</del></td><td><ins>4</ins></td></tr>
						<tr><th>Check-in time</th><td><span class="gap">Not found</span></td><td><ins>3:00pm</ins></td></tr>
					</tbody>
				</table>
			</div>
			<div class="actions">
				<Button>Apply</Button>
				<Button>Discard</Button>
			</div>
		</Notice>
	</div>
	<div class="example">
		<p class="note">Waiting for you to decide, about something others see</p>
		<Notice kind="decide">
			<p><strong>Your reply may or may not have been sent.</strong> Example Mail stopped answering while it was being sent. If you send it again, Marta Oliveira may get it twice.</p>
			<div class="actions">
				<Button outward>Send again</Button>
				<Button>Leave it</Button>
			</div>
		</Notice>
	</div>
	<div class="example">
		<p class="note">Not working</p>
		<Notice kind="problem">
			<p><strong>Example Mail is offline.</strong> Nothing has arrived from sam@example.org since 9:50am, and nothing can be sent through it. <a href={nowhere}>Status</a></p>
		</Notice>
	</div>

	<h3>An entry in its thread</h3>
	<p>Folded to one line, or open. An entry already read starts folded.</p>
	<div class="example">
		<EntryInThread who="Tomás Ribeiro" snippet="I am in. My sister might join us for the weekend. I will know by Friday." when={{ datetime: '2026-11-25T08:03', text: 'Wed 25 Nov, 8:03am' }}>
			<p class="note">To Marta Oliveira, Inês Carvalho and you</p>
			<p>I am in. My sister might join us for the weekend. I will know by Friday.</p>
		</EntryInThread>
		<EntryInThread open who="Marta Oliveira" snippet="I can book the table for eight if everyone is in by tonight. Tomás, are you still bringing your sister?" when={{ datetime: '2026-11-28T09:42', text: 'Today, 9:42am' }}>
			<p class="note">To Tomás Ribeiro, Inês Carvalho and you</p>
			<Facts facts={onTheMessage} />
			<p>I can book the table for eight if everyone is in by tonight. Tomás, are you still bringing your sister?</p>
			<details>
				<summary>Quoted text</summary>
				<blockquote><p>Count me in too. Eight o'clock works for me.</p></blockquote>
			</details>
		</EntryInThread>
	</div>

	<h3>Buttons side by side</h3>
	<div class="example">
		<div class="actions">
			<Button>Archive</Button>
			<Button>Star</Button>
			<Button>Mark unread</Button>
			<Button>Mute</Button>
		</div>
	</div>

	<h3>Nothing to show</h3>
	<p>An empty list says so in a sentence.</p>
	<div class="example">
		<p class="empty">No entries need a reply.</p>
	</div>

	<h2 id="words">Words</h2>
	<ul>
		<li>A thing is called by the name the vision gives it: entry, card, flag, thread, source.</li>
		<li>Everything is in sentence case.</li>
		<li>A button is named by what it does: Send, Archive, Apply.</li>
		<li>A link is named by where it leads.</li>
		<li>A problem is stated as what happened and what can be done about it.</li>
		<li>Waiting is said on the button itself: Sending…</li>
		<li>A date is written in full where there is room, as Friday 11 December 2026, and short in a list, as 26 Nov.</li>
		<li>A time is written as 9:42am.</li>
		<li>A card is named by its type and its title, as Trip: Lisbon, 11 to 15 December.</li>
	</ul>
</main>

<style>
	/* A live example, set apart from the words about it. */
	.example {
		margin: 0 0 var(--space-4);
		padding: var(--space-3);
		border: 1px dashed var(--line);
	}

	.example > :global(:last-child) {
		margin-bottom: 0;
	}

	/* The same element in several states, side by side, each under its name. */
	.states {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--space-4);
	}

	.states > div > .note {
		margin-bottom: var(--space-1);
	}

	/* The five sizes of text. */
	.size-small {
		font-size: var(--text-small);
	}

	.size-body {
		font-size: var(--text-body);
	}

	.size-h3,
	.size-h2,
	.size-h1 {
		font-weight: 700;
		line-height: 1.2;
	}

	.size-h3 {
		font-size: var(--text-h3);
	}

	.size-h2 {
		font-size: var(--text-h2);
	}

	.size-h1 {
		font-size: var(--text-h1);
	}

	/* The six steps of space, each drawn as a bar of that width. */
	.bar {
		display: block;
		height: var(--space-3);
		background: var(--text);
	}

	.bar-1 {
		width: var(--space-1);
	}

	.bar-2 {
		width: var(--space-2);
	}

	.bar-3 {
		width: var(--space-3);
	}

	.bar-4 {
		width: var(--space-4);
	}

	.bar-5 {
		width: var(--space-5);
	}

	.bar-6 {
		width: var(--space-6);
	}

	/* A colour, drawn as a block of it. */
	.swatch {
		display: block;
		width: 4rem;
		height: 2rem;
		border: var(--rule);
	}

	.swatch-page {
		background: var(--page);
	}

	.swatch-text {
		background: var(--text);
	}

	.swatch-muted {
		background: var(--muted);
	}

	.swatch-line {
		background: var(--line);
	}

	.swatch-surface {
		background: var(--surface);
	}

	.swatch-link {
		background: var(--link);
	}

	.swatch-link-hover {
		background: var(--link-hover);
	}

	.swatch-problem {
		background: var(--problem);
	}

	.swatch-added {
		background: var(--added);
	}

	.swatch-mark {
		background: var(--mark);
	}

	/* The three lines. */
	.line-rule,
	.line-strong,
	.line-site {
		margin-bottom: var(--space-4);
	}

	.line-rule {
		border-top: var(--rule);
	}

	.line-strong {
		border-top: var(--rule-strong);
	}

	.line-site {
		border-top: 4px solid var(--text);
	}
</style>
