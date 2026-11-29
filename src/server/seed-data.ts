export interface SeedRoom {
  id: number;
  name: string;
  floor: number;
  capacity: number;
  equipment: string[];
}

export interface SeedBooking {
  room: string;
  title: string;
  start: string;
  end: string;
  attendees: number;
  notes: string | null;
  user_id: number;
  /** Day offsets from today on which this booking exists. */
  days: number[];
}

export const SEED_ROOMS: SeedRoom[] = [
  { id: 1, name: 'Atlas', floor: 2, capacity: 8, equipment: ['TV screen', 'Whiteboard'] },
  { id: 2, name: 'Harbor', floor: 2, capacity: 4, equipment: ['Phone', 'Whiteboard'] },
  { id: 3, name: 'Summit', floor: 3, capacity: 12, equipment: ['Video call', 'TV screen'] },
  { id: 4, name: 'Cove', floor: 1, capacity: 2, equipment: ['Phone'] },
  { id: 5, name: 'Orchard', floor: 3, capacity: 6, equipment: ['Whiteboard'] },
  { id: 6, name: 'Lighthouse', floor: 4, capacity: 20, equipment: ['Video call', 'Projector', 'Catering'] },
];

// User 1 is the current user. Today (offset 0) gets all of the schedule mockup bookings;
// later days get rotating subsets at the same times. Summit stays free 12:30-13:30 today.
export const SEED_BOOKINGS: SeedBooking[] = [
  { room: 'Atlas', title: 'Standup', start: '09:00', end: '09:30', attendees: 6, notes: null, user_id: 2, days: [0, 1, 3] },
  { room: 'Atlas', title: 'Design crit', start: '10:00', end: '11:00', attendees: 5, notes: 'Bring mockups', user_id: 1, days: [0, 1] },
  { room: 'Atlas', title: 'Sprint review', start: '11:00', end: '12:30', attendees: 8, notes: null, user_id: 3, days: [0, 2] },
  { room: 'Harbor', title: '1:1 Ana / Luis', start: '08:30', end: '09:00', attendees: 2, notes: null, user_id: 4, days: [0, 3] },
  { room: 'Harbor', title: 'Interview', start: '13:00', end: '14:00', attendees: 3, notes: 'Candidate arrives 12:50', user_id: 2, days: [0, 2] },
  { room: 'Summit', title: 'Client call', start: '09:00', end: '10:00', attendees: 6, notes: null, user_id: 5, days: [0, 1, 3] },
  { room: 'Summit', title: 'All-hands prep', start: '14:30', end: '16:00', attendees: 10, notes: null, user_id: 3, days: [0, 2] },
  { room: 'Cove', title: 'Focus time', start: '10:00', end: '10:45', attendees: 1, notes: null, user_id: 4, days: [0, 1, 3] },
  { room: 'Cove', title: 'Phone screen', start: '15:00', end: '15:30', attendees: 2, notes: null, user_id: 1, days: [0, 2, 3] },
  { room: 'Lighthouse', title: 'Quarterly planning', start: '08:00', end: '12:00', attendees: 16, notes: 'Catering ordered', user_id: 2, days: [0, 3] },
  { room: 'Lighthouse', title: 'Board sync', start: '12:00', end: '13:00', attendees: 9, notes: null, user_id: 5, days: [0, 1] },
  { room: 'Lighthouse', title: 'Training', start: '15:00', end: '17:00', attendees: 18, notes: null, user_id: 3, days: [0, 2] },
  { room: 'Lighthouse', title: 'Sprint planning', start: '09:30', end: '11:00', attendees: 14, notes: null, user_id: 1, days: [1] },
];
