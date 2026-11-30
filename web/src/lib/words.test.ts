import { describe, expect, it } from 'vitest';
import {
	arrivedWhen,
	capitalised,
	count,
	day,
	dayAndTime,
	dayMonth,
	list,
	shortDate,
	shortDay,
	time,
	waitingEntries
} from './words.ts';

describe('list', () => {
	it('lists names as a sentence does', () => {
		expect(list([])).toBe('');
		expect(list(['you'])).toBe('you');
		expect(list(['Marta Oliveira', 'you'])).toBe('Marta Oliveira and you');
		expect(list(['Tomás Ribeiro', 'Inês Carvalho', 'you'])).toBe('Tomás Ribeiro, Inês Carvalho and you');
		expect(list(['A', 'B', 'C', 'D'])).toBe('A, B, C and D');
	});
});

describe('shortDay and dayAndTime', () => {
	const now = '2026-11-28T10:00';

	it('names today and yesterday', () => {
		expect(shortDay('2026-11-28T09:42', now)).toBe('Today');
		expect(shortDay('2026-11-27T09:42', now)).toBe('Yesterday');
		expect(dayAndTime('2026-11-28T09:42', now)).toBe('Today, 9:42am');
	});

	it('abbreviates an older day', () => {
		expect(shortDay('2026-11-24T19:12', now)).toBe('Tue 24 Nov');
		expect(dayAndTime('2026-11-24T19:12', now)).toBe('Tue 24 Nov, 7:12pm');
	});

	it('adds the year when it is not this year', () => {
		expect(shortDay('2025-12-31T23:10', now)).toBe('Wed 31 Dec 2025');
		expect(dayAndTime('2025-12-31T23:10', now)).toBe('Wed 31 Dec 2025, 11:10pm');
	});
});

describe('capitalised', () => {
	it('puts the first letter in capitals', () => {
		expect(capitalised('needs a reply')).toBe('Needs a reply');
		expect(capitalised('')).toBe('');
	});
});

describe('the test environment', () => {
	it('runs in a time zone behind UTC', () => {
		expect(new Date(2026, 0, 1).getTimezoneOffset()).toBeGreaterThan(0);
	});
});

describe('arrivedWhen', () => {
	it('says a time on the same day', () => {
		expect(arrivedWhen('2026-11-28T09:42', '2026-11-28T10:00')).toBe('at 9:42am');
	});

	it('says the day before', () => {
		expect(arrivedWhen('2026-11-27T18:20', '2026-11-28T10:00')).toBe('yesterday at 6:20pm');
	});

	it('names an older day in the same year', () => {
		expect(arrivedWhen('2026-11-26T18:20', '2026-11-28T10:00')).toBe('on Thursday 26 November at 6:20pm');
	});

	it('says the day before across a year boundary', () => {
		expect(arrivedWhen('2025-12-31T23:10', '2026-01-01T08:00')).toBe('yesterday at 11:10pm');
	});

	it('adds the year for an older day in another year', () => {
		expect(arrivedWhen('2025-12-31T23:10', '2026-01-02T08:00')).toBe(
			'on Wednesday 31 December 2025 at 11:10pm'
		);
	});
});

describe('waitingEntries', () => {
	it('agrees with the number', () => {
		expect(waitingEntries(3)).toBe('3 entries are waiting to be understood, and will be when it returns.');
		expect(waitingEntries(1)).toBe('1 entry is waiting to be understood, and will be when it returns.');
		expect(waitingEntries(0)).toBe('0 entries are waiting to be understood, and will be when it returns.');
	});
});

describe('time', () => {
	it('writes hours and minutes with am or pm', () => {
		expect(time('2026-11-28T09:42')).toBe('9:42am');
		expect(time('2026-11-28T12:40')).toBe('12:40pm');
		expect(time('2026-11-28T00:05')).toBe('12:05am');
		expect(time('2026-11-28T18:20')).toBe('6:20pm');
		expect(time('2026-11-28T11:00')).toBe('11:00am');
	});
});

describe('day', () => {
	const now = '2026-11-28T10:00';

	it('names the same day Today', () => {
		expect(day('2026-11-28T00:01', now)).toBe('Today');
	});

	it('names the day before Yesterday', () => {
		expect(day('2026-11-27T18:20', now)).toBe('Yesterday');
	});

	it('writes an earlier day out', () => {
		expect(day('2026-11-26T16:31', now)).toBe('Thursday 26 November');
	});

	it('adds the year when it differs from the year of now', () => {
		expect(day('2025-12-31T10:00', now)).toBe('Wednesday 31 December 2025');
	});

	it('finds yesterday across a month boundary', () => {
		expect(day('2026-11-30T23:10', '2026-12-01T08:00')).toBe('Yesterday');
	});

	it('finds yesterday across a year boundary', () => {
		expect(day('2025-12-31T23:10', '2026-01-01T08:00')).toBe('Yesterday');
	});
});

describe('dayMonth', () => {
	const now = '2026-11-28T10:00';

	it('writes the day and the month', () => {
		expect(dayMonth('2026-11-20T18:05', now)).toBe('20 November');
		expect(dayMonth('2026-11-28T09:42', now)).toBe('28 November');
		expect(dayMonth('2026-01-05T09:42', now)).toBe('5 January');
	});

	it('adds the year when it differs from the year of now', () => {
		expect(dayMonth('2025-11-20T18:05', now)).toBe('20 November 2025');
	});
});

describe('shortDate', () => {
	const now = '2026-11-28T10:00';

	it('gives the time for today', () => {
		expect(shortDate('2026-11-28T09:42', now)).toBe('9:42am');
	});

	it('gives the day and a short month for another day this year', () => {
		expect(shortDate('2026-11-26T16:31', now)).toBe('26 Nov');
		expect(shortDate('2026-11-27T23:59', now)).toBe('27 Nov');
	});

	it('adds the year when it differs from the year of now', () => {
		expect(shortDate('2025-11-26T16:31', now)).toBe('26 Nov 2025');
	});
});

describe('count', () => {
	it('uses the singular for one and the plural otherwise', () => {
		expect(count(1, 'entry', 'entries')).toBe('1 entry');
		expect(count(3, 'entry', 'entries')).toBe('3 entries');
		expect(count(0, 'entry', 'entries')).toBe('0 entries');
	});
});
