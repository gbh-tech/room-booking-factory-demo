import type { RoomStatus } from '../../shared/room-status.ts';

export interface RoomFilters {
  search: string;
  minCapacity: number;
  freeOnly: boolean;
}

export function filterRooms(rooms: RoomStatus[], f: RoomFilters): RoomStatus[] {
  const term = f.search.trim().toLowerCase();
  return rooms.filter((r) => {
    if (term && !r.name.toLowerCase().includes(term) && !`floor ${r.floor}`.includes(term)) return false;
    if (r.capacity < f.minCapacity) return false;
    if (f.freeOnly && !r.free) return false;
    return true;
  });
}

export function statusLabel(s: Pick<RoomStatus, 'free' | 'until'>): string {
  return `${s.free ? 'Free' : 'Busy'} until ${s.until}`;
}

export function nextLabel(s: Pick<RoomStatus, 'next'>): string {
  return s.next ? `Next: ${s.next.title}, ${s.next.start_time}` : 'Next: Nothing booked';
}
