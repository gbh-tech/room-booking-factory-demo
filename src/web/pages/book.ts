import type { BookingField, ConflictBody } from '../../shared/booking-create.ts';
import type { BookingView, Room } from '../../shared/types.ts';
import { findConflict, findFreeRooms } from '../../server/services/overlap.ts';
import { getBookings, getRooms, getServerNow } from '../api.ts';
import { postBooking } from '../book/api.ts';
import { conflictText, formatTime, formFromQuery } from '../book/model.ts';
import '../styles/book.css';

const OPEN = '08:00';
const CLOSE = '18:00';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const FIELD_NAMES: Record<BookingField, true> = {
  room_id: true,
  title: true,
  date: true,
  start_time: true,
  end_time: true,
  attendees: true,
  notes: true,
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function dayLabel(date: string, today: string): string {
  if (date === today) return 'Today';
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAYS[dt.getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

function fieldHtml(label: string, input: string, field: BookingField, hint = ''): string {
  return `<div class="field"><label>${label}${hint}${input}</label><p class="field-error" id="${field}-error" hidden></p></div>`;
}

export async function render(container: HTMLElement, params: URLSearchParams): Promise<void> {
  const [rooms, nowDate] = await Promise.all([getRooms(), getServerNow()]);
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${nowDate.getFullYear()}-${pad(nowDate.getMonth() + 1)}-${pad(nowDate.getDate())}`;
  const init = formFromQuery(params, rooms, today);

  container.innerHTML = `
    <div class="book-page">
      <div>
        <a class="back-link" href="#/rooms">← Back to rooms</a>
        <h1 class="page-title book-title">Book a room</h1>
      </div>
      <div class="book-layout">
        <form class="card book-form" novalidate>
          ${fieldHtml('Meeting title', '<input type="text" id="title" name="title" autocomplete="off">', 'title')}
          <div class="book-grid">
            ${fieldHtml(
              'Room',
              `<select id="room_id" name="room_id">${rooms
                .map((r) => `<option value="${r.id}">${esc(r.name)} · ${r.capacity} people</option>`)
                .join('')}</select>`,
              'room_id',
            )}
            ${fieldHtml('Date', '<input type="date" id="date" name="date">', 'date')}
            ${fieldHtml('Start', '<input type="time" id="start_time" name="start_time" step="900">', 'start_time')}
            ${fieldHtml('End', '<input type="time" id="end_time" name="end_time" step="900">', 'end_time')}
          </div>
          <div id="conflict-slot"></div>
          ${fieldHtml('Number of people', '<input type="number" id="attendees" name="attendees" min="1" class="narrow">', 'attendees')}
          ${fieldHtml(
            'Notes',
            '<textarea id="notes" name="notes" rows="3" placeholder="Anything the room should have ready"></textarea>',
            'notes',
            ' <span class="hint">Optional</span>',
          )}
          <div class="form-actions">
            <a class="btn btn-secondary" href="#/rooms">Cancel</a>
            <button type="submit" class="btn btn-primary" id="confirm">Confirm booking</button>
          </div>
        </form>
        <aside class="card room-panel" id="room-panel"></aside>
      </div>
    </div>`;

  const form = container.querySelector<HTMLFormElement>('form')!;
  const input = (f: BookingField) => form.querySelector<HTMLInputElement>(`#${f}`)!;
  const confirm = form.querySelector<HTMLButtonElement>('#confirm')!;
  const slot = form.querySelector<HTMLElement>('#conflict-slot')!;
  const panel = container.querySelector<HTMLElement>('#room-panel')!;

  input('room_id').value = String(init.roomId);
  input('date').value = init.date;
  input('start_time').value = init.start;
  input('end_time').value = init.end;
  input('attendees').value = String(init.attendees);

  let panelBookings: BookingView[] | null = null;
  let dayBookings: BookingView[] | null = null;
  let panelSeq = 0;
  let daySeq = 0;
  let conflictId: number | null = null;
  let submitting = false;

  const roomId = () => Number(input('room_id').value);
  const currentRoom = (): Room | undefined => rooms.find((r) => r.id === roomId());

  function setDescribed(field: BookingField, ids: string[]): void {
    const el = input(field);
    if (ids.length > 0) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  }

  const messages: Partial<Record<BookingField, string>> = {};

  /** Syncs a field's error text, aria-invalid and aria-describedby from the server message and the conflict. */
  function syncField(field: BookingField): void {
    const p = form.querySelector<HTMLElement>(`#${field}-error`)!;
    const el = input(field);
    const message = messages[field];
    const inConflict = (field === 'start_time' || field === 'end_time') && conflictId !== null;
    const ids: string[] = [];
    if (inConflict) ids.push('conflict');
    if (message) ids.push(`${field}-error`);
    p.textContent = message ?? '';
    p.hidden = !message;
    if (message || inConflict) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    if (ids.length > 0) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  }

  function renderPanel(): void {
    const room = currentRoom();
    if (!room) return;
    const date = input('date').value;
    const heading = date === today ? 'Today' : /^\d{4}-\d{2}-\d{2}$/.test(date) ? dayLabel(date, today) : 'This day';
    const equipment = room.equipment.length > 0 ? ` · ${esc(room.equipment.join(', '))}` : '';
    let rows = '';
    if (panelBookings === null) {
      rows = '<li class="panel-note">Loading…</li>';
    } else if (panelBookings.length === 0) {
      rows = `<li class="panel-row panel-free"><span>No bookings — free ${formatTime(OPEN)}–${formatTime(CLOSE)}</span></li>`;
    } else {
      rows = panelBookings
        .map(
          (b) =>
            `<li class="panel-row${b.id === conflictId ? ' is-conflict' : ''}" data-id="${b.id}"><span>${formatTime(b.start_time)}–${formatTime(b.end_time)}</span><span class="panel-title">${esc(b.title)}</span></li>`,
        )
        .join('');
      const last = panelBookings.reduce((m, b) => (b.end_time > m ? b.end_time : m), '');
      if (last < CLOSE) {
        rows += `<li class="panel-row panel-free"><span>${formatTime(last)}–${formatTime(CLOSE)}</span><span>Free</span></li>`;
      }
    }
    panel.innerHTML = `
      <div>
        <h2 class="panel-room">${esc(room.name)}</h2>
        <p class="panel-meta">Floor ${room.floor} · ${room.capacity} people${equipment}</p>
      </div>
      <div>
        <h3 class="panel-heading">${esc(heading)} in ${esc(room.name)}</h3>
        <ul class="panel-list">${rows}</ul>
      </div>`;
  }

  function clearConflict(): void {
    conflictId = null;
    slot.innerHTML = '';
    confirm.disabled = false;
    syncField('start_time');
    syncField('end_time');
    panel.querySelector('.is-conflict')?.classList.remove('is-conflict');
  }

  function applyConflict(conflict: ConflictBody['conflict'], freeRooms: Room[]): void {
    const room = currentRoom();
    const text = conflictText(room?.name ?? '', conflict, freeRooms);
    conflictId = conflict.id;
    slot.innerHTML = `<div id="conflict" role="alert" class="conflict">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.8" fill="none"></circle><path d="M10 6v5M10 14h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>
      <div><div class="conflict-title">${esc(text.title)}</div><div class="conflict-body">${esc(text.body)}</div></div>
    </div>`;
    confirm.disabled = true;
    syncField('start_time');
    syncField('end_time');
    panel.querySelectorAll('.panel-row').forEach((li) => {
      li.classList.toggle('is-conflict', (li as HTMLElement).dataset.id === String(conflict.id));
    });
  }

  function checkConflict(): void {
    const start = input('start_time').value;
    const end = input('end_time').value;
    const room = currentRoom();
    if (!panelBookings) return; // panel reloading: keep the shown conflict until it settles
    const found =
      room && start && end && start < end
        ? findConflict(panelBookings, { start_time: start, end_time: end })
        : null;
    if (!found || !room) {
      clearConflict();
      return;
    }
    const attendees = Number(input('attendees').value) || 1;
    const free = dayBookings
      ? findFreeRooms(rooms, dayBookings, { start_time: start, end_time: end }, attendees, room.id)
      : [];
    applyConflict(found, free);
  }

  async function loadPanel(): Promise<void> {
    const seq = ++panelSeq;
    panelBookings = null;
    renderPanel();
    const date = input('date').value;
    const id = roomId();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    try {
      const list = await getBookings(date, id);
      if (seq !== panelSeq) return;
      panelBookings = list;
    } catch {
      if (seq !== panelSeq) return;
      panelBookings = [];
    }
    renderPanel();
    checkConflict();
  }

  async function loadDay(): Promise<void> {
    const seq = ++daySeq;
    dayBookings = null;
    const date = input('date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    try {
      const list = await getBookings(date);
      if (seq !== daySeq) return;
      dayBookings = list;
    } catch {
      return;
    }
    checkConflict();
  }

  form.addEventListener('input', (e) => {
    const id = (e.target as HTMLElement).id as BookingField;
    if (!(id in FIELD_NAMES)) return;
    delete messages[id];
    syncField(id);
    if (id === 'room_id') void loadPanel();
    else if (id === 'date') {
      void loadPanel();
      void loadDay();
    } else checkConflict();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting || confirm.disabled) return;
    submitting = true;
    const notes = input('notes').value;
    try {
      const result = await postBooking({
        room_id: roomId(),
        title: input('title').value,
        date: input('date').value,
        start_time: input('start_time').value,
        end_time: input('end_time').value,
        attendees: Number(input('attendees').value),
        notes: notes === '' ? null : notes,
      });
      if (result.kind === 'created') {
        location.hash = `#/my-bookings?booked=${result.booking.id}`;
      } else if (result.kind === 'invalid') {
        for (const f of Object.keys(FIELD_NAMES) as BookingField[]) {
          if (result.body.fields[f]) messages[f] = result.body.fields[f];
          else delete messages[f];
          syncField(f);
        }
      } else {
        applyConflict(result.body.conflict, result.body.free_rooms);
        void loadPanel();
        void loadDay();
      }
    } finally {
      submitting = false;
    }
  });

  renderPanel();
  void loadPanel();
  void loadDay();
}
