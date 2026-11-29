import type { Room } from './types.ts';

export const END_OF_DAY = 'end of day';

export interface RoomStatus extends Room {
  free: boolean;
  /** 'HH:MM' or END_OF_DAY. */
  until: string;
  next: { title: string; start_time: string } | null;
}
