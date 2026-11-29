import { describe, expect, it } from 'vitest';
import type { RoomStatus } from '../../src/shared/room-status.ts';
import { filterRooms, nextLabel, statusLabel } from '../../src/web/pages/rooms-filter.ts';

const room = (
  id: number,
  name: string,
  floor: number,
  capacity: number,
  free: boolean,
  until: string,
  next: RoomStatus['next'],
): RoomStatus => ({ id, name, floor, capacity, equipment: [], free, until, next });

const rooms: RoomStatus[] = [
  room(1, 'Atlas', 2, 8, false, '12:30', { title: 'Sprint review', start_time: '11:00' }),
  room(2, 'Harbor', 2, 4, true, '13:00', { title: 'Interview', start_time: '13:00' }),
  room(3, 'Summit', 3, 12, true, '14:30', { title: 'All-hands prep', start_time: '14:30' }),
  room(4, 'Cove', 1, 2, false, '10:45', { title: 'Phone screen', start_time: '15:00' }),
  room(5, 'Orchard', 3, 6, true, 'end of day', null),
  room(6, 'Lighthouse', 4, 20, false, '13:00', { title: 'Training', start_time: '15:00' }),
];

const any = { search: '', minCapacity: 0, freeOnly: false };
const names = (f: Partial<typeof any>) => filterRooms(rooms, { ...any, ...f }).map((r) => r.name);

describe('filterRooms', () => {
  it('AC-FR-01 search matches room name case-insensitively', () => {
    expect(names({ search: ' harb ' })).toEqual(['Harbor']);
  });

  it('AC-FR-02 search matches floor', () => {
    expect(names({ search: '3' })).toEqual(['Summit', 'Orchard']);
    expect(names({ search: 'floor 3' })).toEqual(['Summit', 'Orchard']);
  });

  it('AC-FR-03 minimum capacity 6+', () => {
    expect(names({ minCapacity: 6 })).toEqual(['Atlas', 'Summit', 'Orchard', 'Lighthouse']);
  });

  it('AC-FR-04 minimum capacity 12+', () => {
    expect(names({ minCapacity: 12 })).toEqual(['Summit', 'Lighthouse']);
  });

  it('AC-FR-06 filters combine', () => {
    expect(names({ minCapacity: 6, freeOnly: true })).toEqual(['Summit', 'Orchard']);
  });
});

describe('labels', () => {
  it('AC-BRAAG-03 status labels', () => {
    expect(statusLabel(rooms[1])).toBe('Free until 13:00');
    expect(statusLabel(rooms[0])).toBe('Busy until 12:30');
  });

  it('AC-BRAAG-04 nothing booked', () => {
    expect(statusLabel(rooms[4])).toBe('Free until end of day');
    expect(nextLabel(rooms[4])).toBe('Next: Nothing booked');
  });

  it('AC-BRAAG-06 next booking line', () => {
    expect(nextLabel(rooms[1])).toBe('Next: Interview, 13:00');
  });
});
