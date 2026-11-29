import { describe, expect, it } from 'vitest';
import { findConflict, findFreeRooms, overlaps } from '../../src/server/services/overlap.ts';

const s = (start_time: string, end_time: string) => ({ start_time, end_time });
const booked = s('11:00', '12:30');

describe('overlaps', () => {
  it('AC-ADB-01: inside, partial and containing overlap; touching does not', () => {
    expect(overlaps(booked, s('11:30', '12:00'))).toBe(true); // inside
    expect(overlaps(booked, s('12:00', '13:00'))).toBe(true); // partial end
    expect(overlaps(booked, s('10:00', '11:15'))).toBe(true); // partial start
    expect(overlaps(booked, s('10:30', '13:00'))).toBe(true); // containing
    expect(overlaps(booked, s('11:00', '12:30'))).toBe(true); // identical
    expect(overlaps(booked, s('12:30', '13:30'))).toBe(false); // touching after
    expect(overlaps(booked, s('10:00', '11:00'))).toBe(false); // touching before
  });
});

describe('findConflict', () => {
  it('AC-ADB-01: returns the overlapping booking with the earliest start, or null', () => {
    const list = [
      { id: 2, ...s('12:00', '13:00') },
      { id: 1, ...s('11:00', '12:30') },
      { id: 3, ...s('15:00', '16:00') },
    ];
    expect(findConflict(list, s('11:30', '12:15'))?.id).toBe(1);
    expect(findConflict(list, s('13:00', '15:00'))).toBeNull();
  });
});

describe('findFreeRooms', () => {
  const rooms = [
    { id: 1, capacity: 8 },
    { id: 2, capacity: 4 },
    { id: 3, capacity: 12 },
    { id: 5, capacity: 6 },
  ];
  const day = [
    { room_id: 1, ...s('11:00', '12:30') },
    { room_id: 5, ...s('13:00', '14:00') },
  ];

  it('AC-ADB-03: keeps rooms with enough capacity that are free, in input order, excluding the requested room', () => {
    expect(findFreeRooms(rooms, day, s('11:00', '12:00'), 6, 1).map((r) => r.id)).toEqual([3, 5]);
  });

  it('AC-ADB-03: leaves out a room with an overlapping booking', () => {
    expect(findFreeRooms(rooms, day, s('13:30', '14:30'), 2, 1).map((r) => r.id)).toEqual([2, 3]);
  });

  it('AC-ADB-03: a room that only touches the slot is free', () => {
    expect(findFreeRooms(rooms, day, s('14:00', '15:00'), 6, 1).map((r) => r.id)).toEqual([3, 5]);
  });
});
