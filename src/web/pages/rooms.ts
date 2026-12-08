import type { RoomStatus } from '../../shared/room-status.ts';
import { apiGet, getServerNow } from '../api.ts';
import '../styles/rooms.css';
import { filterRooms, nextLabel, statusLabel } from './rooms-filter.ts';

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

function roomCard(r: RoomStatus): HTMLElement {
  const card = el('article', 'card room-card');
  const head = el('div', 'room-head');
  const title = el('div');
  title.append(el('h2', undefined, r.name), el('p', 'room-meta', `Floor ${r.floor} · ${r.capacity} people`));
  const pill = el('span', `status-pill ${r.free ? 'is-free' : 'is-busy'}`);
  const dot = el('span', 'status-dot');
  dot.setAttribute('aria-hidden', 'true');
  pill.append(dot, statusLabel(r));
  head.append(title, pill);

  const tags = el('ul', 'room-tags');
  for (const e of r.equipment) tags.append(el('li', undefined, e));

  const foot = el('div', 'room-foot');
  const book = el('a', 'btn room-book', 'Book');
  book.href = `#/book?room=${r.id}`;
  book.setAttribute('aria-label', `Book ${r.name}`);
  foot.append(el('span', 'room-next', nextLabel(r)), book);

  card.append(head, tags, foot);
  return card;
}

export async function render(container: HTMLElement, _params: URLSearchParams): Promise<void> {
  container.replaceChildren(el('h1', 'page-title', 'Rooms'));

  let rooms: RoomStatus[];
  let now: Date;
  try {
    [rooms, now] = await Promise.all([apiGet<RoomStatus[]>('/rooms/status'), getServerNow()]);
  } catch {
    const err = el('p', 'muted', 'Could not load rooms. Try again later.');
    err.setAttribute('role', 'alert');
    container.append(err);
    return;
  }

  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const freeCount = rooms.filter((r) => r.free).length;

  const toolbar = el('div', 'rooms-toolbar');
  const heading = el('div');
  heading.append(
    container.querySelector('h1')!,
    el('p', 'muted rooms-subtitle', `${date} · ${freeCount} of ${rooms.length} rooms free right now`),
  );

  const filters = el('div', 'rooms-filters');
  const searchLabel = el('label', 'field', 'Search');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Room name or floor';
  searchLabel.append(search);

  const capLabel = el('label', 'field', 'Capacity');
  const cap = el('select');
  for (const [value, text] of [['0', 'Any size'], ['2', '2+ people'], ['6', '6+ people'], ['12', '12+ people']]) {
    const o = el('option', undefined, text);
    o.value = value;
    cap.append(o);
  }
  capLabel.append(cap);

  const checkLabel = el('label', 'check');
  const free = el('input');
  free.type = 'checkbox';
  checkLabel.append(free, 'Free now only');

  filters.append(searchLabel, capLabel, checkLabel);
  toolbar.append(heading, filters);

  const results = el('div');
  container.append(toolbar, results);

  const draw = () => {
    const shown = filterRooms(rooms, {
      search: search.value,
      minCapacity: Number(cap.value),
      freeOnly: free.checked,
    });
    if (shown.length === 0) {
      const empty = el('div', 'card rooms-empty');
      const clear = el('button', 'btn btn-secondary', 'Clear filters');
      clear.type = 'button';
      clear.addEventListener('click', () => {
        search.value = '';
        cap.value = '0';
        free.checked = false;
        draw();
      });
      empty.append(el('p', 'muted', 'No rooms match your filters'), clear);
      results.replaceChildren(empty);
      return;
    }
    const grid = el('div', 'rooms-grid');
    grid.append(...shown.map(roomCard));
    results.replaceChildren(grid);
  };

  search.addEventListener('input', draw);
  cap.addEventListener('change', draw);
  free.addEventListener('change', draw);
  draw();
}
