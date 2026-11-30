/**
 * Whether a click is a repeat. A click's `detail` is 1 for a single click, 2 for the second
 * click of a double click (3 for the third), and 0 when it comes from the keyboard.
 */
export function repeated(clicks: number): boolean {
	return clicks > 1;
}
