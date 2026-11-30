import { parse } from 'svelte/compiler';

/** The component that draws each tag, for a view that is not to write the tag itself. */
export const tags: Record<string, string> = {
	button: 'Button',
	nav: 'Links',
	dl: 'Values and Value',
	dt: 'Values and Value',
	dd: 'Values and Value',
	fieldset: 'Choices and Choice',
	legend: 'Choices and Choice'
};

/** The component that draws each class, for a view that is not to write the class itself. */
export const classes: Record<string, string> = {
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

// A node of Svelte's parse, or of the JavaScript inside it. Every one has a string `type`.
type Node = { type: string; [key: string]: unknown };

const isNode = (value: unknown): value is Node =>
	typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

/** The nodes directly inside a node, whatever the kind of node. */
function children(node: Node): Node[] {
	const found: Node[] = [];
	for (const value of Object.values(node)) {
		if (Array.isArray(value)) found.push(...value.filter(isNode));
		else if (isNode(value)) found.push(value);
	}
	return found;
}

const split = (text: string) => text.split(/\s+/).filter(Boolean);

/**
 * The words an expression writes out: its strings, the fixed parts of its templates and the
 * keys of its objects. Words that are only tested or compared are left out.
 */
function written(node: Node | null | undefined): string[] {
	if (!node) return [];
	switch (node.type) {
		case 'Literal':
			return typeof node.value === 'string' ? split(node.value) : [];
		case 'TemplateLiteral':
			return [
				...(node.quasis as { value: { cooked: string | null } }[]).flatMap((quasi) =>
					split(quasi.value.cooked ?? '')
				),
				...(node.expressions as Node[]).flatMap(written)
			];
		case 'ObjectExpression':
			return (node.properties as Node[]).flatMap((property) => {
				if (property.type === 'SpreadElement') return written(property.argument as Node);
				const key = property.key as Node;
				return key.type === 'Identifier' && !property.computed ? [key.name as string] : written(key);
			});
		case 'ConditionalExpression':
			return [...written(node.consequent as Node), ...written(node.alternate as Node)];
		case 'LogicalExpression':
			// The left of `&&` is a test. Either side of `||` or `??` can be the value.
			return node.operator === '&&'
				? written(node.right as Node)
				: [...written(node.left as Node), ...written(node.right as Node)];
		case 'BinaryExpression':
			return node.operator === '+'
				? [...written(node.left as Node), ...written(node.right as Node)]
				: [];
		case 'MemberExpression':
			return written(node.object as Node);
		case 'UnaryExpression':
		case 'Identifier':
			return [];
		default:
			return children(node).flatMap(written);
	}
}

/** The words an attribute's value writes out. A value of `true` writes none. */
function valueWords(value: unknown): string[] {
	if (value === true || value === undefined) return [];
	const parts = (Array.isArray(value) ? value : [value]) as Node[];
	return parts.flatMap((part) =>
		part.type === 'Text' ? split(part.data as string) : written(part.expression as Node)
	);
}

/** What a source writes by hand that a component of the design language draws. */
export function offences(path: string, source: string): string[] {
	const found: string[] = [];
	const { fragment } = parse(source, { modern: true });

	function visit(node: Node) {
		if (Array.isArray(node.attributes)) {
			const attributes = node.attributes as Node[];
			const name = node.name as string;
			if (node.type === 'RegularElement' && Object.hasOwn(tags, name)) {
				found.push(`${path} writes <${name}; use ${tags[name]}`);
			}
			if (node.type === 'SvelteElement') {
				for (const word of written(node.tag as Node)) {
					if (Object.hasOwn(tags, word)) found.push(`${path} writes <${word}; use ${tags[word]}`);
				}
			}
			for (const attribute of attributes) {
				if (attribute.type === 'ClassDirective') {
					const className = attribute.name as string;
					if (Object.hasOwn(classes, className)) {
						found.push(`${path} writes the class ${className}; use ${classes[className]}`);
					}
					continue;
				}
				if (attribute.type !== 'Attribute') continue;
				const words = valueWords(attribute.value);
				if (attribute.name === 'type' && node.type === 'RegularElement' && name === 'input') {
					for (const word of words) {
						if (word === 'radio' || word === 'checkbox') {
							found.push(`${path} writes a ${word}; use Choices and Choice`);
						} else if (['submit', 'button', 'reset', 'image'].includes(word)) {
							found.push(`${path} writes an input of type ${word}; use Button`);
						}
					}
				}
				if (attribute.name === 'role') {
					for (const word of words) {
						if (word === 'button') found.push(`${path} writes role button; use Button`);
					}
				}
				if (attribute.name === 'class') {
					for (const word of words) {
						if (Object.hasOwn(classes, word)) {
							found.push(`${path} writes the class ${word}; use ${classes[word]}`);
						}
					}
				}
			}
		}
		for (const child of children(node)) visit(child);
	}

	visit(fragment as unknown as Node);
	return found;
}
