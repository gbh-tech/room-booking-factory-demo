import { getTheme, toggleTheme, type Theme } from './theme.ts';

const NAV:{ path: string; label: string }[] = [
  { path: '/rooms', label: 'Rooms' },
  { path: '/schedule', label: 'Schedule' },
  { path: '/my-bookings', label: 'My bookings' },
];

const MOON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-icon="moon"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>';
const SUN =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-icon="sun"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>';

function paintToggle(button: HTMLButtonElement, theme: Theme): void {
  button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  button.innerHTML = theme === 'dark' ? SUN : MOON;
}

export function renderLayout(root: HTMLElement): void {
  root.innerHTML = `
    <header class="app-header">
      <div class="brand">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect class="brand-mark" x="2" y="2" width="24" height="24" rx="7"></rect><path class="brand-glyph" d="M9 19V9h10v10M14 9v10" stroke-width="2" fill="none" stroke-linecap="round"></path></svg>
        <span>Rooms</span>
      </div>
      <nav class="main-nav" aria-label="Main">
        ${NAV.map((n) => `<a class="nav-link" href="#${n.path}" data-path="${n.path}">${n.label}</a>`).join('')}
      </nav>
      <a class="btn btn-primary" href="#/book" data-path="/book">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>Book a room</a>
      <button type="button" class="theme-toggle"></button>
    </header>
    <main id="page" class="page"></main>`;
  const toggle = root.querySelector<HTMLButtonElement>('.theme-toggle')!;
  paintToggle(toggle, getTheme());
  toggle.addEventListener('click', () => paintToggle(toggle, toggleTheme()));
}

/** Marks the header control for `path` as the current page. */
export function setCurrent(path: string): void {
  document.querySelectorAll<HTMLElement>('.app-header [data-path]').forEach((el) => {
    if (el.dataset.path === path) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}
