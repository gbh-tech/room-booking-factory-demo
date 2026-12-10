import { getBookings, getRooms, getServerNow } from '../api.ts';
import {
  addDays,
  blockPosition,
  formatClock,
  formatDayLabel,
  isValidDate,
  nowPercent,
  timeAtFraction,
  toDateString,
  toTimeString,
} from '../schedule-time.ts';
import { blockLabel, detailRows } from './schedule-details.ts';
import type { BookingView, Room } from '../../shared/types.ts';
import '../styles/schedule.css';

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function chevron(path: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', path);
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '2');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.append(p);
  return svg;
}

function goTo(date: string): void {
  location.hash = `#/schedule?date=${date}`;
}

function hashDate(): string | null {
  const q = location.hash.indexOf('?');
  return q === -1 ? null : new URLSearchParams(location.hash.slice(q + 1)).get('date');
}

function toolbar(date: string, today: string | null): HTMLElement {
  const bar = el('div', 'schedule-toolbar');
  bar.append(el('h1', 'page-title', 'Schedule'));
  const nav = el('div', 'schedule-nav');

  const prev = el('button', 'btn btn-secondary btn-icon');
  prev.type = 'button';
  prev.setAttribute('aria-label', 'Previous day');
  prev.append(chevron('M10 3L5 8l5 5'));
  prev.addEventListener('click', () => goTo(addDays(date, -1)));

  const todayBtn = el('button', 'btn btn-secondary', 'Today');
  todayBtn.type = 'button';
  todayBtn.addEventListener('click', () => goTo(today ?? date));

  const next = el('button', 'btn btn-secondary btn-icon');
  next.type = 'button';
  next.setAttribute('aria-label', 'Next day');
  next.append(chevron('M6 3l5 5-5 5'));
  next.addEventListener('click', () => goTo(addDays(date, 1)));

  nav.append(prev, todayBtn, next, el('span', 'schedule-date', formatDayLabel(date)));
  bar.append(nav);
  return bar;
}

type OpenDetails = (b: BookingView, opener: HTMLElement) => void;

function block(b: BookingView, openDetails: OpenDetails): HTMLElement {
  const { left, width } = blockPosition(b.start_time, b.end_time);
  const node = el('div', b.mine ? 'schedule-block schedule-block-mine' : 'schedule-block');
  node.style.left = `calc(${left}% + 2px)`;
  node.style.width = `calc(${width}% - 4px)`;
  const range = `${formatClock(b.start_time)}–${formatClock(b.end_time)}`;
  node.title = blockLabel(b);
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.setAttribute('aria-haspopup', 'dialog');
  node.setAttribute('aria-label', blockLabel(b));
  node.addEventListener('click', () => openDetails(b, node));
  node.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openDetails(b, node);
  });
  node.append(el('span', 'schedule-block-title', b.title), el('span', 'schedule-block-range', range));
  return node;
}

function detailsDialog(): { dialog: HTMLDialogElement; open: OpenDetails } {
  const dialog = el('dialog', 'schedule-dialog');
  dialog.setAttribute('aria-labelledby', 'schedule-dialog-title');
  const title = el('h2');
  title.id = 'schedule-dialog-title';
  const tag = el('span', 'schedule-dialog-tag', 'Your booking');
  const list = el('dl', 'schedule-dialog-details');
  const footer = el('div', 'schedule-dialog-footer');
  const close = el('button', 'btn btn-secondary', 'Close');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  footer.append(close);
  dialog.append(title, tag, list, footer);

  let opener: HTMLElement | null = null;
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus();
  });

  const open: OpenDetails = (b, node) => {
    title.textContent = b.title;
    tag.hidden = !b.mine;
    list.replaceChildren();
    for (const row of detailRows(b)) {
      list.append(el('dt', undefined, row.label), el('dd', undefined, row.value));
    }
    opener = node;
    dialog.showModal();
  };
  return { dialog, open };
}

function grid(
  rooms: Room[],
  bookings: BookingView[],
  date: string,
  nowPct: number | null,
  openDetails: OpenDetails,
): HTMLElement {
  const box = el('div', 'schedule-box');
  const g = el('div', 'schedule-grid');
  const head = el('div', 'schedule-head');
  head.append(el('div', 'schedule-head-room', 'Room'));
  const hours = el('div', 'schedule-hours');
  for (const h of HOURS) hours.append(el('div', 'schedule-hour', `${h}:00`));
  head.append(hours);
  g.append(head);

  for (const room of rooms) {
    const row = el('div', 'schedule-row');
    row.dataset.roomId = String(room.id);
    const info = el('div', 'schedule-room');
    info.append(
      el('div', 'schedule-room-name', room.name),
      el('div', 'schedule-room-capacity', `${room.capacity} people`),
    );
    const track = el('div', 'schedule-track');
    for (const b of bookings) if (b.room_id === room.id) track.append(block(b, openDetails));
    if (nowPct !== null) {
      const now = el('div', 'schedule-now');
      now.setAttribute('aria-hidden', 'true');
      now.style.left = `${nowPct}%`;
      track.append(now);
    }
    track.addEventListener('click', (event) => {
      if ((event.target as Element).closest('.schedule-block')) return;
      const rect = track.getBoundingClientRect();
      const start = timeAtFraction((event.clientX - rect.left) / rect.width);
      location.hash = `#/book?room=${room.id}&date=${date}&start=${start}`;
    });
    row.append(info, track);
    g.append(row);
  }
  box.append(g);
  return box;
}

function legend(nowLabel: string | null): HTMLElement {
  const wrap = el('div', 'schedule-legend');
  const item = (swatch: string, text: string) => {
    const span = el('span', 'schedule-legend-item');
    const sw = el('span', swatch);
    sw.setAttribute('aria-hidden', 'true');
    span.append(sw, text);
    return span;
  };
  wrap.append(item('schedule-swatch', 'Booked'), item('schedule-swatch schedule-swatch-mine', 'Your booking'));
  if (nowLabel) wrap.append(item('schedule-swatch-now', `Now, ${nowLabel}`));
  wrap.append(el('span', undefined, 'Click an empty slot to book it.'));
  wrap.append(el('span', undefined, 'Click a booking to see its details.'));
  return wrap;
}

export async function render(container: HTMLElement, params: URLSearchParams): Promise<void> {
  let serverNow: Date | null = null;
  try {
    serverNow = await getServerNow();
  } catch {
    serverNow = null;
  }
  const today = serverNow ? toDateString(serverNow) : null;
  const requested = params.get('date');
  let date = requested !== null && isValidDate(requested) ? requested : today;
  if (date === null) {
    container.append(el('h1', 'page-title', 'Schedule'), errorMessage());
    return;
  }
  if (date !== requested) {
    history.replaceState(null, '', `#/schedule?date=${date}`);
  }
  date = date as string;

  const bar = toolbar(date, today);
  let rooms: Room[];
  let bookings: BookingView[];
  try {
    [rooms, bookings] = await Promise.all([getRooms(), getBookings(date)]);
  } catch {
    if (hashDate() === date) container.replaceChildren(bar, errorMessage());
    return;
  }
  if (hashDate() !== date) return;

  const timeNow = serverNow ? toTimeString(serverNow) : null;
  const pct = date === today && timeNow ? nowPercent(timeNow) : null;
  const legendNow = date === today && timeNow ? timeNow.replace(/^0/, '') : null;
  const details = detailsDialog();
  container.replaceChildren(
    bar,
    grid(rooms, bookings, date, pct, details.open),
    legend(legendNow),
    details.dialog,
  );
}

function errorMessage(): HTMLElement {
  const p = el('p', 'muted', 'Could not load the schedule.');
  p.setAttribute('role', 'alert');
  return p;
}
