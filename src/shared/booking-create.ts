import type { Room } from './types.ts';

export interface CreateBookingInput {
  room_id: number;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  notes?: string | null;
}

export type BookingField = keyof CreateBookingInput;

export interface ValidationErrorBody {
  error: string;
  fields: Partial<Record<BookingField, string>>;
}

export interface ConflictBody {
  error: string;
  conflict: { id: number; title: string; start_time: string; end_time: string };
  free_rooms: Room[];
}
