// How the interface writes times, days and counts. A string such as 2026-11-28T09:42 is local
// time, read without any time zone.

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const months = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

function parts(at: string) {
	const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(at);
	if (!m) throw new Error(`Not a local time: ${at}`);
	return {
		year: Number(m[1]),
		month: Number(m[2]),
		day: Number(m[3]),
		hour: Number(m[4]),
		minute: Number(m[5])
	};
}

/** The calendar day of a time, as a date at midnight built from its parts. */
function calendarDay(at: string): Date {
	const p = parts(at);
	return new Date(p.year, p.month - 1, p.day);
}

/** 2026-11-28T09:42 gives 9:42am. */
export function time(at: string): string {
	const { hour, minute } = parts(at);
	const hours = hour % 12 === 0 ? 12 : hour % 12;
	return `${hours}:${String(minute).padStart(2, '0')}${hour < 12 ? 'am' : 'pm'}`;
}

/** Today, Yesterday, or the weekday, day and month, with the year when it is not this year. */
export function day(at: string, now: string): string {
	const d = calendarDay(at);
	const n = calendarDay(now);
	if (d.getTime() === n.getTime()) return 'Today';
	const before = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
	if (d.getTime() === before.getTime()) return 'Yesterday';
	const written = `${weekdays[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
	return d.getFullYear() === n.getFullYear() ? written : `${written} ${d.getFullYear()}`;
}

/** count(1, 'entry', 'entries') gives 1 entry; any other number gives the plural. */
export function count(n: number, one: string, many: string): string {
	return `${n} ${n === 1 ? one : many}`;
}

/** Names as a sentence lists them: A, B and C. */
export function list(names: string[]): string {
	if (names.length < 2) return names.join('');
	return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Today, Yesterday, or Tue 24 Nov, with the year when it is not the year of now. */
export function shortDay(at: string, now: string): string {
	const name = day(at, now);
	if (name === 'Today' || name === 'Yesterday') return name;
	const [weekday, date, month, year] = name.split(' ');
	return [weekday.slice(0, 3), date, month.slice(0, 3), year].filter(Boolean).join(' ');
}

/** shortDay, a comma and the time: Tue 24 Nov, 7:12pm. */
export function dayAndTime(at: string, now: string): string {
	return `${shortDay(at, now)}, ${time(at)}`;
}

/** The first letter in capitals. */
export function capitalised(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** When something arrived, as a sentence says it. */
export function arrivedWhen(at: string, now: string): string {
	const name = day(at, now);
	if (name === 'Today') return `at ${time(at)}`;
	if (name === 'Yesterday') return `yesterday at ${time(at)}`;
	return `on ${name} at ${time(at)}`;
}

/** 20 November, with the year when it is not the year of now: 20 November 2025. */
export function dayMonth(at: string, now: string): string {
	const d = parts(at);
	const written = `${d.day} ${months[d.month - 1]}`;
	return d.year === parts(now).year ? written : `${written} ${d.year}`;
}

/** The time when it is on the day of now; otherwise 26 Nov, with the year when it is not this year. */
export function shortDate(at: string, now: string): string {
	if (calendarDay(at).getTime() === calendarDay(now).getTime()) return time(at);
	const d = parts(at);
	const written = `${d.day} ${months[d.month - 1].slice(0, 3)}`;
	return d.year === parts(now).year ? written : `${written} ${d.year}`;
}

/** How many entries wait on a model that cannot be reached. */
export function waitingEntries(n: number): string {
	return `${count(n, 'entry', 'entries')} ${n === 1 ? 'is' : 'are'} waiting to be understood, and will be when it returns.`;
}
