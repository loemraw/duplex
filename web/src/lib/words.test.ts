import { describe, expect, it } from 'vitest';
import { arrivedWhen, count, day, time, waitingEntries } from './words.ts';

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

describe('count', () => {
	it('uses the singular for one and the plural otherwise', () => {
		expect(count(1, 'entry', 'entries')).toBe('1 entry');
		expect(count(3, 'entry', 'entries')).toBe('3 entries');
		expect(count(0, 'entry', 'entries')).toBe('0 entries');
	});
});
