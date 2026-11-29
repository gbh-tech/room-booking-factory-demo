import { setCurrent } from './layout.ts';
import * as book from './pages/book.ts';
import * as myBookings from './pages/my-bookings.ts';
import * as rooms from './pages/rooms.ts';
import * as schedule from './pages/schedule.ts';

export interface Page {
  render(container: HTMLElement, params: URLSearchParams): void | Promise<void>;
}

export const DEFAULT_PATH = '/rooms';

export const routes: Record<string, { title: string; page: Page }> = {
  '/rooms': { title: 'Rooms', page: rooms },
  '/schedule': { title: 'Schedule', page: schedule },
  '/book': { title: 'Book a room', page: book },
  '/my-bookings': { title: 'My bookings', page: myBookings },
};

export function parseHash(hash: string): { path: string; params: URLSearchParams } {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const q = raw.indexOf('?');
  const path = q === -1 ? raw : raw.slice(0, q);
  const params = new URLSearchParams(q === -1 ? '' : raw.slice(q + 1));
  return { path, params };
}

/** Returns the path when it is a known page, otherwise the default page. */
export function resolvePath(path: string): string {
  return Object.hasOwn(routes, path) ? path : DEFAULT_PATH;
}

export function startRouter(container: HTMLElement): void {
  async function handle(): Promise<void> {
    const { path, params } = parseHash(location.hash);
    if (resolvePath(path) !== path) {
      location.replace(`#${DEFAULT_PATH}`);
      return;
    }
    const route = routes[path];
    container.replaceChildren();
    document.title = `${route.title} · Rooms`;
    setCurrent(path);
    await route.page.render(container, params);
  }
  window.addEventListener('hashchange', () => void handle());
  void handle();
}
