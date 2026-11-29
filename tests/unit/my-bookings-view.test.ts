import { describe, expect, it } from 'vitest';
import type { BookingView } from '../../src/shared/types.ts';
import {
  bannerText,
  cancelLabel,
  dayLabel,
  emptyHtml,
  escapeHtml,
  formatTime,
  parseTab,
  peopleLabel,
  rowHtml,
  startsInMinutes,
  timeRange,
} from '../../src/web/pages/my-bookings-view.ts';

const NOW = new Date(2026, 11, 1, 10, 40);

function booking(over: Partial<BookingView> = {}): BookingView {
  return {
    id: 7,
    room_id: 1,
    room_name: 'Lighthouse',
    title: 'Sprint planning',
    date: '2026-12-02',
    start_time: '09:30',
    end_time: '11:00',
    attendees: 14,
    notes: null,
    mine: true,
    ...over,
  };
}

describe('formatting', () => {
  it('formats times, ranges and people', () => {
    expect(formatTime('09:30')).toBe('9:30');
    expect(formatTime('15:00')).toBe('15:00');
    expect(timeRange(booking())).toBe('9:30–11:00');
    expect(peopleLabel(1)).toBe('1 person');
    expect(peopleLabel(2)).toBe('2 people');
  });

  it('parseTab returns past only for tab=past', () => {
    expect(parseTab(new URLSearchParams('tab=past'))).toBe('past');
    expect(parseTab(new URLSearchParams('tab=other'))).toBe('upcoming');
    expect(parseTab(new URLSearchParams(''))).toBe('upcoming');
  });

  it('escapes HTML', () => {
    expect(escapeHtml('<a href="x">&\'</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  });
});

describe('rows', () => {
  it('AC-RMUAPB-05: row shows date block, title, time · room · people', () => {
    const html = rowHtml(booking(), 'upcoming', NOW);
    expect(html).toContain('<div class="mb-month">Dec</div><div class="mb-day">2</div>');
    expect(html).toContain('Sprint planning');
    expect(html).toContain('9:30–11:00 · Lighthouse · 14 people');
    expect(html).toContain('Cancel booking</button>');
  });

  it('AC-RMUAPB-06: starts-in tag boundaries', () => {
    const at = (start: string) => rowHtml(booking({ date: '2026-12-01', start_time: start }), 'upcoming', NOW);
    expect(at('11:10')).toContain('Starts in 30 min');
    expect(at('11:11')).not.toContain('Starts in');
    expect(at('10:40')).not.toContain('Starts in');
    expect(at('10:00')).not.toContain('Starts in');
    expect(startsInMinutes(booking({ date: '2026-12-01', start_time: '10:41' }), NOW)).toBe(1);
  });

  it('AC-RMUAPB-09: past rows have no cancel button', () => {
    const html = rowHtml(booking({ date: '2026-12-01', start_time: '11:10' }), 'past', NOW);
    expect(html).not.toContain('Cancel booking');
    expect(html).not.toContain('Starts in');
    expect(html).toContain('Sprint planning');
  });

  it('labels the cancel button with title, day and time', () => {
    const b = booking({ title: 'Phone screen', date: '2026-12-04', start_time: '15:00' });
    expect(cancelLabel(b, NOW)).toBe('Cancel booking: Phone screen, Fri 4 Dec, 15:00');
    expect(rowHtml(b, 'upcoming', NOW)).toContain('aria-label="Cancel booking: Phone screen, Fri 4 Dec, 15:00"');
  });

  it('escapes the title in a row', () => {
    expect(rowHtml(booking({ title: '<b>x</b>' }), 'upcoming', NOW)).not.toContain('<b>x</b>');
  });
});

describe('empty states', () => {
  it('AC-RMUAPB-10: empty upcoming links to #/book', () => {
    const html = emptyHtml('upcoming');
    expect(html).toContain('No upcoming bookings.');
    expect(html).toContain('<a href="#/book">Book a room</a>');
  });

  it('shows the empty past text', () => {
    expect(emptyHtml('past')).toContain('No past bookings.');
  });
});

describe('day labels', () => {
  it('AC-STBCB-03: dayLabel today / tomorrow / Fri 4 Dec', () => {
    expect(dayLabel('2026-12-01', NOW)).toBe('today');
    expect(dayLabel('2026-12-02', NOW)).toBe('tomorrow');
    expect(dayLabel('2026-12-04', NOW)).toBe('Fri 4 Dec');
    const b = booking({ title: 'Design crit', room_name: 'Atlas', date: '2026-12-01', start_time: '10:00', end_time: '11:00' });
    expect(bannerText(b, NOW)).toBe('Booked: Design crit in Atlas, today 10:00–11:00.');
  });
});
