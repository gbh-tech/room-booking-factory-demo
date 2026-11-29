export interface Room {
  id: number;
  name: string;
  floor: number;
  capacity: number;
  equipment: string[];
}

export interface BookingView {
  id: number;
  room_id: number;
  room_name: string;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  attendees: number;
  notes: string | null;
  mine: boolean;
}

export interface Health {
  status: 'ok';
  /** Local ISO date-time without offset, e.g. 2026-12-01T10:40:00. */
  now: string;
}
