import logoUrl from './assets/gbh-logo.png';
import { currentTheme, toggleTheme, type Theme } from './theme.ts';

const NAV: { path: string; label: string }[] = [
  { path: '/rooms', label: 'Rooms' },
  { path: '/schedule', label: 'Schedule' },
  { path: '/my-bookings', label: 'My bookings' },
];

export function renderLayout(root: HTMLElement): void {
  root.innerHTML = `
    <header class="app-header">
      <div class="brand">
        <svg class="brand-logo" role="img" aria-label="GBH" viewBox="385 230 1225 835" height="32" width="47"><image href="${logoUrl}" width="1920" height="1200"></image></svg>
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
  paintToggle(toggle, currentTheme());
  toggle.addEventListener('click', () => paintToggle(toggle, toggleTheme()));
}

const MOON =
  '<path d="M17 12.5A7 7 0 0 1 7.5 3a7 7 0 1 0 9.5 9.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path>';
const SUN =
  '<circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"></circle><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path>';

/** Moon while the page is light, sun while it is dark; the label names the action. */
function paintToggle(button: HTMLButtonElement, theme: Theme): void {
  button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  button.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${theme === 'dark' ? SUN : MOON}</svg>`;
}

/** Marks the header control for `path` as the current page. */
export function setCurrent(path: string): void {
  document.querySelectorAll<HTMLElement>('.app-header [data-path]').forEach((el) => {
    if (el.dataset.path === path) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}
